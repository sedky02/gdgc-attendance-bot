import { ConflictException, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Model } from "mongoose";
import type { EventCheckin as EventCheckinDto, SubmitCheckinDto } from "@meeting-system/contracts";
import { translateMongoWriteError } from "../common/utils/mongo-error.util.js";
import { Meeting } from "../meetings/schemas/meeting.schema.js";
import { EventCheckin } from "./schemas/event-checkin.schema.js";
import { toEventCheckinDto } from "./event-checkins.mapper.js";

const LIVE_STATUSES = ["ACTIVE", "PAUSED"];

const EMAIL_TAKEN_MESSAGE =
  "That email is already checked in to this event by a different Discord account. If it is yours, ask an organiser.";

@Injectable()
export class EventCheckinsService {
  private readonly logger = new Logger(EventCheckinsService.name);

  constructor(
    @InjectModel(Meeting.name) private readonly meetingModel: Model<Meeting>,
    @InjectModel(EventCheckin.name) private readonly eventCheckinModel: Model<EventCheckin>,
  ) {}

  async submit(meetingId: string, dto: SubmitCheckinDto): Promise<EventCheckinDto> {
    const meeting = await this.findEventOrThrow(meetingId);
    if (!LIVE_STATUSES.includes(meeting.status)) {
      throw new ConflictException("This event has ended. Check-ins are closed.");
    }

    // The status check above and this write aren't one transaction, so an entry can land a
    // moment after the event ends. That is still a genuine attendee, so it is kept.
    try {
      // The filter is exactly the unique key, so concurrent submits by one person collapse to
      // one row; a resubmit edits the entry and keeps the original checkedInAt.
      const doc = await this.eventCheckinModel.findOneAndUpdate(
        { meeting: meeting._id, discordUserId: dto.discordUserId },
        {
          $set: { usernameSnapshot: dto.usernameSnapshot, name: dto.name, email: dto.email },
          $setOnInsert: { guildId: meeting.guildId, checkedInAt: dto.observedAt },
        },
        { upsert: true, new: true },
      );
      this.logger.log({ meetingId, discordUserId: dto.discordUserId, msg: "Event check-in recorded" });
      return toEventCheckinDto(doc);
    } catch (error) {
      translateMongoWriteError(error, { email: EMAIL_TAKEN_MESSAGE });
    }
  }

  async list(meetingId: string): Promise<EventCheckinDto[]> {
    const meeting = await this.findEventOrThrow(meetingId);
    const docs = await this.eventCheckinModel.find({ meeting: meeting._id }).sort({ checkedInAt: 1 });
    return docs.map(toEventCheckinDto);
  }

  private async findEventOrThrow(meetingId: string) {
    const meeting = await this.meetingModel.findOne({ _id: meetingId, kind: "EVENT_CHECKIN" }, "guildId status");
    if (!meeting) {
      throw new NotFoundException(`Event meeting ${meetingId} not found`);
    }
    return meeting;
  }
}
