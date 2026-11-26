import { describe, expect, it } from "vitest";
import type { Meeting } from "@meeting-system/contracts";
import { pickMeetingForChannels } from "./find-live-meeting.js";

function meeting(id: string, voiceChannelIds: string[]): Meeting {
  return { id, voiceChannelIds } as Meeting;
}

describe("pickMeetingForChannels", () => {
  const inA = meeting("meeting-a", ["voice-a"]);
  const inB = meeting("meeting-b", ["voice-b"]);

  it("picks the meeting of the channel whose chat the command was typed in, even if the caller isn't connected", () => {
    expect(pickMeetingForChannels([inA, inB], { chatChannelId: "voice-b", voiceChannelId: null })).toBe(inB);
  });

  it("prefers the chat channel's meeting over the one in the caller's own voice channel", () => {
    expect(pickMeetingForChannels([inA, inB], { chatChannelId: "voice-b", voiceChannelId: "voice-a" })).toBe(inB);
  });

  it("falls back to the caller's voice channel when the command was typed in an ordinary text channel", () => {
    expect(pickMeetingForChannels([inA, inB], { chatChannelId: "text-1", voiceChannelId: "voice-a" })).toBe(inA);
  });

  it("matches nothing when neither channel has a meeting", () => {
    expect(pickMeetingForChannels([inA], { chatChannelId: "text-1", voiceChannelId: null })).toBeUndefined();
  });
});
