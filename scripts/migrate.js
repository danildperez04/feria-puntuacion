// Applies pending migrations and loads db/participants.json into Neon.
//   DATABASE_URL=postgres://... pnpm db:migrate
import { neonDb } from '../server/db.js';
import { migrate } from '../server/migrate.js';
import { seed } from '../server/seed.js';

const db = neonDb(process.env.DATABASE_URL);
const applied = await migrate(db);
console.log(applied.length ? `Migrations applied: ${applied.join(', ')}` : 'No pending migrations.');
console.log(`Participants loaded: ${await seed(db)}`);
