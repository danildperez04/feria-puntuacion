import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { setup, client, loginAdmin, ADMIN_PASSWORD, COOKIE_SECRET } from './helpers.js';
import { createApp } from '../server/app.js';

let db;
let app;

beforeEach(async () => {
  ({ db, app } = await setup());
});

afterEach(async () => {
  await db.close();
});

async function participants(voter) {
  const res = await voter.get('/api/participants');
  expect(res.status).toBe(200);
  return res.json();
}

describe('createApp', () => {
  it('refuses weak secrets', () => {
    expect(() => createApp({ db, adminPassword: 'short', cookieSecret: COOKIE_SECRET })).toThrow(/ADMIN_PASSWORD/);
    expect(() => createApp({ db, adminPassword: ADMIN_PASSWORD, cookieSecret: 'short' })).toThrow(/COOKIE_SECRET/);
  });
});

describe('voting', () => {
  it('lists active participants and gives a signed voter cookie', async () => {
    const voter = client(app);
    const { participants: list, myVotes } = await participants(voter);
    expect(list).toHaveLength(8);
    expect(list[0]).toEqual({ id: expect.any(String), name: 'Cooperativa Láctea San Isidro', type: 'cooperativa' });
    expect(myVotes).toEqual([]);
    expect(voter.jar.header()).toMatch(/^vid=/);
  });

  it('accepts one vote per participant and rejects the second', async () => {
    const voter = client(app);
    const { participants: list } = await participants(voter);
    const first = await voter.post('/api/votes', { participantId: list[0].id, score: 5 });
    expect(first.status).toBe(201);
    expect(await first.json()).toEqual({ participantId: list[0].id, score: 5 });

    const again = await voter.post('/api/votes', { participantId: list[0].id, score: 1 });
    expect(again.status).toBe(409);

    const other = await voter.post('/api/votes', { participantId: list[1].id, score: 3 });
    expect(other.status).toBe(201);

    const { myVotes } = await participants(voter);
    expect(myVotes).toHaveLength(2);
  });

  it('lets two different voters rate the same participant', async () => {
    const a = client(app);
    const b = client(app);
    const { participants: list } = await participants(a);
    await participants(b);
    expect((await a.post('/api/votes', { participantId: list[0].id, score: 4 })).status).toBe(201);
    expect((await b.post('/api/votes', { participantId: list[0].id, score: 2 })).status).toBe(201);
  });

  it('requires a voter cookie and rejects forged ones', async () => {
    const voter = client(app);
    const { participants: list } = await participants(voter);
    const anonymous = client(app);
    const res = await anonymous.post('/api/votes', { participantId: list[0].id, score: 5 });
    expect(res.status).toBe(401);
    const forged = await anonymous.post(
      '/api/votes',
      { participantId: list[0].id, score: 5 },
      { cookie: 'vid=AAAAAAAAAAAAAAAAAAAAAA.fake-signature' },
    );
    expect(forged.status).toBe(401);
  });

  it.each([
    [{ participantId: undefined, score: 5 }, 400],
    [{ participantId: 'not-a-uuid', score: 5 }, 400],
    [{ score: 0 }, 400],
    [{ score: 6 }, 400],
    [{ score: 4.5 }, 400],
    [{ score: '5' }, 400],
  ])('validates the body %o', async (body, status) => {
    const voter = client(app);
    const { participants: list } = await participants(voter);
    const payload = 'participantId' in body ? body : { participantId: list[0].id, ...body };
    expect((await voter.post('/api/votes', payload)).status).toBe(status);
  });

  it('returns 404 for unknown or inactive participants', async () => {
    const voter = client(app);
    const { participants: list } = await participants(voter);
    const unknown = await voter.post('/api/votes', {
      participantId: '00000000-0000-4000-8000-000000000000',
      score: 3,
    });
    expect(unknown.status).toBe(404);
    await db.query('update participants set active = false where id = $1', [list[0].id]);
    expect((await voter.post('/api/votes', { participantId: list[0].id, score: 3 })).status).toBe(404);
  });

  it('blocks cross-site and non-JSON requests', async () => {
    const voter = client(app);
    const { participants: list } = await participants(voter);
    const body = { participantId: list[0].id, score: 5 };
    expect((await voter.post('/api/votes', body, { origin: 'https://evil.example' })).status).toBe(403);
    expect((await voter.post('/api/votes', body, { origin: '' })).status).toBe(403);
    expect((await voter.post('/api/votes', body, { 'content-type': 'text/plain' })).status).toBe(415);
  });

  it('sends security headers and no-store', async () => {
    const res = await client(app).get('/api/participants');
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('content-security-policy')).toContain("default-src 'none'");
  });
});

