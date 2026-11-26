import { describe, expect, it } from "vitest";
import { formatDuration, meetingLabel } from "./format.js";

describe("formatDuration", () => {
  it("shows a non-zero duration under a minute as <1m rather than 0m", () => {
    expect(formatDuration(9_000)).toBe("<1m");
    expect(formatDuration(0)).toBe("0m");
  });

  it("formats sub-hour durations as minutes", () => {
    expect(formatDuration(35 * 60 * 1000)).toBe("35m");
  });

  it("formats durations over an hour as hHmm", () => {
    expect(formatDuration(95 * 60 * 1000)).toBe("1h35");
  });
});

describe("meetingLabel", () => {
  const typeNames = { "type-1": "Weekly Technical Meeting" };

  it("uses the title of an event meeting", () => {
    expect(meetingLabel({ event: { title: "Intro to Git" }, meetingType: null }, typeNames)).toBe("Intro to Git");
  });

  it("uses the meeting type's name for a voice meeting", () => {
    expect(meetingLabel({ event: null, meetingType: "type-1" }, typeNames)).toBe("Weekly Technical Meeting");
  });

  it("falls back to a generic label when the type is unknown", () => {
    expect(meetingLabel({ event: null, meetingType: "gone" }, typeNames)).toBe("Meeting");
  });
});
