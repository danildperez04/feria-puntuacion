// HTTP API (Hono). Runs on Vercel Functions in production and on Node locally.
import { Hono, type Context } from 'hono';
import { getSignedCookie, setSignedCookie, deleteCookie } from 'hono/cookie';
import { secureHeaders } from 'hono/secure-headers';
import { bodyLimit } from 'hono/body-limit';
import { timingSafeEqual } from 'hono/utils/buffer';
import type { Db } from './db.ts';
import { rank, DEFAULT_M, type ScoreRow } from './ranking.ts';
import { toCsv, formatDate } from './csv.ts';
import { cleanName, isParticipantType, nameKey, type ParticipantType } from './participants.ts';

const VOTER_COOKIE = 'vid';
const ADMIN_COOKIE = 'adm';
const VOTER_MAX_AGE = 60 * 60 * 24 * 60; // 60 days
const ADMIN_MAX_AGE = 60 * 60 * 8; // 8 hours
const LOGIN_WINDOW_MIN = 15;
const LOGIN_MAX_FAILS = 10;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VOTER_ID = /^[A-Za-z0-9_-]{22,64}$/;

export interface AppOptions {
  db: Db;
  /** At least 16 characters (ADR-0004). */
  adminPassword: string | undefined;
  /** At least 32 characters; signs the voter and admin cookies. */
  cookieSecret: string | undefined;
  /** True behind HTTPS. */
  secureCookies?: boolean;
  /** IANA zone for CSV dates. */
  timeZone?: string;
}

interface VoteRow {
  participantId: string;
  score: number;
}

interface AdminParticipantRow {
  id: string;
  name: string;
  type: ParticipantType;
  active: boolean;
  hasVotes: boolean;
}

interface VoteListRow {
  id: string;
  createdAt: Date;
  score: number;
  participantId: string;
  participantName: string;
  type: string;
  voter: string;
}

interface ExportRow {
  created_at: Date;
  name: string;
  type: string;
  score: number;
  voter: string;
}

function hasCode(err: unknown, code: string): boolean {
  return typeof err === 'object' && err !== null && 'code' in err && err.code === code;
}

