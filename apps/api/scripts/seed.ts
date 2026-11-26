import "dotenv/config";
import mongoose from "mongoose";
import { MeetingType, MeetingTypeSchema } from "../src/meeting-types/schemas/meeting-type.schema.js";
import { Meeting, MeetingSchema } from "../src/meetings/schemas/meeting.schema.js";
import { Attendance, AttendanceSchema } from "../src/attendance/schemas/attendance.schema.js";
import { EventCheckin, EventCheckinSchema } from "../src/event-checkins/schemas/event-checkin.schema.js";
import { DEMO_GUILD, DEMO_USER } from "@meeting-system/contracts";

const SEED_GUILD_ID = DEMO_GUILD.id;
const CREATED_BY = DEMO_USER.discordUserId;

const TECHNICAL_ROLE_ID = "222222222222222222";
const OFFICER_ROLE_ID = "333333333333333333";
const GIT_WORKSHOP_ROLE_ID = "444444444444444445";

const aymen = { discordUserId: "555555555555555555", usernameSnapshot: "aymen", displayNameSnapshot: "Aymen" };
const sami = { discordUserId: "666666666666666666", usernameSnapshot: "sami", displayNameSnapshot: "Sami" };
const ali = { discordUserId: "777777777777777777", usernameSnapshot: "ali", displayNameSnapshot: "Ali" };
const ahmed = { discordUserId: "888888888888888888", usernameSnapshot: "ahmed", displayNameSnapshot: "Ahmed" };

