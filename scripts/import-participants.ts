// Regenerates db/participants.json from the organisers' CSV (kept in db/private/, git-ignored).
//   pnpm participants:import [path/to/list.csv]
// Then: pnpm dev (local) or the "Migraciones (producción)" workflow (Neon) loads it.
import { readFile, writeFile } from 'node:fs/promises';
import { parseCsv, toParticipants } from '../tools/participants-csv.ts';
import { validateParticipants } from '../server/seed.ts';

const source = process.argv[2] ?? 'db/private/participantes-feria-2026-12-18.csv';
const participants = toParticipants(parseCsv(await readFile(source, 'utf8')));
validateParticipants(participants); // same rules as the seed: unique names, max 120 chars

await writeFile('db/participants.json', `${JSON.stringify(participants, null, 2)}\n`);
const count = (type: string): number => participants.filter((p) => p.type === type).length;
console.log(
  `db/participants.json: ${participants.length} participants ` +
    `(${count('cooperativa')} productores lácteos, ${count('emprendimiento')} emprendimientos) ` +
    `from ${source}`,
);
