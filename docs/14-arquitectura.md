# Arquitectura — Feria de cooperativas: sistema de puntuación

**Versión:** 0.1.0
**Fecha:** 2026-12-04
**Autor:** Danild Pérez

---

## 1. Arquitectura general

Las páginas son estáticas y la API corre como una función serverless en el **mismo dominio**, con
Postgres gestionado detrás. No hay servidor propio.

```
┌──────────── Navegador (móvil) ────────────┐
│ index.html + src/vote.js   (votación)     │
│ admin.html + src/admin.js  (panel)        │
└───────────────┬───────────────────────────┘
                │ HTTPS, fetch JSON, cookies HttpOnly
┌───────────────▼──────────── Vercel ───────┐
│ CDN: dist/ (Vite)                         │
│ Function /api/*: api/index.js → Hono      │
│   server/app.js  (rutas, seguridad)       │
│   server/ranking.js, server/csv.js        │
└───────────────┬───────────────────────────┘
                │ HTTPS (driver serverless de Neon)
┌───────────────▼───────────────────────────┐
│ Neon Postgres: participants, votes, …     │
└───────────────────────────────────────────┘
```

```mermaid
flowchart LR
  V[Votante] -->|HTTPS| CDN[Vercel CDN]
  A[Admin] -->|HTTPS| CDN
  CDN -->|/api/*| F[Vercel Function: Hono]
  F -->|SQL| DB[(Neon Postgres)]
```

En local, `scripts/dev.js` levanta la misma app Hono en Node (puerto 8787) con PGlite, y Vite (puerto
5173) hace de proxy para `/api`.

## 2. Backend

- **Framework:** Hono 4, sin estado en memoria. Todo el estado está en la base de datos o en cookies
  firmadas, así que la función puede escalar a varias instancias.
- **Capas:** es un sistema pequeño, así que no hay capas formales.
  - `server/app.js`: rutas, middleware y consultas SQL.
  - `server/ranking.js` y `server/csv.js`: lógica pura, probada aparte.
  - `server/db.js` y `server/pglite.js`: adaptadores con la misma interfaz (`query`, `exec`).
- **Rutas:**

| Método | Ruta | Acceso | Descripción |
| ------ | ---- | ------ | ----------- |
| GET | `/api/participants` | Público | Participantes activos y votos propios; entrega la cookie `vid` |
| POST | `/api/votes` | Votante con `vid` | Registra un voto: 201, 400, 401, 404 o 409 |
| POST | `/api/admin/login` | Público | Inicia sesión de admin: 204, 401 o 429 |
| POST | `/api/admin/logout` | Público | Borra la cookie de sesión |
| GET | `/api/admin/me` | Admin | 204 si la sesión es válida |
| GET | `/api/admin/ranking?m=` | Admin | Cifras resumen y ranking |
| GET | `/api/admin/votes?participant=&limit=&offset=` | Admin | Votos paginados |
| GET | `/api/admin/export.csv` | Admin | CSV de todos los votos |

- **Errores:**
  - JSON `{ "error": "<código>" }` con el estado HTTP que corresponde.
  - Los errores inesperados se registran en el log y responden 500 `internal_error`, sin detalles
    internos.

## 3. Frontend

- **Framework:** ninguno. HTML y JavaScript de módulos, compilados con Vite en dos páginas de
  entrada: `index.html` y `admin.html`. Para dos pantallas, un framework añadiría peso y dependencias
  sin beneficio.
- **Estado:** en memoria del módulo. El servidor es la fuente de verdad: no se usa `localStorage`.
- **Comunicación:** `src/api.js` envuelve `fetch` (JSON y `credentials: same-origin`) y lanza un
  `ApiError` con el estado HTTP.
- **Renderizado:** todo el texto que viene de la API se inserta con `textContent`, nunca con
  `innerHTML`, para evitar XSS.
- **Estilos:** `src/styles.css`, compartido por las dos páginas. Mobile-first, con modo oscuro por
  `light-dark()`.

## 4. Seguridad

