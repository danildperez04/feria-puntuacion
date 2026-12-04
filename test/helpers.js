import { pgliteDb } from '../server/pglite.js';
import { migrate } from '../server/migrate.js';
import { seed } from '../server/seed.js';
import { createApp } from '../server/app.js';

export const ADMIN_PASSWORD = 'test-admin-password-123';
export const COOKIE_SECRET = 'test-cookie-secret-0123456789abcdef';
export const ORIGIN = 'http://localhost';

export async function setup() {
  const db = await pgliteDb();
  await migrate(db);
  await seed(db);
  const app = createApp({ db, adminPassword: ADMIN_PASSWORD, cookieSecret: COOKIE_SECRET, secureCookies: false });
  return { db, app };
}

/** Collects Set-Cookie values into a Cookie header, like a browser would. */
export function cookieJar() {
  const jar = new Map();
  return {
    store(res) {
      for (const line of res.headers.getSetCookie()) {
        const [pair] = line.split(';');
        const i = pair.indexOf('=');
        const name = pair.slice(0, i);
        const value = pair.slice(i + 1);
        if (/max-age=0/i.test(line) || value === '') jar.delete(name);
        else jar.set(name, value);
      }
    },
    header() {
      return [...jar].map(([k, v]) => `${k}=${v}`).join('; ');
    },
  };
}

export function client(app) {
  const jar = cookieJar();
  async function call(method, path, body, extraHeaders = {}) {
    const headers = { cookie: jar.header(), ...extraHeaders };
    if (method !== 'GET') {
      headers.origin ??= ORIGIN;
      headers['content-type'] ??= 'application/json';
    }
    const res = await app.request(path, {
      method,
      headers,
      body: body === undefined ? (method === 'GET' ? undefined : '{}') : JSON.stringify(body),
    });
    jar.store(res);
    return res;
  }
  return {
    jar,
    get: (path, headers) => call('GET', path, undefined, headers),
    post: (path, body, headers) => call('POST', path, body, headers),
  };
}

export async function loginAdmin(app) {
  const admin = client(app);
  const res = await admin.post('/api/admin/login', { password: ADMIN_PASSWORD });
  if (res.status !== 204) throw new Error(`login failed: ${res.status}`);
  return admin;
}
