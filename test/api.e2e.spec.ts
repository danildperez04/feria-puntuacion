// Pruebas de la API completa contra Postgres real (PGlite en memoria).
// Los IDs PT-nn corresponden a docs/12-plan-pruebas.md §4.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import type { Hono } from 'hono';
import {
  setup,
  client,
  loginAdmin,
  json,
  ADMIN_PASSWORD,
  COOKIE_SECRET,
  type Client,
} from './helpers.ts';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../server/app.ts';
import { seed } from '../server/seed.ts';
import type { ClosableDb } from '../server/pglite.ts';
import type { Ranking } from '../server/ranking.ts';

interface Participant {
  id: string;
  name: string;
  type: string;
}

interface VotesPage {
  total: number;
  items: { score: number; voter: string; participantName: string }[];
}

let db: ClosableDb;
let app: Hono;

beforeEach(async () => {
  ({ db, app } = await setup());
});

afterEach(async () => {
  await db.close();
});

async function participants(
  voter: Client,
): Promise<{ participants: Participant[]; myVotes: unknown[] }> {
  const res = await voter.get('/api/participants');
  expect(res.status).toBe(200);
  return json(res);
}

/** Returns the participant at an index the seed guarantees. */
function at(list: Participant[], i: number): Participant {
  const p = list[i];
  if (!p) throw new Error(`seed has no participant ${i}`);
  return p;
}

describe('createApp', () => {
  it('rechaza secretos débiles (PT-14)', () => {
    expect(() => createApp({ db, adminPassword: 'short', cookieSecret: COOKIE_SECRET })).toThrow(
      /ADMIN_PASSWORD/,
    );
    expect(() => createApp({ db, adminPassword: ADMIN_PASSWORD, cookieSecret: 'short' })).toThrow(
      /COOKIE_SECRET/,
    );
  });
});

describe('votación', () => {
  it('lista los participantes activos y entrega una cookie de votante firmada', async () => {
    const voter = client(app);
    const { participants: list, myVotes } = await participants(voter);
    expect(list).toHaveLength(8);
    expect(list[0]).toEqual({
      id: expect.any(String),
      name: 'Cooperativa Láctea San Isidro',
      type: 'cooperativa',
    });
    expect(myVotes).toEqual([]);
    expect(voter.jar.header()).toMatch(/^vid=/);
  });

  it('acepta un voto por participante y rechaza el segundo (PT-03)', async () => {
    const voter = client(app);
    const { participants: list } = await participants(voter);
    const first = await voter.post('/api/votes', { participantId: at(list, 0).id, score: 5 });
    expect(first.status).toBe(201);
    expect(await first.json()).toEqual({ participantId: at(list, 0).id, score: 5 });

    const again = await voter.post('/api/votes', { participantId: at(list, 0).id, score: 1 });
    expect(again.status).toBe(409);

    const other = await voter.post('/api/votes', { participantId: at(list, 1).id, score: 3 });
    expect(other.status).toBe(201);

    const { myVotes } = await participants(voter);
    expect(myVotes).toHaveLength(2);
  });

  it('deja que dos votantes distintos puntúen al mismo participante (PT-03)', async () => {
    const a = client(app);
    const b = client(app);
    const { participants: list } = await participants(a);
    await participants(b);
    const id = at(list, 0).id;
    expect((await a.post('/api/votes', { participantId: id, score: 4 })).status).toBe(201);
    expect((await b.post('/api/votes', { participantId: id, score: 2 })).status).toBe(201);
  });

  it('exige la cookie de votante y rechaza las falsificadas (PT-06)', async () => {
    const voter = client(app);
    const { participants: list } = await participants(voter);
    const anonymous = client(app);
    const body = { participantId: at(list, 0).id, score: 5 };
    expect((await anonymous.post('/api/votes', body)).status).toBe(401);
    const forged = await anonymous.post('/api/votes', body, {
      cookie: 'vid=AAAAAAAAAAAAAAAAAAAAAA.fake-signature',
    });
    expect(forged.status).toBe(401);
  });

  it.each([
    [{ participantId: undefined, score: 5 }, 400],
    [{ participantId: 'not-a-uuid', score: 5 }, 400],
    [{ score: 0 }, 400],
    [{ score: 6 }, 400],
    [{ score: 4.5 }, 400],
    [{ score: '5' }, 400],
  ])('valida el cuerpo %o (PT-04)', async (body, status) => {
    const voter = client(app);
    const { participants: list } = await participants(voter);
    const payload = 'participantId' in body ? body : { participantId: at(list, 0).id, ...body };
    expect((await voter.post('/api/votes', payload)).status).toBe(status);
  });

  it('responde 404 a participantes inexistentes o inactivos (PT-05)', async () => {
    const voter = client(app);
    const { participants: list } = await participants(voter);
    const unknown = await voter.post('/api/votes', {
      participantId: '00000000-0000-4000-8000-000000000000',
      score: 3,
    });
    expect(unknown.status).toBe(404);
    const id = at(list, 0).id;
    await db.query('update participants set active = false where id = $1', [id]);
    expect((await voter.post('/api/votes', { participantId: id, score: 3 })).status).toBe(404);
  });

  it('bloquea peticiones de otro sitio y las que no son JSON (PT-07)', async () => {
    const voter = client(app);
    const { participants: list } = await participants(voter);
    const body = { participantId: at(list, 0).id, score: 5 };
    expect((await voter.post('/api/votes', body, { origin: 'https://evil.example' })).status).toBe(
      403,
    );
    expect((await voter.post('/api/votes', body, { origin: '' })).status).toBe(403);
    expect((await voter.post('/api/votes', body, { 'content-type': 'text/plain' })).status).toBe(
      415,
    );
  });

  it('envía cabeceras de seguridad y no-store (PT-15)', async () => {
    const res = await client(app).get('/api/participants');
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('content-security-policy')).toContain("default-src 'none'");
  });
});

