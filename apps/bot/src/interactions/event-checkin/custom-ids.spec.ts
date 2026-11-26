import { describe, expect, it } from "vitest";
import { buildCheckinButtonId, buildCheckinModalId, parseCheckinButtonId, parseCheckinModalId } from "./custom-ids.js";

describe("event check-in custom ids", () => {
  it("round-trips the meeting id through the button id", () => {
    expect(parseCheckinButtonId(buildCheckinButtonId("665f1c"))).toBe("665f1c");
  });

  it("round-trips the meeting id through the modal id", () => {
    expect(parseCheckinModalId(buildCheckinModalId("665f1c"))).toBe("665f1c");
  });

  it("does not mistake one kind of id for the other", () => {
    expect(parseCheckinButtonId(buildCheckinModalId("665f1c"))).toBeNull();
    expect(parseCheckinModalId(buildCheckinButtonId("665f1c"))).toBeNull();
  });

  it("ignores ids that belong to other flows or carry no meeting id", () => {
    expect(parseCheckinButtonId("create-meeting-type-roles")).toBeNull();
    expect(parseCheckinButtonId("evt:checkin:")).toBeNull();
  });

  it("stays well under Discord's 100-character customId limit for a real meeting id", () => {
    expect(buildCheckinModalId("665f1c2e8b3a4d0012345678").length).toBeLessThan(100);
  });
});
