import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Schema as MongooseSchema, Types, type HydratedDocument } from "mongoose";

@Schema()
export class EventCheckin {
  @Prop({ type: String, required: true })
  guildId: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: "Meeting", required: true })
  meeting: Types.ObjectId;

  @Prop({ type: String, required: true })
  discordUserId: string;

  @Prop({ type: String, required: true })
  usernameSnapshot: string;

  @Prop({ type: String, required: true })
  name: string;

  // Stored trimmed and lowercased so the unique index below is case-insensitive.
  @Prop({ type: String, required: true })
  email: string;

  @Prop({ type: Date, required: true })
  checkedInAt: Date;
}

export type EventCheckinDocument = HydratedDocument<EventCheckin>;
export const EventCheckinSchema = SchemaFactory.createForClass(EventCheckin);

// One roster entry per person, and one person per email, per event.
EventCheckinSchema.index({ meeting: 1, discordUserId: 1 }, { unique: true });
EventCheckinSchema.index({ meeting: 1, email: 1 }, { unique: true });
