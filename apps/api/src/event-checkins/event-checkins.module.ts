import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { Meeting, MeetingSchema } from "../meetings/schemas/meeting.schema.js";
import { AuthModule } from "../auth/auth.module.js";
import { GuildOwnershipModule } from "../common/guild-ownership.module.js";
import { EventCheckin, EventCheckinSchema } from "./schemas/event-checkin.schema.js";
import { EventCheckinsService } from "./event-checkins.service.js";
import { EventCheckinsController } from "./event-checkins.controller.js";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: EventCheckin.name, schema: EventCheckinSchema },
      { name: Meeting.name, schema: MeetingSchema },
    ]),
    AuthModule,
    GuildOwnershipModule,
  ],
  controllers: [EventCheckinsController],
  providers: [EventCheckinsService],
  exports: [EventCheckinsService],
})
export class EventCheckinsModule {}