describe('admin', () => {
  it('rechaza las peticiones sin sesión (PT-08)', async () => {
    const anon = client(app);
    for (const path of [
      '/api/admin/me',
      '/api/admin/ranking',
      '/api/admin/votes',
      '/api/admin/export.csv',
      '/api/admin/participants',
    ]) {
      expect((await anon.get(path)).status).toBe(401);
    }
  });

  it('no acepta la cookie del votante como sesión de admin (PT-08)', async () => {
    const voter = client(app);
    await participants(voter);
    const forged = voter.jar.header().replace(/^vid=/, 'adm=');
    expect((await voter.get('/api/admin/me', { cookie: forged })).status).toBe(401);
  });

  it('solo inicia sesión con la contraseña correcta (PT-16)', async () => {
    const bad = client(app);
    expect((await bad.post('/api/admin/login', { password: 'wrong' })).status).toBe(401);
    expect((await bad.post('/api/admin/login', {})).status).toBe(401);
    const admin = await loginAdmin(app);
    expect((await admin.get('/api/admin/me')).status).toBe(204);
    expect((await admin.post('/api/admin/logout')).status).toBe(204);
    expect((await admin.get('/api/admin/me')).status).toBe(401);
  });

  it('bloquea el login tras fallos repetidos desde la misma IP (PT-09)', async () => {
    const attacker = client(app);
    const ip = { 'x-real-ip': '203.0.113.7' };
    for (let i = 0; i < 10; i++) {
      const res = await attacker.post('/api/admin/login', { password: `guess-${i}` }, ip);
      expect(res.status).toBe(401);
    }
    const locked = await attacker.post('/api/admin/login', { password: ADMIN_PASSWORD }, ip);
    expect(locked.status).toBe(429);
    // Otra IP no queda afectada.
    const other = await attacker.post(
      '/api/admin/login',
      { password: ADMIN_PASSWORD },
      { 'x-real-ip': '198.51.100.1' },
    );
    expect(other.status).toBe(204);
  });

  it('calcula el ranking con todos los votos (PT-10)', async () => {
    const voters = [client(app), client(app), client(app)];
    const { participants: list } = await participants(voters[0]!);
    const scores = [
      [5, 4],
      [4, 2],
      [5, 3],
    ];
    for (const [i, v] of voters.entries()) {
      if (i > 0) await participants(v);
      await v.post('/api/votes', { participantId: at(list, 0).id, score: scores[i]![0] });
      await v.post('/api/votes', { participantId: at(list, 1).id, score: scores[i]![1] });
    }
    const admin = await loginAdmin(app);
    const res = await admin.get('/api/admin/ranking');
    expect(res.status).toBe(200);
    const data = await json<Ranking & { voters: number }>(res);
    expect(data).toMatchObject({
      totalVotes: 6,
      voters: 3,
      participantsWithVotes: 2,
      globalAvg: 3.83,
      m: 5,
    });
    expect(data.ranking).toHaveLength(8);
    expect(data.ranking[0]).toMatchObject({
      id: at(list, 0).id,
      votes: 3,
      avg: 4.67,
      position: 1,
      dist: [0, 0, 0, 1, 2],
    });
    expect(data.ranking[1]).toMatchObject({
      id: at(list, 1).id,
      votes: 3,
      avg: 3,
      position: 2,
      dist: [0, 1, 1, 1, 0],
    });
    expect(data.ranking[7]).toMatchObject({ votes: 0, position: null, bayes: null });
    expect((await admin.get('/api/admin/ranking?m=-1')).status).toBe(400);
  });

  it('lista los votos con filtro y paginación (PT-11)', async () => {
    const voter = client(app);
    const { participants: list } = await participants(voter);
    for (const p of list.slice(0, 5)) {
      await voter.post('/api/votes', { participantId: p.id, score: 4 });
    }
    const admin = await loginAdmin(app);

    const page = await json<VotesPage>(await admin.get('/api/admin/votes?limit=2&offset=0'));
    expect(page.total).toBe(5);
    expect(page.items).toHaveLength(2);
    expect(page.items[0]).toMatchObject({
      score: 4,
      voter: expect.stringMatching(/^[A-Za-z0-9_-]{8}$/),
    });

    const filtered = await json<VotesPage>(
      await admin.get(`/api/admin/votes?participant=${at(list, 2).id}`),
    );
    expect(filtered.total).toBe(1);
    expect(filtered.items[0]?.participantName).toBe(at(list, 2).name);

    expect((await admin.get('/api/admin/votes?limit=500')).status).toBe(400);
    expect((await admin.get('/api/admin/votes?participant=x')).status).toBe(400);
  });

  it('exporta un CSV con BOM (PT-12)', async () => {
    const voter = client(app);
    const { participants: list } = await participants(voter);
    await voter.post('/api/votes', { participantId: at(list, 0).id, score: 5 });
    const admin = await loginAdmin(app);
    const res = await admin.get('/api/admin/export.csv');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/csv');
    expect(res.headers.get('content-disposition')).toMatch(
      /attachment; filename="votos-feria-\d{4}-\d{2}-\d{2}\.csv"/,
    );
    const buf = new Uint8Array(await res.arrayBuffer());
    expect([...buf.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const text = new TextDecoder().decode(buf).replace(/^\uFEFF/, '');
    const lines = text.trim().split('\r\n');
    expect(lines[0]).toBe('fecha,participante,tipo,nota,votante');
    expect(lines[1]).toMatch(
      /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2},Cooperativa Láctea San Isidro,cooperativa,5,[A-Za-z0-9_-]{8}$/,
    );
  });
});

describe('gestión de participantes desde el panel (PT-17)', () => {
  const PATH = '/api/admin/participants';
  interface AdminParticipant extends Participant {
    active: boolean;
    hasVotes: boolean;
  }

  it('exige sesión de admin para añadir y quitar', async () => {
    const voter = client(app);
    const { participants: list } = await participants(voter);
    const add = await voter.post(PATH, { name: 'Intruso', type: 'emprendimiento' });
    expect(add.status).toBe(401);
    const hide = await voter.post(`${PATH}/${at(list, 0).id}/active`, { active: false });
    expect(hide.status).toBe(401);
    expect((await participants(voter)).participants).toEqual(list);
  });

  it('bloquea las peticiones de otro sitio aunque haya sesión', async () => {
    const admin = await loginAdmin(app);
    const body = { name: 'Intruso', type: 'emprendimiento' };
    expect((await admin.post(PATH, body, { origin: 'https://evil.example' })).status).toBe(403);
  });

  it('añade un participante que se puede votar y entra en el ranking', async () => {
    const admin = await loginAdmin(app);
    const res = await admin.post(PATH, { name: '  Quesos   Ñandú ', type: 'emprendimiento' });
    expect(res.status).toBe(201);
    const created = await json<AdminParticipant>(res);
    expect(created).toMatchObject({ name: 'Quesos Ñandú', active: true, hasVotes: false });

    const voter = client(app);
    const { participants: list } = await participants(voter);
    expect(list.at(-1)).toEqual({ id: created.id, name: 'Quesos Ñandú', type: 'emprendimiento' });
    const vote = await voter.post('/api/votes', { participantId: created.id, score: 5 });
    expect(vote.status).toBe(201);
    const ranking = await json<Ranking>(await admin.get('/api/admin/ranking'));
    expect(ranking.ranking[0]).toMatchObject({ id: created.id, votes: 1, position: 1 });
  });

  it('rechaza nombres repetidos, también si cambian las mayúsculas o está oculto', async () => {
    const admin = await loginAdmin(app);
    const first = await admin.post(PATH, { name: 'Quesos Ñandú', type: 'emprendimiento' });
    const { id } = await json<AdminParticipant>(first);
    await admin.post(`${PATH}/${id}/active`, { active: false });
    const again = await admin.post(PATH, { name: 'QUESOS ÑANDÚ', type: 'cooperativa' });
    expect(again.status).toBe(409);
  });

  it('dos altas simultáneas con el mismo nombre crean uno solo', async () => {
    const admin = await loginAdmin(app);
    const body = { name: 'A la vez', type: 'emprendimiento' };
    const res = await Promise.all([admin.post(PATH, body), admin.post(PATH, body)]);
    expect(res.map((r) => r.status).sort()).toEqual([201, 409]);
  });

  it.each([
    [{ name: '   ', type: 'emprendimiento' }],
    [{ name: '---', type: 'emprendimiento' }],
    [{ name: 'a'.repeat(121), type: 'emprendimiento' }],
    [{ name: 'con\u0000nulo', type: 'emprendimiento' }],
    [{ name: 42, type: 'emprendimiento' }],
    [{ name: 'Sin tipo' }],
    [{ name: 'Tipo raro', type: 'otro' }],
  ])('valida los datos del alta %#', async (body) => {
    const admin = await loginAdmin(app);
    expect((await admin.post(PATH, body)).status).toBe(400);
  });

  it('quita y vuelve a mostrar sin perder los votos', async () => {
    const voter = client(app);
    const { participants: list } = await participants(voter);
    const target = at(list, 0);
    await voter.post('/api/votes', { participantId: target.id, score: 4 });
    const admin = await loginAdmin(app);
    const setActive = (active: unknown, id = target.id) =>
      admin.post(`${PATH}/${id}/active`, { active });

    expect((await setActive(false)).status).toBe(200);
    expect((await participants(voter)).participants.map((p) => p.id)).not.toContain(target.id);
    const late = client(app);
    await participants(late);
    const rejected = await late.post('/api/votes', { participantId: target.id, score: 5 });
    expect(rejected.status).toBe(404);
    const hidden = await json<Ranking & { voters: number }>(await admin.get('/api/admin/ranking'));
    expect(hidden).toMatchObject({ totalVotes: 0, voters: 0 });
    expect(await (await admin.get('/api/admin/export.csv')).text()).toContain(target.name);
    const all = await json<{ participants: AdminParticipant[] }>(await admin.get(PATH));
    expect(all.participants.find((p) => p.id === target.id)).toMatchObject({
      active: false,
      hasVotes: true,
    });

    expect((await setActive(true)).status).toBe(200);
    const shown = await json<Ranking>(await admin.get('/api/admin/ranking'));
    expect(shown.ranking[0]).toMatchObject({ id: target.id, votes: 1 });

    expect((await setActive('false')).status).toBe(400);
    expect((await setActive(false, 'x')).status).toBe(400);
    expect((await setActive(false, '00000000-0000-4000-8000-000000000000')).status).toBe(404);
  });
});

describe('carga de participantes (PT-13)', () => {
  it('oculta a quien ya no está en la lista y conserva sus votos', async () => {
    const voter = client(app);
    const { participants: list } = await participants(voter);
    const removed = at(list, 0);
    await voter.post('/api/votes', { participantId: removed.id, score: 4 });

    const dir = await mkdtemp(join(tmpdir(), 'participants-'));
    const file = join(dir, 'participants.json');
    const kept = list.slice(1).map(({ name, type }) => ({ name, type }));
    await writeFile(file, JSON.stringify(kept));
    await seed(db, file);

    const after = await participants(client(app));
    expect(after.participants.map((p) => p.name)).not.toContain(removed.name);
    expect(after.participants).toHaveLength(list.length - 1);
    const [votes] = await db.query<{ n: number }>(
      'select count(*)::int as n from votes where participant_id = $1',
      [removed.id],
    );
    expect(votes?.n).toBe(1);
  });

  it('carga la lista real de db/participants.json sin errores', async () => {
    const count = await seed(db);
    const { participants: list } = await participants(client(app));
    expect(list).toHaveLength(count);
    expect(count).toBeGreaterThan(0);
  });
});
