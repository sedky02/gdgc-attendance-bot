import type { EventCheckin as EventCheckinDto } from "@meeting-system/contracts";
import type { EventCheckinDocument } from "./schemas/event-checkin.schema.js";

export function toEventCheckinDto(doc: EventCheckinDocument): EventCheckinDto {
  return {
    discordUserId: doc.discordUserId,
    usernameSnapshot: doc.usernameSnapshot,
    name: doc.name,
    email: doc.email,
    checkedInAt: doc.checkedInAt,
  };
}
