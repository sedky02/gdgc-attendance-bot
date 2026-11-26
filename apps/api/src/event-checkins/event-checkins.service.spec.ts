import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { Test } from "@nestjs/testing";
import { MongoMemoryServer } from "mongodb-memory-server";
import { getModelToken, MongooseModule } from "@nestjs/mongoose";
import type { Model } from "mongoose";
import { Types } from "mongoose";
import { ConflictException, NotFoundException } from "@nestjs/common";
import { SubmitCheckinDto } from "@meeting-system/contracts";
import { Meeting, MeetingSchema } from "../meetings/schemas/meeting.schema.js";
import { EventCheckin, EventCheckinSchema } from "./schemas/event-checkin.schema.js";
import { EventCheckinsService } from "./event-checkins.service.js";

describe("EventCheckinsService", () => {
  let mongod: MongoMemoryServer;
  let service: EventCheckinsService;
  let meetingModel: Model<Meeting>;
  let eventCheckinModel: Model<EventCheckin>;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();

    const moduleRef = await Test.createTestingModule({
      imports: [
        MongooseModule.forRoot(mongod.getUri()),
        MongooseModule.forFeature([
          { name: Meeting.name, schema: MeetingSchema },
          { name: EventCheckin.name, schema: EventCheckinSchema },
        ]),
      ],
      providers: [EventCheckinsService],
    }).compile();

    service = moduleRef.get(EventCheckinsService);
    meetingModel = moduleRef.get(getModelToken(Meeting.name));
    eventCheckinModel = moduleRef.get(getModelToken(EventCheckin.name));
    await eventCheckinModel.init();
  });

  afterEach(async () => {
    await meetingModel.deleteMany({});
    await eventCheckinModel.deleteMany({});
  });

  afterAll(async () => {
    await meetingModel.db.close();
    await mongod.stop();
  });

  async function createMeeting(overrides: Record<string, unknown> = {}) {
    return meetingModel.create({
      guildId: "guild-1",
      kind: "EVENT_CHECKIN",
      event: { title: "Intro to Git", roleId: "role-event", roleNameSnapshot: "Attendee", messageId: null },
      voiceChannelIds: [`channel-${new Types.ObjectId().toString()}`],
      status: "ACTIVE",
      startedBy: "manager-1",
      startedAt: new Date("2026-08-16T19:00:00Z"),
      ...overrides,
    });
  }

  const checkin = (overrides: Partial<SubmitCheckinDto> = {}): SubmitCheckinDto => ({
    discordUserId: "user-1",
    usernameSnapshot: "aymen",
    name: "Aymen",
    email: "aymen@example.com",
    observedAt: new Date("2026-08-16T19:05:00Z"),
    ...overrides,
  });

  describe("submit", () => {
    it("records a check-in with the guild copied from the meeting", async () => {
      const meeting = await createMeeting();

      const entry = await service.submit(meeting.id, checkin());

      expect(entry).toEqual({
        discordUserId: "user-1",
        usernameSnapshot: "aymen",
        name: "Aymen",
        email: "aymen@example.com",
        checkedInAt: new Date("2026-08-16T19:05:00Z"),
      });
      const stored = await eventCheckinModel.findOne({ meeting: meeting._id });
      expect(stored?.guildId).toBe("guild-1");
    });

    it("lets a person fix their entry by submitting again, keeping the original check-in time", async () => {
      const meeting = await createMeeting();
      await service.submit(meeting.id, checkin());

      const edited = await service.submit(
        meeting.id,
        checkin({ name: "Aymen S.", email: "aymen.s@example.com", usernameSnapshot: "aymen2", observedAt: new Date("2026-08-16T19:30:00Z") }),
      );

      expect(edited).toMatchObject({ name: "Aymen S.", email: "aymen.s@example.com", usernameSnapshot: "aymen2" });
      expect(edited.checkedInAt).toEqual(new Date("2026-08-16T19:05:00Z"));
      expect(await eventCheckinModel.countDocuments({ meeting: meeting._id })).toBe(1);
    });

    it("collapses concurrent submits by one person into one row", async () => {
      const meeting = await createMeeting();

      await Promise.all(Array.from({ length: 20 }, () => service.submit(meeting.id, checkin())));

      expect(await eventCheckinModel.countDocuments({ meeting: meeting._id })).toBe(1);
    });

    it("rejects an email another Discord user already checked in with, with a readable message", async () => {
      const meeting = await createMeeting();
      await service.submit(meeting.id, checkin());

      const attempt = service.submit(meeting.id, checkin({ discordUserId: "user-2", usernameSnapshot: "sami" }));

      await expect(attempt).rejects.toBeInstanceOf(ConflictException);
      await expect(attempt).rejects.toThrow("That email is already checked in to this event by a different Discord account");
    });

    it("lets exactly one of two concurrent submits with the same email win", async () => {
      const meeting = await createMeeting();

      const results = await Promise.allSettled([
        service.submit(meeting.id, checkin({ discordUserId: "user-1" })),
        service.submit(meeting.id, checkin({ discordUserId: "user-2" })),
      ]);

      expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
      expect(results.filter((result) => result.status === "rejected")).toHaveLength(1);
      expect(await eventCheckinModel.countDocuments({ meeting: meeting._id })).toBe(1);
    });

    it("treats emails that differ only by case or whitespace as the same, once parsed by the contract", async () => {
      const meeting = await createMeeting();
      await service.submit(meeting.id, SubmitCheckinDto.parse(checkin({ email: "Aymen@Example.com" })));

      const attempt = service.submit(
        meeting.id,
        SubmitCheckinDto.parse(checkin({ discordUserId: "user-2", email: "  aymen@example.COM " })),
      );

      await expect(attempt).rejects.toBeInstanceOf(ConflictException);
    });

    it("rejects switching to an email another person holds, leaving the original entry unchanged", async () => {
      const meeting = await createMeeting();
      await service.submit(meeting.id, checkin());
      await service.submit(meeting.id, checkin({ discordUserId: "user-2", email: "sami@example.com" }));

      await expect(service.submit(meeting.id, checkin({ discordUserId: "user-2", email: "aymen@example.com" }))).rejects.toBeInstanceOf(
        ConflictException,
      );

      const stored = await eventCheckinModel.findOne({ meeting: meeting._id, discordUserId: "user-2" });
      expect(stored?.email).toBe("sami@example.com");
    });

    it("allows the same email in different events", async () => {
      const first = await createMeeting();
      const second = await createMeeting();

      await service.submit(first.id, checkin());

      await expect(service.submit(second.id, checkin())).resolves.toMatchObject({ email: "aymen@example.com" });
    });

    it("accepts check-ins while the event is paused", async () => {
      const meeting = await createMeeting({ status: "PAUSED" });

      await expect(service.submit(meeting.id, checkin())).resolves.toMatchObject({ discordUserId: "user-1" });
    });

    it.each(["COMPLETED", "CANCELLED"])("rejects check-ins once the event is %s", async (status) => {
      const meeting = await createMeeting({ status });

      await expect(service.submit(meeting.id, checkin())).rejects.toThrow("This event has ended. Check-ins are closed.");
      expect(await eventCheckinModel.countDocuments({ meeting: meeting._id })).toBe(0);
    });

    it("rejects check-ins for a voice meeting, which has no roster", async () => {
      const meeting = await createMeeting({ kind: "VOICE", event: null });

      await expect(service.submit(meeting.id, checkin())).rejects.toBeInstanceOf(NotFoundException);
    });

    it("rejects check-ins for an unknown meeting", async () => {
      await expect(service.submit(new Types.ObjectId().toString(), checkin())).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe("list", () => {
    it("returns the roster oldest check-in first", async () => {
      const meeting = await createMeeting();
      await service.submit(meeting.id, checkin({ discordUserId: "user-2", email: "b@example.com", observedAt: new Date("2026-08-16T19:10:00Z") }));
      await service.submit(meeting.id, checkin({ discordUserId: "user-1", email: "a@example.com", observedAt: new Date("2026-08-16T19:05:00Z") }));

      const roster = await service.list(meeting.id);

      expect(roster.map((entry) => entry.discordUserId)).toEqual(["user-1", "user-2"]);
    });

    it("only returns the requested event's entries", async () => {
      const first = await createMeeting();
      const second = await createMeeting();
      await service.submit(first.id, checkin());
      await service.submit(second.id, checkin({ discordUserId: "user-2", email: "sami@example.com" }));

      expect(await service.list(first.id)).toHaveLength(1);
    });

    it("rejects listing a voice meeting", async () => {
      const meeting = await createMeeting({ kind: "VOICE", event: null });

      await expect(service.list(meeting.id)).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});
