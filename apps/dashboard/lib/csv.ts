const FORMULA_PREFIXES = ["=", "+", "-", "@", "\t", "\r"];
const BYTE_ORDER_MARK = "﻿";

// A spreadsheet runs any cell starting with one of these as a formula, so
// attendee-typed text is prefixed with an apostrophe to stay plain text.
function neutraliseFormula(value: string): string {
  return FORMULA_PREFIXES.some((prefix) => value.startsWith(prefix)) ? `'${value}` : value;
}

function escapeCell(value: string): string {
  const safe = neutraliseFormula(value);
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

/** CRLF rows, with a byte-order mark so Excel reads the file as UTF-8. */
export function toCsv(header: string[], rows: string[][]): string {
  const lines = [header, ...rows].map((row) => row.map(escapeCell).join(","));
  return `${BYTE_ORDER_MARK}${lines.join("\r\n")}\r\n`;
}