describe('admin', () => {
  it('rejects requests without a session', async () => {
    const anon = client(app);
    for (const path of ['/api/admin/me', '/api/admin/ranking', '/api/admin/votes', '/api/admin/export.csv']) {
      expect((await anon.get(path)).status).toBe(401);
    }
  });

  it('does not accept a voter cookie as an admin session', async () => {
    const voter = client(app);
    await participants(voter);
    const vid = voter.jar.header().replace(/^vid=/, 'adm=');
    expect((await voter.get('/api/admin/me', { cookie: vid })).status).toBe(401);
  });

  it('logs in with the right password only', async () => {
    const bad = client(app);
    expect((await bad.post('/api/admin/login', { password: 'wrong' })).status).toBe(401);
    expect((await bad.post('/api/admin/login', {})).status).toBe(401);
    const admin = await loginAdmin(app);
    expect((await admin.get('/api/admin/me')).status).toBe(204);
    expect((await admin.post('/api/admin/logout')).status).toBe(204);
    expect((await admin.get('/api/admin/me')).status).toBe(401);
  });

  it('locks login after repeated failures from the same IP', async () => {
    const attacker = client(app);
    const ip = { 'x-real-ip': '203.0.113.7' };
    for (let i = 0; i < 10; i++) {
      expect((await attacker.post('/api/admin/login', { password: `guess-${i}` }, ip)).status).toBe(401);
    }
    expect((await attacker.post('/api/admin/login', { password: ADMIN_PASSWORD }, ip)).status).toBe(429);
    // Another IP is not affected.
    const other = await attacker.post('/api/admin/login', { password: ADMIN_PASSWORD }, { 'x-real-ip': '198.51.100.1' });
    expect(other.status).toBe(204);
  });

  it('computes the ranking from all votes', async () => {
    const voters = [client(app), client(app), client(app)];
    const { participants: list } = await participants(voters[0]);
    const scores = [
      [5, 4],
      [4, 2],
      [5, 3],
    ];
    for (const [i, v] of voters.entries()) {
      if (i > 0) await participants(v);
      await v.post('/api/votes', { participantId: list[0].id, score: scores[i][0] });
      await v.post('/api/votes', { participantId: list[1].id, score: scores[i][1] });
    }
    const admin = await loginAdmin(app);
    const res = await admin.get('/api/admin/ranking');
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data).toMatchObject({ totalVotes: 6, voters: 3, participantsWithVotes: 2, globalAvg: 3.83, m: 5 });
    expect(data.ranking).toHaveLength(8);
    expect(data.ranking[0]).toMatchObject({ id: list[0].id, votes: 3, avg: 4.67, position: 1, dist: [0, 0, 0, 1, 2] });
    expect(data.ranking[1]).toMatchObject({ id: list[1].id, votes: 3, avg: 3, position: 2, dist: [0, 1, 1, 1, 0] });
    expect(data.ranking[7]).toMatchObject({ votes: 0, position: null, bayes: null });
    expect((await admin.get('/api/admin/ranking?m=-1')).status).toBe(400);
  });

  it('lists votes with filter and pagination', async () => {
    const voter = client(app);
    const { participants: list } = await participants(voter);
    for (const p of list.slice(0, 5)) await voter.post('/api/votes', { participantId: p.id, score: 4 });
    const admin = await loginAdmin(app);

    const page = await (await admin.get('/api/admin/votes?limit=2&offset=0')).json();
    expect(page.total).toBe(5);
    expect(page.items).toHaveLength(2);
    expect(page.items[0]).toMatchObject({ score: 4, voter: expect.stringMatching(/^[A-Za-z0-9_-]{8}$/) });

    const filtered = await (await admin.get(`/api/admin/votes?participant=${list[2].id}`)).json();
    expect(filtered.total).toBe(1);
    expect(filtered.items[0].participantName).toBe(list[2].name);

    expect((await admin.get('/api/admin/votes?limit=500')).status).toBe(400);
    expect((await admin.get('/api/admin/votes?participant=x')).status).toBe(400);
  });

  it('exports a CSV with BOM', async () => {
    const voter = client(app);
    const { participants: list } = await participants(voter);
    await voter.post('/api/votes', { participantId: list[0].id, score: 5 });
    const admin = await loginAdmin(app);
    const res = await admin.get('/api/admin/export.csv');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/csv');
    expect(res.headers.get('content-disposition')).toMatch(/attachment; filename="votos-feria-\d{4}-\d{2}-\d{2}\.csv"/);
    const buf = new Uint8Array(await res.arrayBuffer());
    expect([...buf.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const text = new TextDecoder().decode(buf).replace(/^﻿/, '');
    const lines = text.trim().split('\r\n');
    expect(lines[0]).toBe('fecha,participante,tipo,nota,votante');
    expect(lines[1]).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2},Cooperativa Láctea San Isidro,cooperativa,5,[A-Za-z0-9_-]{8}$/);
  });
});
