// Loads participants from db/participants.json. Safe to run many times:
// existing names are updated, new ones inserted, nothing is deleted.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import type { Db } from './db.ts';

const FILE = fileURLToPath(new URL('../db/participants.json', import.meta.url));

export const PARTICIPANT_TYPES = ['cooperativa', 'emprendimiento'] as const;
export type ParticipantType = (typeof PARTICIPANT_TYPES)[number];

export interface ParticipantInput {
  name: string;
  type: ParticipantType;
  active: boolean;
  sortOrder: number;
}

function isType(value: unknown): value is ParticipantType {
  return PARTICIPANT_TYPES.includes(value as ParticipantType);
}

export function validateParticipants(list: unknown): ParticipantInput[] {
  if (!Array.isArray(list)) throw new Error('participants.json must be an array');
  const names = new Set<string>();
  return list.map((item: unknown, i) => {
    const p = (item ?? {}) as { name?: unknown; type?: unknown; active?: unknown };
    const name = typeof p.name === 'string' ? p.name.trim() : '';
    if (!name || name.length > 120) throw new Error(`Participant ${i}: invalid name`);
    if (!isType(p.type)) {
      throw new Error(`Participant ${i}: type must be cooperativa or emprendimiento`);
    }
    if (names.has(name)) throw new Error(`Participant ${i}: duplicated name "${name}"`);
    names.add(name);
    return { name, type: p.type, active: p.active !== false, sortOrder: i };
  });
}

export async function seed(db: Db, file: string = FILE): Promise<number> {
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
