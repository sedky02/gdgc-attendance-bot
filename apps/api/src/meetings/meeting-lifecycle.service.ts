import { ConflictException, Inject, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Model } from "mongoose";
import type {
  CancelMeetingDto,
  EndMeetingDto,
  ListMeetingsQueryDto,
  Meeting as MeetingDto,
  MeetingsPage,
  PauseMeetingDto,
  ResumeMeetingDto,
  SetEventMessageDto,
  StartEventDto,
  StartMeetingDto,
  UpdateMeetingSummaryDto,
} from "@meeting-system/contracts";
import { translateMongoWriteError } from "../common/utils/mongo-error.util.js";
import { MeetingTypesService } from "../meeting-types/meeting-types.service.js";
import { AttendanceResolverService } from "../attendance/attendance-resolver.service.js";
import { AttendanceStatsService } from "../attendance/attendance-stats.service.js";
import { Meeting } from "./schemas/meeting.schema.js";
import { toMeetingDto } from "./meetings.mapper.js";

const LIVE_STATUSES = ["ACTIVE", "PAUSED"] as const;
const MEETINGS_PAGE_SIZE = 20;

@Injectable()
export class MeetingLifecycleService {
  private readonly logger = new Logger(MeetingLifecycleService.name);

  constructor(
    @InjectModel(Meeting.name) private readonly meetingModel: Model<Meeting>,
    @Inject(MeetingTypesService) private readonly meetingTypesService: MeetingTypesService,
    @Inject(AttendanceResolverService) private readonly attendanceResolver: AttendanceResolverService,
    @Inject(AttendanceStatsService) private readonly attendanceStatsService: AttendanceStatsService,
  ) {}

  async start(dto: StartMeetingDto): Promise<MeetingDto> {
    const meetingType = await this.meetingTypesService.get(dto.meetingTypeId);
    if (meetingType.archived) {
      throw new ConflictException("This meeting type is archived and can't be used to start new meetings");
    }

    const doc = await this.createLiveMeeting(
      {
        guildId: dto.guildId,
        meetingType: dto.meetingTypeId,
        voiceChannelIds: dto.voiceChannelIds,
        startedBy: dto.startedBy,
        expectedMembers: dto.expectedMembers,
      },
      dto.presentMembers,
      dto.observedAt,
    );

    this.logger.log({
      meetingId: doc._id.toString(),
      guildId: dto.guildId,
      discordUserId: dto.startedBy,
      expectedCount: dto.expectedMembers.length,
      msg: "Meeting started",
    });

    return toMeetingDto(doc);
  }

  async startEvent(dto: StartEventDto): Promise<MeetingDto> {
    const doc = await this.createLiveMeeting(
      {
        guildId: dto.guildId,
        kind: "EVENT_CHECKIN",
        event: { title: dto.title, roleId: dto.roleId, roleNameSnapshot: dto.roleNameSnapshot, messageId: null },
        voiceChannelIds: [dto.voiceChannelId],
        startedBy: dto.startedBy,
        expectedMembers: [],
      },
      dto.presentMembers,
      dto.observedAt,
    );

    this.logger.log({
      meetingId: doc._id.toString(),
      guildId: dto.guildId,
      discordUserId: dto.startedBy,
      msg: "Event check-in meeting started",
    });

    return toMeetingDto(doc);
  }

  async setEventMessage(id: string, dto: SetEventMessageDto): Promise<MeetingDto> {
    const updated = await this.meetingModel.findOneAndUpdate(
      { _id: id, kind: "EVENT_CHECKIN" },
      { "event.messageId": dto.messageId },
      { new: true },
    );
    if (!updated) {
      throw new NotFoundException(`Event meeting ${id} not found`);
    }
    return toMeetingDto(updated);
  }

  async pause(id: string, dto: PauseMeetingDto): Promise<MeetingDto> {
    const updated = await this.meetingModel.findOneAndUpdate(
      { _id: id, status: "ACTIVE" },
      {
        status: "PAUSED",
        $push: { pauses: { pausedAt: dto.observedAt, resumedAt: null } },
      },
      { new: true },
    );
    if (!updated) {
      return this.throwIllegalTransition(id, "pause", ["ACTIVE"]);
    }

    this.logger.log({ meetingId: id, discordUserId: dto.pausedBy, msg: "Meeting paused" });

    // A session must never span a pause — close everything now, unconditionally.
    await this.attendanceResolver.closeAllOpenSessions(id, dto.observedAt);

    return toMeetingDto(updated);
  }

  async resume(id: string, dto: ResumeMeetingDto): Promise<MeetingDto> {
    const updated = await this.meetingModel.findOneAndUpdate(
      { _id: id, status: "PAUSED" },
      {
        status: "ACTIVE",
        lastActivityAt: dto.observedAt,
        $set: { "pauses.$[openPause].resumedAt": dto.observedAt },
      },
      { new: true, arrayFilters: [{ "openPause.resumedAt": null }] },
    );
    if (!updated) {
      return this.throwIllegalTransition(id, "resume", ["PAUSED"]);
    }

    this.logger.log({ meetingId: id, discordUserId: dto.resumedBy, msg: "Meeting resumed" });

    // Open fresh sessions for whoever's actually in the channel right now.
    // The meeting is ACTIVE again as of the update above, so resolvePresence's
    // own guard is already satisfied.
    await this.attendanceResolver.resolvePresence(id, {
      presentMembers: dto.presentMembers,
      observedAt: dto.observedAt,
      scope: "PARTIAL",
      source: "EVENT",
    });

    return toMeetingDto(updated);
  }