| Aspecto | Cómo se resuelve | Referencia |
| ------- | ---------------- | ---------- |
| Identidad del votante | Id aleatorio de 128 bits en la cookie `vid`, firmada con HMAC, HttpOnly, SameSite=Lax, Secure, 60 días | ADR-0002 |
| Autenticación del admin | Contraseña en variable de entorno, comparada en tiempo constante; cookie `adm` firmada con su expiración, 8 h, SameSite=Strict | ADR-0004 |
| Fuerza bruta | 10 fallos por IP en 15 min → 429 | ADR-0004 |
| Autorización | Middleware en `/api/admin/*`: sin sesión válida, 401 | RN-05 |
| CSRF | POST solo del mismo origen y con `Content-Type: application/json` | ADR-0005 |
| Validación de entrada | UUID, nota entera de 1 a 5, paginación acotada, cuerpo de 4 KB como máximo | RN-02 |
| Inyección SQL | Solo consultas parametrizadas (`$1`, `$2`…) | — |
| XSS | CSP `script-src 'self'` sin inline; `textContent` en el frontend | `vercel.json` |
| Cabeceras | CSP, `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`; `Cache-Control: no-store` en la API | `vercel.json`, `server/app.js` |
| CSV | Celdas que empiezan por `= + - @` prefijadas con `'` | `server/csv.js` |
| Secretos | Solo en variables de entorno; la API no arranca si faltan o son débiles | RNF-01 |
| Datos personales | No se guardan del votante. Solo se guarda la IP de los intentos fallidos de login de admin, un día | RN-04 |

## 5. Estrategia de datos

- **Base de datos:** PostgreSQL. Neon en producción y PGlite en local y pruebas (ADR-0001, ADR-0006).
- **Migraciones:** SQL plano en `db/migrations/`, aplicado por `server/migrate.js` en una
  transacción por archivo y registrado en `schema_migrations`.
- **Invariantes en la base de datos**, no solo en el código:
  - `UNIQUE (voter_id, participant_id)`;
  - `CHECK` de nota y tipo;
  - FK sin cascada.

  El código traduce las violaciones a respuestas HTTP: `23505` → 409.
- **Transacciones:** cada voto es una sola sentencia `INSERT … SELECT` que comprueba que el
  participante está activo, así que no hacen falta transacciones explícitas.
- **Ranking:** la agregación se hace en SQL (conteos y distribución) y el promedio bayesiano en
  `server/ranking.js`.

Detalle en `10-esquema-base-de-datos.md`.

## 6. Estructura del repositorio

```
api/index.js            entrada de la Vercel Function
server/                 app Hono, adaptadores de BD, migraciones, seed, ranking, CSV
db/migrations/          migraciones SQL
db/participants.json    lista de participantes
src/                    JS y CSS de las páginas
index.html, admin.html  páginas de entrada de Vite
scripts/dev.js          entorno local (API + PGlite + Vite)
scripts/migrate.js      migraciones y participantes contra Neon
test/                   pruebas Vitest (unitarias e integración)
docs/                   esta documentación y los ADR
vercel.json             build, rutas y cabeceras de seguridad
.github/workflows/      CI
```

## 7. Decisiones

| ADR | Decisión |
| --- | -------- |
| [0001](adr/0001-stack-vercel-hono-neon.md) | Stack: Vercel (Vite + Hono) y Neon Postgres |
| [0002](adr/0002-identidad-votante-cookie-firmada.md) | Identidad del votante con token anónimo en cookie firmada |
| [0003](adr/0003-ranking-promedio-bayesiano.md) | Ranking con promedio bayesiano |
| [0004](adr/0004-autenticacion-admin.md) | Autenticación del admin con contraseña única y cookie firmada |
| [0005](adr/0005-proteccion-csrf.md) | Protección CSRF con mismo origen y JSON obligatorio |
| [0006](adr/0006-pglite-desarrollo-y-pruebas.md) | PGlite para desarrollo local y pruebas |

## Historial

| Versión | Fecha      | Autor        | Cambio           |
| ------- | ---------- | ------------ | ---------------- |
| 0.1.0   | 2026-12-04 | Danild Pérez | Creación inicial |