export function createApp({
  db,
  adminPassword,
  cookieSecret,
  secureCookies = true,
  timeZone = 'UTC',
}: AppOptions): Hono {
  if (typeof adminPassword !== 'string' || adminPassword.length < 16) {
    throw new Error('ADMIN_PASSWORD must have at least 16 characters');
  }
  if (typeof cookieSecret !== 'string' || cookieSecret.length < 32) {
    throw new Error('COOKIE_SECRET must have at least 32 characters');
  }
  // Narrowed copies, so the closures below keep the string type.
  const password: string = adminPassword;
  const secret: string = cookieSecret;
  formatDate(new Date(), timeZone); // throws early on an invalid time zone

  const cookieBase = { httpOnly: true, secure: secureCookies, path: '/' } as const;
  const app = new Hono().basePath('/api');

  // ---- Cross-cutting security -------------------------------------------
  app.use(
    '*',
    secureHeaders({
      contentSecurityPolicy: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
      crossOriginResourcePolicy: 'same-origin',
    }),
  );
  app.use('*', async (c, next) => {
    await next();
    c.header('Cache-Control', 'no-store');
  });
  app.use(
    '*',
    bodyLimit({ maxSize: 4 * 1024, onError: (c) => c.json({ error: 'payload_too_large' }, 413) }),
  );

  // State-changing requests must be same-origin JSON. With SameSite cookies
  // this blocks cross-site request forgery (ADR-0005).
  app.use('*', async (c, next) => {
    if (c.req.method === 'GET' || c.req.method === 'HEAD') return next();
    const origin = c.req.header('origin');
    let sameOrigin: boolean;
    try {
      sameOrigin = !!origin && new URL(origin).host === new URL(c.req.url).host;
    } catch {
      sameOrigin = false;
    }
    if (!sameOrigin) return c.json({ error: 'forbidden_origin' }, 403);
    const type = (c.req.header('content-type') ?? '').toLowerCase();
    if (!type.startsWith('application/json')) {
      return c.json({ error: 'unsupported_media_type' }, 415);
    }
    return next();
  });

  app.onError((err, c) => {
    console.error(err);
    return c.json({ error: 'internal_error' }, 500);
  });
  app.notFound((c) => c.json({ error: 'not_found' }, 404));

  // ---- Helpers -----------------------------------------------------------
  async function readVoter(c: Context): Promise<string | null> {
    const v = await getSignedCookie(c, secret, VOTER_COOKIE);
    return typeof v === 'string' && VOTER_ID.test(v) ? v : null;
  }

  async function ensureVoter(c: Context): Promise<string> {
    const existing = await readVoter(c);
    if (existing) return existing;
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    const id = Buffer.from(bytes).toString('base64url'); // 22 chars
    await setSignedCookie(c, VOTER_COOKIE, id, secret, {
      ...cookieBase,
      sameSite: 'Lax',
      maxAge: VOTER_MAX_AGE,
    });
    return id;
  }

  async function isAdmin(c: Context): Promise<boolean> {
    const v = await getSignedCookie(c, secret, ADMIN_COOKIE);
    return typeof v === 'string' && /^\d+$/.test(v) && Number(v) > Date.now();
  }

  async function readJson(c: Context): Promise<Record<string, unknown> | null> {
    try {
      const body: unknown = await c.req.json();
      return typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : null;
    } catch {
      return null;
    }
  }

  function clientIp(c: Context): string {
    const forwarded = (c.req.header('x-forwarded-for') ?? '').split(',')[0]?.trim();
    return c.req.header('x-real-ip') || forwarded || 'unknown';
  }

  function intParam(
    value: string | undefined,
    { min, max, fallback }: { min: number; max: number; fallback: number },
  ): number | null {
    if (value === undefined || value === '') return fallback;
    const n = Number(value);
    if (!Number.isInteger(n) || n < min || n > max) return null;
    return n;
  }

  // ---- Public: voting ----------------------------------------------------
  app.get('/participants', async (c) => {
    const voter = await ensureVoter(c);
    const [participants, mine] = await Promise.all([
      db.query<{ id: string; name: string; type: string }>(
        `select id, name, type from participants where active order by sort_order, name`,
      ),
      db.query<VoteRow>(
        `select participant_id as "participantId", score from votes where voter_id = $1`,
        [voter],
      ),
    ]);
    return c.json({ participants, myVotes: mine });
  });

  app.post('/votes', async (c) => {
    const voter = await readVoter(c);
    if (!voter) return c.json({ error: 'no_voter_session' }, 401);
    const body = await readJson(c);
    const participantId = body?.participantId;
    const score = body?.score;
    if (typeof participantId !== 'string' || !UUID.test(participantId)) {
      return c.json({ error: 'invalid_participant' }, 400);
    }
    if (typeof score !== 'number' || !Number.isInteger(score) || score < 1 || score > 5) {
      return c.json({ error: 'invalid_score' }, 400);
    }
    try {
      const rows = await db.query<VoteRow>(
        `insert into votes (voter_id, participant_id, score)
         select $1, p.id, $3 from participants p where p.id = $2 and p.active
         returning participant_id as "participantId", score`,
        [voter, participantId, score],
      );
      if (!rows[0]) return c.json({ error: 'participant_not_found' }, 404);
      return c.json(rows[0], 201);
    } catch (err) {
      if (hasCode(err, '23505')) return c.json({ error: 'already_voted' }, 409);
      throw err;
    }
  });

  // ---- Admin: session ----------------------------------------------------
  app.post('/admin/login', async (c) => {
    const ip = clientIp(c);
    const [attempts] = await db.query<{ fails: number }>(
      `select count(*)::int as fails from login_attempts
       where ip = $1 and attempted_at > now() - make_interval(mins => $2)`,
      [ip, LOGIN_WINDOW_MIN],
    );
    if ((attempts?.fails ?? 0) >= LOGIN_MAX_FAILS) {
      return c.json({ error: 'too_many_attempts' }, 429);
    }

    const body = await readJson(c);
    const given = typeof body?.password === 'string' ? body.password : '';
    const ok = given.length > 0 && (await timingSafeEqual(given, password));
    if (!ok) {
      await db.query(`insert into login_attempts (ip) values ($1)`, [ip]);
      await db.query(`delete from login_attempts where attempted_at < now() - interval '1 day'`);
      return c.json({ error: 'invalid_credentials' }, 401);
    }
    await setSignedCookie(c, ADMIN_COOKIE, String(Date.now() + ADMIN_MAX_AGE * 1000), secret, {
      ...cookieBase,
      sameSite: 'Strict',
      maxAge: ADMIN_MAX_AGE,
    });
    return c.body(null, 204);
  });

  app.post('/admin/logout', (c) => {
    deleteCookie(c, ADMIN_COOKIE, { path: '/', secure: secureCookies });
    return c.body(null, 204);
  });

  // Everything else under /admin requires a valid session.
  app.use('/admin/*', async (c, next) => {
    if (!(await isAdmin(c))) return c.json({ error: 'unauthorized' }, 401);
    return next();
  });

  app.get('/admin/me', (c) => c.body(null, 204));

  // ---- Admin: data -------------------------------------------------------
  app.get('/admin/ranking', async (c) => {
    const m = intParam(c.req.query('m'), { min: 0, max: 100, fallback: DEFAULT_M });
    if (m === null) return c.json({ error: 'invalid_m' }, 400);
    const rows = await db.query<ScoreRow>(
      `select p.id, p.name, p.type,
              count(v.id)::int as votes,
              coalesce(sum(v.score), 0)::int as sum,
              array[
                count(*) filter (where v.score = 1),
                count(*) filter (where v.score = 2),
                count(*) filter (where v.score = 3),
                count(*) filter (where v.score = 4),
                count(*) filter (where v.score = 5)
              ]::int[] as dist
       from participants p
       left join votes v on v.participant_id = p.id
       where p.active
       group by p.id
       order by p.sort_order, p.name`,
    );
    const [voters] = await db.query<{ voters: number }>(
      `select count(distinct v.voter_id)::int as voters
       from votes v join participants p on p.id = v.participant_id
       where p.active`,
    );
    return c.json({ ...rank(rows, m), voters: voters?.voters ?? 0 });
  });

  // Participants can be added or hidden during the fair; nothing is ever deleted (ADR-0013).
  app.get('/admin/participants', async (c) => {
    const participants = await db.query<AdminParticipantRow>(
      `select p.id, p.name, p.type, p.active,
              exists (select 1 from votes v where v.participant_id = p.id) as "hasVotes"
       from participants p
       order by p.sort_order, p.name`,
    );
    return c.json({ participants });
  });

  app.post('/admin/participants', async (c) => {
    const body = await readJson(c);
    const name = cleanName(body?.name);
    const type = body?.type;
    if (name === null) return c.json({ error: 'invalid_name' }, 400);
    if (!isParticipantType(type)) return c.json({ error: 'invalid_type' }, 400);
    const existing = await db.query<{ name: string }>(`select name from participants`);
    if (existing.some((p) => nameKey(p.name) === nameKey(name))) {
      return c.json({ error: 'participant_exists' }, 409);
    }
    try {
      const [created] = await db.query<AdminParticipantRow>(
        `insert into participants (name, type, sort_order)
         select $1, $2, coalesce(max(sort_order), -1) + 1 from participants
         returning id, name, type, active, false as "hasVotes"`,
        [name, type],
      );
      return c.json(created, 201);
    } catch (err) {
      // Two people adding the same name at once: the unique constraint decides.
      if (hasCode(err, '23505')) return c.json({ error: 'participant_exists' }, 409);
      throw err;
    }
  });

  app.post('/admin/participants/:id/active', async (c) => {
    const id = c.req.param('id');
    const active = (await readJson(c))?.active;
    if (!UUID.test(id)) return c.json({ error: 'invalid_participant' }, 400);
    if (typeof active !== 'boolean') return c.json({ error: 'invalid_active' }, 400);
    const [updated] = await db.query<{ id: string; active: boolean }>(
      `update participants set active = $2 where id = $1 returning id, active`,
      [id, active],
    );
    if (!updated) return c.json({ error: 'participant_not_found' }, 404);
    return c.json(updated);
  });

  app.get('/admin/votes', async (c) => {
    const limit = intParam(c.req.query('limit'), { min: 1, max: 200, fallback: 50 });
    const offset = intParam(c.req.query('offset'), { min: 0, max: 1_000_000, fallback: 0 });
    const participant = c.req.query('participant') || null;
    if (limit === null || offset === null) return c.json({ error: 'invalid_pagination' }, 400);
    if (participant !== null && !UUID.test(participant)) {
      return c.json({ error: 'invalid_participant' }, 400);
    }

    const [items, totals] = await Promise.all([
      db.query<VoteListRow>(
        `select v.id::text as id, v.created_at as "createdAt", v.score,
                p.id as "participantId", p.name as "participantName", p.type,
                left(v.voter_id, 8) as voter
         from votes v join participants p on p.id = v.participant_id
         where ($1::uuid is null or v.participant_id = $1::uuid)
         order by v.created_at desc, v.id desc
         limit $2 offset $3`,
        [participant, limit, offset],
      ),
      db.query<{ total: number }>(
        `select count(*)::int as total from votes
         where ($1::uuid is null or participant_id = $1::uuid)`,
        [participant],
      ),
    ]);
    return c.json({ total: totals[0]?.total ?? 0, limit, offset, items });
  });

  app.get('/admin/export.csv', async (c) => {
    const rows = await db.query<ExportRow>(
      `select v.created_at, p.name, p.type, v.score, left(v.voter_id, 8) as voter
       from votes v join participants p on p.id = v.participant_id
       order by v.created_at, v.id`,
    );
    const csv = toCsv(
      ['fecha', 'participante', 'tipo', 'nota', 'votante'],
      rows.map((r) => [formatDate(r.created_at, timeZone), r.name, r.type, r.score, r.voter]),
    );
    const stamp = formatDate(new Date(), timeZone).slice(0, 10);
    return c.body(csv, 200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="votos-feria-${stamp}.csv"`,
    });
  });

  return app;
}
