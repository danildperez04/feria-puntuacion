// Converts the organisers' participant list (CSV) into db/participants.json.
// Only the public fields leave the CSV: display name and group (the CSV stays in
// db/private/, which is git-ignored because it holds personal data).

export interface ParticipantRow {
  name: string;
  type: 'cooperativa' | 'emprendimiento';
}

/** Minimal RFC 4180 parser: quoted fields, doubled quotes, CRLF or LF, optional BOM. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (quoted) throw new Error('CSV ends inside a quoted field');
  if (field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

const COLUMNS = {
  name: 'Emprendimiento o persona',
  person: 'Responsable',
  list: 'Lista de origen',
} as const;

/** Group of each origin list. An unknown list is an error: never guessed. */
const GROUP_BY_LIST: Record<string, ParticipantRow['type']> = {
  'Participantes lácteos': 'cooperativa',
  'Emprendimientos feria': 'emprendimiento',
};

export function toParticipants(rows: string[][]): ParticipantRow[] {
  const [header, ...data] = rows;
  if (!header) throw new Error('CSV is empty');
  const index = (column: string): number => {
    const i = header.findIndex((h) => h.trim() === column);
    if (i === -1) throw new Error(`CSV has no column "${column}"`);
    return i;
  };
  const nameCol = index(COLUMNS.name);
  const personCol = index(COLUMNS.person);
  const listCol = index(COLUMNS.list);

  return data.map((cells, i) => {
    const line = i + 2; // 1-based, after the header
    // Display name: the business or person column; the responsible person if it is empty.
    const name = (cells[nameCol] ?? '').trim() || (cells[personCol] ?? '').trim();
    if (!name) throw new Error(`CSV line ${line}: no name and no responsible person`);
    const list = (cells[listCol] ?? '').trim();
    const type = GROUP_BY_LIST[list];
    if (!type) throw new Error(`CSV line ${line}: unknown "${COLUMNS.list}" value "${list}"`);
    return { name, type };
  });
}
