import { EventCheckinSchema, type EventCheckin, type SubmitCheckinDto } from "@meeting-system/contracts";
import { z } from "zod";
import { httpClient } from "./http-client.js";

export const checkinsApi = {
  submit: async (meetingId: string, dto: SubmitCheckinDto): Promise<EventCheckin> =>
    EventCheckinSchema.parse(await httpClient.post<unknown>(`/meetings/${meetingId}/checkins`, dto)),

  list: async (meetingId: string): Promise<EventCheckin[]> =>
    z.array(EventCheckinSchema).parse(await httpClient.get<unknown>(`/meetings/${meetingId}/checkins`)),
};