  async end(id: string, dto: EndMeetingDto): Promise<MeetingDto> {
    const updated = await this.meetingModel.findOneAndUpdate(
      { _id: id, status: { $in: LIVE_STATUSES } },
      { status: "COMPLETED", endedBy: dto.endedBy, endedAt: dto.observedAt },
      { new: true },
    );
    if (!updated) {
      return this.throwIllegalTransition(id, "end", LIVE_STATUSES);
    }

    await this.attendanceResolver.closeAllOpenSessions(id, dto.observedAt);
    await this.attendanceStatsService.freezeStats(id, dto.observedAt);
    this.logger.log({ meetingId: id, discordUserId: dto.endedBy, msg: "Meeting ended" });

    return this.getById(id);
  }

  async cancel(id: string, dto: CancelMeetingDto): Promise<MeetingDto> {
    const updated = await this.meetingModel.findOneAndUpdate(
      { _id: id, status: { $in: LIVE_STATUSES } },
      {
        status: "CANCELLED",
        endedBy: dto.cancelledBy,
        endedAt: dto.observedAt,
        cancelReason: dto.cancelReason,
      },
      { new: true },
    );
    if (!updated) {
      return this.throwIllegalTransition(id, "cancel", LIVE_STATUSES);
    }

    await this.attendanceResolver.closeAllOpenSessions(id, dto.observedAt);
    this.logger.log({ meetingId: id, discordUserId: dto.cancelledBy, msg: "Meeting cancelled" });

    return toMeetingDto(updated);
  }

  async updateSummary(id: string, dto: UpdateMeetingSummaryDto): Promise<MeetingDto> {
    const updated = await this.meetingModel.findByIdAndUpdate(
      id,
      { summary: dto.summary, summaryUpdatedBy: dto.summaryUpdatedBy, summaryUpdatedAt: dto.observedAt },
      { new: true },
    );
    if (!updated) {
      throw new NotFoundException(`Meeting ${id} not found`);
    }
    return toMeetingDto(updated);
  }

  async getById(id: string): Promise<MeetingDto> {
    const doc = await this.meetingModel.findById(id);
    if (!doc) {
      throw new NotFoundException(`Meeting ${id} not found`);
    }
    return toMeetingDto(doc);
  }

  async listMeetings(query: ListMeetingsQueryDto): Promise<MeetingsPage> {
    const filter: Record<string, unknown> = { guildId: query.guildId };
    if (query.status) {
      filter.status = query.status;
    }

    const [items, total] = await Promise.all([
      this.meetingModel
        .find(filter)
        .sort({ startedAt: -1 })
        .skip((query.page - 1) * MEETINGS_PAGE_SIZE)
        .limit(MEETINGS_PAGE_SIZE),
      this.meetingModel.countDocuments(filter),
    ]);

    return { items: items.map(toMeetingDto), page: query.page, pageSize: MEETINGS_PAGE_SIZE, total };
  }

  async listActive(guildId: string): Promise<MeetingDto[]> {
    const docs = await this.meetingModel.find({ guildId, status: { $in: LIVE_STATUSES } });
    return docs.map(toMeetingDto);
  }

  /** Resolves the ACTIVE meeting targeted by a voice event, if any — matches README's "resolves target meeting by (guildId, channelId, status ACTIVE)". */
  async findActiveMeetingId(guildId: string, channelId: string): Promise<string | null> {
    const doc = await this.meetingModel.findOne({ guildId, voiceChannelIds: channelId, status: "ACTIVE" }, "_id");
    return doc ? doc._id.toString() : null;
  }

  /** For the bot's post-restart /internal/bootstrap discovery — no guild filter. */
  async listAllLive(): Promise<MeetingDto[]> {
    const docs = await this.meetingModel.find({ status: { $in: LIVE_STATUSES } });
    return docs.map(toMeetingDto);
  }

  private async createLiveMeeting(
    fields: {
      guildId: string;
      kind?: "VOICE" | "EVENT_CHECKIN";
      meetingType?: string;
      event?: { title: string; roleId: string; roleNameSnapshot: string; messageId: string | null };
      voiceChannelIds: string[];
      startedBy: string;
      expectedMembers: StartMeetingDto["expectedMembers"];
    },
    presentMembers: StartMeetingDto["presentMembers"],
    observedAt: Date,
  ) {
    let doc;
    try {
      doc = await this.meetingModel.create({
        ...fields,
        status: "ACTIVE",
        startedAt: observedAt,
        endedBy: null,
        endedAt: null,
        cancelReason: null,
        pauses: [],
        summary: null,
        summaryUpdatedBy: null,
        summaryUpdatedAt: null,
        stats: null,
        lastActivityAt: observedAt,
      });
    } catch (error) {
      translateMongoWriteError(error);
    }

    // Open sessions for whoever's already in the channel when the meeting starts.
    await this.attendanceResolver.resolvePresence(doc._id.toString(), {
      presentMembers,
      observedAt,
      scope: "PARTIAL",
      source: "EVENT",
    });

    return doc;
  }

  /**
   * The atomic update already failed the transition; this just distinguishes
   * "doesn't exist" from "wrong status" so the bot can show a readable error
   * instead of a generic one.
   */
  private async throwIllegalTransition(id: string, action: string, requiredStatuses: readonly string[]): Promise<never> {
    const existing = await this.meetingModel.findById(id);
    if (!existing) {
      throw new NotFoundException(`Meeting ${id} not found`);
    }
    throw new ConflictException(
      `Cannot ${action} a meeting that is ${existing.status} (must be ${requiredStatuses.join(" or ")})`,
    );
  }
}
