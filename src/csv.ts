/** A problem with the uploaded file itself; the message is written for staff. */
export class ImportFileError extends Error {}

/**
 * Reads CSV text (as exported by Google Sheets/Forms, Humanitix or Excel) into rows of cells.
 * Handles quoted cells with commas, line breaks and doubled quotes (""), Windows line
 * endings and Excel's byte-order mark. Throws if a quote is never closed.
 */
export function parseCsv(text: string): string[][] {
  const input = text.startsWith("﻿") ? text.slice(1) : text;
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (quoted) {
      if (char === '"' && input[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
    } else if (char === '"' && cell === "") {
      quoted = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && input[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  if (quoted)
    throw new ImportFileError(
      "The file has a quote that is never closed, so it can't be read reliably.",
    );
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

type Value = string | number;
/** Quoting handles commas/newlines. Prefix formula-like text so spreadsheet
 * applications cannot execute an event title or demographic answer. */
function csvCell(value: Value): string {
  const safe =
    typeof value === "string" &&
    (/^[\s\uFEFF]*[=+\-@]/.test(value) || /^[\t\r\n]/.test(value))
      ? `'${value}`
      : String(value);
  return `"${safe.replaceAll('"', '""')}"`;
}

export function csv(rows: unknown[][]): string {
  return (
    "\uFEFF" +
    rows
      .map((row) =>
        row
          .map((v) => csvCell(typeof v === "number" ? v : String(v ?? "")))
          .join(","),
      )
      .join("\r\n") +
    "\r\n"
  );
}
