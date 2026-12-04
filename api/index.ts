// Vercel Function entry. vercel.json rewrites /api/* here; Hono routes the path.
import { createApp } from '../server/app.ts';
import { neonDb } from '../server/db.ts';

const app = createApp({
  db: neonDb(process.env.DATABASE_URL),
  adminPassword: process.env.ADMIN_PASSWORD,
  cookieSecret: process.env.COOKIE_SECRET,
  secureCookies: true,
  timeZone: process.env.APP_TIMEZONE || 'UTC',
});

export const GET = (request: Request): Response | Promise<Response> => app.fetch(request);
export const POST = (request: Request): Response | Promise<Response> => app.fetch(request);
