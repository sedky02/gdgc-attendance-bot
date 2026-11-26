import { describe, expect, it } from "vitest";
import { validateCheckinInput } from "./validate-checkin.js";

describe("validateCheckinInput", () => {
  it("trims the name and trims and lowercases the email", () => {
    expect(validateCheckinInput("  Aymen Sedki ", "  Aymen@Example.COM ")).toEqual({
      ok: true,
      name: "Aymen Sedki",
      email: "aymen@example.com",
    });
  });

  it("rejects a name that is only whitespace, telling the person to enter it", () => {
    expect(validateCheckinInput("   ", "aymen@example.com")).toEqual({ ok: false, problems: ["Enter your name."] });
  });

  it("rejects an email that isn't an address", () => {
    const result = validateCheckinInput("Aymen", "not-an-email");

    expect(result).toEqual({ ok: false, problems: ["Enter a valid email address, like name@example.com."] });
  });

  it("rejects an email starting with a spreadsheet formula character", () => {
    expect(validateCheckinInput("Aymen", "=cmd@example.com").ok).toBe(false);
  });

  it("reports both problems at once when both fields are wrong", () => {
    const result = validateCheckinInput("", "nope");

    expect(result).toMatchObject({ ok: false });
    expect((result as { problems: string[] }).problems).toHaveLength(2);
  });
});
