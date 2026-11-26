import { describe, expect, it } from "vitest";
import { toCsv } from "./csv.js";

const BOM = "﻿";

describe("toCsv", () => {
  it("writes a header and rows with CRLF line endings after a byte-order mark", () => {
    expect(toCsv(["Name", "Email"], [["Aymen", "aymen@example.com"]])).toBe(`${BOM}Name,Email\r\nAymen,aymen@example.com\r\n`);
  });

  it("quotes cells containing commas, quotes or line breaks, doubling embedded quotes", () => {
    const csv = toCsv(["Name"], [["Sedki, Aymen"], ['The "Boss"'], ["two\nlines"]]);

    expect(csv).toBe(`${BOM}Name\r\n"Sedki, Aymen"\r\n"The ""Boss"""\r\n"two\nlines"\r\n`);
  });

  it.each(["=SUM(A1)", "+1", "-1", "@cmd", "\tx"])("neutralises %j so a spreadsheet won't run it as a formula", (value) => {
    expect(toCsv(["Name"], [[value]])).toContain(`'${value}`);
  });

  it("leaves ordinary cells untouched", () => {
    expect(toCsv(["Name"], [["Aymen"]])).toBe(`${BOM}Name\r\nAymen\r\n`);
  });
});