async function seed() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is required to run the seed script");
  }

  await mongoose.connect(uri);

  const MeetingTypeModel = mongoose.model(MeetingType.name, MeetingTypeSchema);
  const MeetingModel = mongoose.model(Meeting.name, MeetingSchema);
  const AttendanceModel = mongoose.model(Attendance.name, AttendanceSchema);
  const EventCheckinModel = mongoose.model(EventCheckin.name, EventCheckinSchema);

  // Idempotent: wipe this guild's seed data before writing it again so the
  // script can run repeatedly without accumulating duplicates.
  const existingMeetings = await MeetingModel.find({ guildId: SEED_GUILD_ID }, "_id");
  const existingMeetingIds = existingMeetings.map((m) => m._id);
  await AttendanceModel.deleteMany({ meeting: { $in: existingMeetingIds } });
  await EventCheckinModel.deleteMany({ meeting: { $in: existingMeetingIds } });
  await MeetingModel.deleteMany({ guildId: SEED_GUILD_ID });
  await MeetingTypeModel.deleteMany({ guildId: SEED_GUILD_ID });

  const [technical, officers] = await MeetingTypeModel.create([
    {
      guildId: SEED_GUILD_ID,
      name: "Weekly Technical Meeting",
      roles: [{ roleId: TECHNICAL_ROLE_ID, nameSnapshot: "Member" }],
      createdBy: CREATED_BY,
      archived: false,
    },
    {
      guildId: SEED_GUILD_ID,
      name: "Officers Sync",
      roles: [{ roleId: OFFICER_ROLE_ID, nameSnapshot: "Officer" }],
      createdBy: CREATED_BY,
      archived: false,
    },
  ]);

  const meeting1 = await MeetingModel.create({
    guildId: SEED_GUILD_ID,
    meetingType: technical._id,
    voiceChannelIds: ["101010101010101010"],
    status: "COMPLETED",
    startedBy: CREATED_BY,
    startedAt: new Date("2026-07-06T19:00:00Z"),
    endedBy: CREATED_BY,
    endedAt: new Date("2026-07-06T20:35:00Z"),
    cancelReason: null,
    pauses: [],
    expectedMembers: [aymen, sami, ali, ahmed].map((m) => ({ ...m, roleIds: [TECHNICAL_ROLE_ID] })),
    summary: "Covered the new attendance bot architecture.",
    summaryUpdatedBy: DEMO_USER.username,
    summaryUpdatedAt: new Date("2026-07-06T20:40:00Z"),
    stats: { presentCount: 3, expectedCount: 4, unexpectedCount: 0, durationMs: 5_700_000 },
  });

  const meeting2 = await MeetingModel.create({
    guildId: SEED_GUILD_ID,
    meetingType: officers._id,
    voiceChannelIds: ["202020202020202020"],
    status: "COMPLETED",
    startedBy: CREATED_BY,
    startedAt: new Date("2026-07-13T18:00:00Z"),
    endedBy: CREATED_BY,
    endedAt: new Date("2026-07-13T18:47:00Z"),
    cancelReason: null,
    pauses: [],
    expectedMembers: [sami, ali].map((m) => ({ ...m, roleIds: [OFFICER_ROLE_ID] })),
    summary: null,
    summaryUpdatedBy: null,
    summaryUpdatedAt: null,
    stats: { presentCount: 3, expectedCount: 2, unexpectedCount: 1, durationMs: 2_820_000 },
  });

  const meeting3 = await MeetingModel.create({
    guildId: SEED_GUILD_ID,
    meetingType: technical._id,
    voiceChannelIds: ["101010101010101010"],
    status: "COMPLETED",
    startedBy: CREATED_BY,
    startedAt: new Date("2026-08-03T19:00:00Z"),
    endedBy: "SYSTEM",
    endedAt: new Date("2026-08-03T20:12:00Z"),
    cancelReason: null,
    pauses: [],
    expectedMembers: [aymen, sami, ali, ahmed].map((m) => ({ ...m, roleIds: [TECHNICAL_ROLE_ID] })),
    summary: null,
    summaryUpdatedBy: null,
    summaryUpdatedAt: null,
    stats: { presentCount: 2, expectedCount: 4, unexpectedCount: 0, durationMs: 4_320_000 },
  });

  const gitWorkshop = await MeetingModel.create({
    guildId: SEED_GUILD_ID,
    kind: "EVENT_CHECKIN",
    meetingType: null,
    event: { title: "Intro to Git workshop", roleId: GIT_WORKSHOP_ROLE_ID, roleNameSnapshot: "Git workshop attendee", messageId: "999999999999999999" },
    voiceChannelIds: ["303030303030303030"],
    status: "COMPLETED",
    startedBy: CREATED_BY,
    startedAt: new Date("2026-08-10T17:00:00Z"),
    endedBy: CREATED_BY,
    endedAt: new Date("2026-08-10T18:30:00Z"),
    cancelReason: null,
    pauses: [],
    expectedMembers: [],
    summary: null,
    summaryUpdatedBy: null,
    summaryUpdatedAt: null,
    stats: { presentCount: 3, expectedCount: 0, unexpectedCount: 3, durationMs: 5_400_000 },
  });

  await EventCheckinModel.create(
    [
      { ...aymen, name: "Aymen Sedki", email: "aymen@example.com", checkedInAt: new Date("2026-08-10T17:04:00Z") },
      { ...sami, name: "Sami Ben Ali", email: "sami@example.com", checkedInAt: new Date("2026-08-10T17:06:00Z") },
      { ...ali, name: "Ali Trabelsi", email: "ali@example.com", checkedInAt: new Date("2026-08-10T17:15:00Z") },
    ].map(({ discordUserId, usernameSnapshot, name, email, checkedInAt }) => ({
      guildId: SEED_GUILD_ID,
      meeting: gitWorkshop._id,
      discordUserId,
      usernameSnapshot,
      name,
      email,
      checkedInAt,
    })),
  );

  await AttendanceModel.create([
    // Git workshop event — Ahmed joined the call but never checked in; Ali checked in but isn't in the voice record.
    ...[aymen, sami, ahmed].map((member) => ({
      guildId: SEED_GUILD_ID,
      meeting: gitWorkshop._id,
      ...member,
      expected: false,
      sessions: [{ joinedAt: new Date("2026-08-10T17:00:00Z"), leftAt: new Date("2026-08-10T18:30:00Z"), source: "EVENT" }],
      manuallyEdited: false,
      editedBy: null,
      stats: {
        firstJoinedAt: new Date("2026-08-10T17:00:00Z"),
        latenessMs: 0,
        totalDurationMs: 5_400_000,
        sessionCount: 1,
      },
    })),

    // Meeting 1 — Weekly Technical Meeting, 3 of 4 expected members present.
    {
      guildId: SEED_GUILD_ID,
      meeting: meeting1._id,
      ...aymen,
      expected: true,
      sessions: [
        { joinedAt: new Date("2026-07-06T19:02:00Z"), leftAt: new Date("2026-07-06T20:00:00Z"), source: "EVENT" },
        { joinedAt: new Date("2026-07-06T20:05:00Z"), leftAt: new Date("2026-07-06T20:35:00Z"), source: "EVENT" },
      ],
      manuallyEdited: false,
      editedBy: null,
      stats: {
        firstJoinedAt: new Date("2026-07-06T19:02:00Z"),
        latenessMs: 120_000,
        totalDurationMs: 5_280_000,
        sessionCount: 2,
      },
    },
    {
      guildId: SEED_GUILD_ID,
      meeting: meeting1._id,
      ...sami,
      expected: true,
      sessions: [{ joinedAt: new Date("2026-07-06T19:00:00Z"), leftAt: new Date("2026-07-06T20:10:00Z"), source: "EVENT" }],
      manuallyEdited: false,
      editedBy: null,
      stats: {
        firstJoinedAt: new Date("2026-07-06T19:00:00Z"),
        latenessMs: 0,
        totalDurationMs: 4_200_000,
        sessionCount: 1,
      },
    },
    {
      guildId: SEED_GUILD_ID,
      meeting: meeting1._id,
      ...ali,
      expected: true,
      sessions: [{ joinedAt: new Date("2026-07-06T19:17:00Z"), leftAt: new Date("2026-07-06T20:35:00Z"), source: "SYNC" }],
      manuallyEdited: false,
      editedBy: null,
      stats: {
        firstJoinedAt: new Date("2026-07-06T19:17:00Z"),
        latenessMs: 1_020_000,
        totalDurationMs: 4_680_000,
        sessionCount: 1,
      },
    },

    // Meeting 2 — Officers Sync. Aymen shows up without the Officer role.
    {
      guildId: SEED_GUILD_ID,
      meeting: meeting2._id,
      ...sami,
      expected: true,
      sessions: [{ joinedAt: new Date("2026-07-13T18:00:00Z"), leftAt: new Date("2026-07-13T18:47:00Z"), source: "EVENT" }],
      manuallyEdited: false,
      editedBy: null,
      stats: {
        firstJoinedAt: new Date("2026-07-13T18:00:00Z"),
        latenessMs: 0,
        totalDurationMs: 2_820_000,
        sessionCount: 1,
      },
    },
    {
      guildId: SEED_GUILD_ID,
      meeting: meeting2._id,
      ...ali,
      expected: true,
      sessions: [{ joinedAt: new Date("2026-07-13T18:05:00Z"), leftAt: new Date("2026-07-13T18:47:00Z"), source: "EVENT" }],
      manuallyEdited: false,
      editedBy: null,
      stats: {
        firstJoinedAt: new Date("2026-07-13T18:05:00Z"),
        latenessMs: 300_000,
        totalDurationMs: 2_520_000,
        sessionCount: 1,
      },
    },
    {
      guildId: SEED_GUILD_ID,
      meeting: meeting2._id,
      ...aymen,
      expected: false,
      sessions: [{ joinedAt: new Date("2026-07-13T18:10:00Z"), leftAt: new Date("2026-07-13T18:20:00Z"), source: "EVENT" }],
      manuallyEdited: false,
      editedBy: null,
      stats: {
        firstJoinedAt: new Date("2026-07-13T18:10:00Z"),
        latenessMs: 600_000,
        totalDurationMs: 600_000,
        sessionCount: 1,
      },
    },

    // Meeting 3 — Weekly Technical Meeting, swept closed by the sweeper. Sami and Ali absent.
    {
      guildId: SEED_GUILD_ID,
      meeting: meeting3._id,
      ...aymen,
      expected: true,
      sessions: [{ joinedAt: new Date("2026-08-03T19:00:00Z"), leftAt: new Date("2026-08-03T20:12:00Z"), source: "EVENT" }],
      manuallyEdited: false,
      editedBy: null,
      stats: {
        firstJoinedAt: new Date("2026-08-03T19:00:00Z"),
        latenessMs: 0,
        totalDurationMs: 4_320_000,
        sessionCount: 1,
      },
    },
    {
      guildId: SEED_GUILD_ID,
      meeting: meeting3._id,
      ...ahmed,
      expected: true,
      sessions: [{ joinedAt: new Date("2026-08-03T19:30:00Z"), leftAt: new Date("2026-08-03T20:12:00Z"), source: "SYNC" }],
      manuallyEdited: false,
      editedBy: null,
      stats: {
        firstJoinedAt: new Date("2026-08-03T19:30:00Z"),
        latenessMs: 1_800_000,
        totalDurationMs: 2_520_000,
        sessionCount: 1,
      },
    },
  ]);

  console.log(
    `Seeded guild ${SEED_GUILD_ID}: 2 meeting types, 3 completed meetings and 1 event check-in meeting, 11 attendance records, 3 check-ins.`,
  );

  await mongoose.disconnect();
}

seed().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
