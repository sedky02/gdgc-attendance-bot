import { describe, expect, it } from "vitest";
import { ConflictException } from "@nestjs/common";
import { translateMongoWriteError } from "./mongo-error.util.js";

describe("translateMongoWriteError", () => {
  it("maps a MongoDB duplicate-key error (11000) to a ConflictException", () => {
    const mongoError = { code: 11000, keyPattern: { meeting: 1, discordUserId: 1 } };

    expect(() => translateMongoWriteError(mongoError)).toThrow(ConflictException);
  });

  it("uses the caller's message when the violated index involves a field it described", () => {
    const mongoError = { code: 11000, keyPattern: { meeting: 1, email: 1 } };

    expect(() => translateMongoWriteError(mongoError, { email: "That email is taken." })).toThrow("That email is taken.");
  });

  it("falls back to the generic message when none of the violated fields has a custom one", () => {
    const mongoError = { code: 11000, keyPattern: { meeting: 1, discordUserId: 1 } };

    expect(() => translateMongoWriteError(mongoError, { email: "That email is taken." })).toThrow(
      "A record with this meeting, discordUserId already exists",
    );
  });

  it("rethrows anything that isn't a duplicate-key error", () => {
    const other = new Error("connection reset");

    expect(() => translateMongoWriteError(other)).toThrow(other);
  });
});
