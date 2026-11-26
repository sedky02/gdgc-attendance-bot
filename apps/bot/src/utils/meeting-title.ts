import type { Meeting } from "@meeting-system/contracts";
import { apiClient } from "../services/api-client.js";

/** What to call a meeting in replies: an event's title, or its meeting type's name. */
export async function resolveMeetingTitle(meeting: Pick<Meeting, "event" | "meetingType">): Promise<string> {
  if (meeting.event) {
    return meeting.event.title;
  }
  if (!meeting.meetingType) {
    return "Meeting";
  }
  return (await apiClient.meetingTypes.get(meeting.meetingType)).name;
}
