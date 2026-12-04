// Loads participants from db/participants.json. Safe to run many times:
// existing names are updated, new ones inserted, nothing is deleted.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const FILE = fileURLToPath(new URL('../db/participants.json', import.meta.url));
const TYPES = new Set(['cooperativa', 'emprendimiento']);

export function validateParticipants(list) {
  if (!Array.isArray(list)) throw new Error('participants.json must be an array');
  const names = new Set();
  return list.map((p, i) => {
    const name = typeof p?.name === 'string' ? p.name.trim() : '';
    if (!name || name.length > 120) throw new Error(`Participant ${i}: invalid name`);
    if (!TYPES.has(p.type)) throw new Error(`Participant ${i}: type must be cooperativa or emprendimiento`);
    if (names.has(name)) throw new Error(`Participant ${i}: duplicated name "${name}"`);
    names.add(name);
    return { name, type: p.type, active: p.active !== false, sortOrder: i };
  });
}

export async function seed(db, file = FILE) {
  const list = validateParticipants(JSON.parse(await readFile(file, 'utf8')));
  for (const p of list) {
    await db.query(
      `insert into participants (name, type, active, sort_order) values ($1, $2, $3, $4)
       on conflict (name) do update set type = excluded.type, active = excluded.active,
         sort_order = excluded.sort_order`,
      [p.name, p.type, p.active, p.sortOrder],
    );
  }
  return list.length;
}
