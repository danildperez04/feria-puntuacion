// CSV export. UTF-8 with BOM so Excel detects the encoding.
// Cells that start with = + - @ tab or carriage return are prefixed with an
// apostrophe so spreadsheets do not run them as formulas (CSV injection).

const BOM = '\uFEFF';
const FORMULA = /^[=+\-@\t\r]/;

export type Cell = string | number | null | undefined;

export function cell(value: Cell): string {
  if (value === null || value === undefined) return '';
  let s = String(value);
  if (typeof value === 'string' && FORMULA.test(s)) s = `'${s}`;
  if (/[",\r\n]/.test(s) || s !== s.trim()) s = `"${s.replaceAll('"', '""')}"`;
  return s;
}

export function toCsv(header: string[], rows: Cell[][]): string {
  const lines = [header, ...rows].map((r) => r.map(cell).join(','));
  return BOM + lines.join('\r\n') + '\r\n';
}

/** "2026-12-18 10:42:05" in the given IANA time zone. */
export function formatDate(date: Date | string, timeZone = 'UTC'): string {
  const d = date instanceof Date ? date : new Date(date);
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).format(d);
}
