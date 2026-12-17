# Arquitectura — Feria de cooperativas: sistema de puntuación

**Versión:** 0.4.0
**Fecha:** 2026-12-04
**Autor:** Danild Pérez

---

## 1. Arquitectura general

Las páginas son estáticas y la API corre como una función serverless en el **mismo dominio**, con
Postgres gestionado detrás. No hay servidor propio.

```
┌──────────── Navegador (móvil) ────────────┐
│ index.html + src/vote.ts   (votación)     │
│ admin.html + src/admin.ts  (panel)        │
└───────────────┬───────────────────────────┘
                │ HTTPS, fetch JSON, cookies HttpOnly
┌───────────────▼──────────── Vercel ───────┐
│ CDN: dist/ (Vite)                         │
│ Function /api/*: api/index.ts → Hono      │
│   server/app.ts  (rutas, seguridad)       │
│   server/ranking.ts, server/csv.ts        │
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

En local, `scripts/dev.ts` levanta la misma app Hono en Node (puerto 8787) con PGlite, y Vite (puerto 5173) hace de proxy para `/api`.

## 2. Backend

- **Framework:** Hono 4, sin estado en memoria. Todo el estado está en la base de datos o en cookies
  firmadas, así que la función puede escalar a varias instancias.
- **Capas:** es un sistema pequeño, así que no hay capas formales.
  - `server/app.ts`: rutas, middleware y consultas SQL.
  - `server/ranking.ts` y `server/csv.ts`: lógica pura, probada aparte.
  - `server/participants.ts`: reglas del nombre y el tipo, comunes al seed y al panel.
  - `server/db.ts` y `server/pglite.ts`: adaptadores con la misma interfaz (`query`, `exec`).
- **Rutas:**

| Método | Ruta                                           | Acceso            | Descripción                                                    |
| ------ | ---------------------------------------------- | ----------------- | -------------------------------------------------------------- |
| GET    | `/api/participants`                            | Público           | Participantes activos y votos propios; entrega la cookie `vid` |
| POST   | `/api/votes`                                   | Votante con `vid` | Registra un voto: 201, 400, 401, 404 o 409                     |
| POST   | `/api/admin/login`                             | Público           | Inicia sesión de admin: 204, 401 o 429                         |
| POST   | `/api/admin/logout`                            | Público           | Borra la cookie de sesión                                      |
| GET    | `/api/admin/me`                                | Admin             | 204 si la sesión es válida                                     |
| GET    | `/api/admin/ranking?m=`                        | Admin             | Cifras resumen y ranking                                       |
| GET    | `/api/admin/votes?participant=&limit=&offset=` | Admin             | Votos paginados                                                |
| GET    | `/api/admin/export.csv`                        | Admin             | CSV de todos los votos                                         |
| GET    | `/api/admin/participants`                      | Admin             | Todos los participantes, también los ocultos                   |
| POST   | `/api/admin/participants`                      | Admin             | Añade un participante: 201, 400 o 409                          |
| POST   | `/api/admin/participants/:id/active`           | Admin             | Oculta o vuelve a mostrar: 200, 400 o 404                      |

- **Errores:**
  - JSON `{ "error": "<código>" }` con el estado HTTP que corresponde.
  - Los errores inesperados se registran en el log y responden 500 `internal_error`, sin detalles
    internos.

## 3. Frontend

- **Framework:** ninguno. HTML y TypeScript de módulos (ADR-0007), compilados con Vite en dos páginas de
  entrada: `index.html` y `admin.html`. Para dos pantallas, un framework añadiría peso y dependencias
  sin beneficio.
- **Estado:** en memoria del módulo. El servidor es la fuente de verdad: no se usa `localStorage`.
- **Comunicación:** `src/api.ts` envuelve `fetch` (JSON y `credentials: same-origin`) y lanza un
  `ApiError` con el estado HTTP.
- **Renderizado:** todo el texto que viene de la API se inserta con `textContent`, nunca con
  `innerHTML`, para evitar XSS.
- **Estilos:** `src/styles.css`, compartido por las dos páginas. Mobile-first, con modo oscuro por
  `light-dark()`.

## 4. Seguridad

| Aspecto                 | Cómo se resuelve                                                                                                               | Referencia                     |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------ |
| Identidad del votante   | Id aleatorio de 128 bits en la cookie `vid`, firmada con HMAC, HttpOnly, SameSite=Lax, Secure, 60 días                         | ADR-0002                       |
| Autenticación del admin | Contraseña en variable de entorno, comparada en tiempo constante; cookie `adm` firmada con su expiración, 8 h, SameSite=Strict | ADR-0004                       |
| Fuerza bruta            | 10 fallos por IP en 15 min → 429                                                                                               | ADR-0004                       |
| Autorización            | Middleware en `/api/admin/*`: sin sesión válida, 401                                                                           | RN-05                          |
| CSRF                    | POST solo del mismo origen y con `Content-Type: application/json`                                                              | ADR-0005                       |
| Validación de entrada   | UUID, nota entera de 1 a 5, paginación acotada, cuerpo de 4 KB como máximo                                                     | RN-02                          |
| Inyección SQL           | Solo consultas parametrizadas (`$1`, `$2`…)                                                                                    | —                              |
| XSS                     | CSP `script-src 'self'` sin inline; `textContent` en el frontend                                                               | `vercel.json`                  |
| Cabeceras               | CSP, `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`; `Cache-Control: no-store` en la API          | `vercel.json`, `server/app.ts` |
| CSV                     | Celdas que empiezan por `= + - @` prefijadas con `'`                                                                           | `server/csv.ts`                |
| Secretos                | Solo en variables de entorno; la API no arranca si faltan o son débiles                                                        | RNF-01                         |
| Datos personales        | No se guardan del votante. Solo se guarda la IP de los intentos fallidos de login de admin, un día                             | RN-04                          |

## 5. Estrategia de datos

- **Base de datos:** PostgreSQL. Neon en producción y PGlite en local y pruebas (ADR-0001, ADR-0006).
- **Migraciones:** SQL plano en `db/migrations/`, aplicado por `server/migrate.ts` en una
  transacción por archivo y registrado en `schema_migrations`.
- **Invariantes en la base de datos**, no solo en el código:
  - `UNIQUE (voter_id, participant_id)`;
  - `CHECK` de nota y tipo;
  - FK sin cascada.

  El código traduce las violaciones a respuestas HTTP: `23505` → 409.

- **Transacciones:** cada voto es una sola sentencia `INSERT … SELECT` que comprueba que el
  participante está activo, así que no hacen falta transacciones explícitas.
- **Ranking:** la agregación se hace en SQL (conteos y distribución) y el promedio bayesiano en
  `server/ranking.ts`.

Detalle en `10-esquema-base-de-datos.md`.

## 6. Estructura del repositorio

```
api/index.ts               entrada de la Vercel Function
server/                    app Hono, adaptadores de BD, migraciones, seed, ranking, CSV
server/*.spec.ts           pruebas unitarias, junto al código
db/migrations/             migraciones SQL
db/participants.json       lista pública de participantes (generada, ADR-0012)
db/private/                 CSV original de la organización; git lo ignora (datos personales)
test/fixtures/             participantes de ejemplo para las pruebas
src/                       TypeScript y CSS de las páginas (tsconfig propio, DOM)
index.html, admin.html     páginas de entrada de Vite
scripts/dev.ts             entorno local (API + PGlite + Vite)
scripts/migrate.ts         migraciones y participantes contra Neon
scripts/check-decisions.ts chequeo de dependencias y ADR (ADR-0008)
tools/                     lógica del chequeo de decisiones y sus pruebas
test/                      pruebas de la API completa (*.e2e.spec.ts) y helpers
docs/                      esta documentación y los ADR
AGENTS.md (CLAUDE.md)      instrucciones y límites para asistentes de IA
vercel.json                build, rutas y cabeceras de seguridad
.github/workflows/         CI
```

Node 24 ejecuta los `.ts` directamente (eliminación de tipos), sin paso de compilación: los imports
relativos llevan la extensión `.ts` y solo se usa sintaxis borrable (`erasableSyntaxOnly`). Vite
compila los `.ts` del navegador. Ver ADR-0007.

Vercel compila cada `.ts` de la función a `.js` por separado y no cambia las rutas de los imports.
`rewriteRelativeImportExtensions` hace que `tsc` emita `./app.js` en lugar de `./app.ts`, y
`pnpm check:api-build` compila la función así e importa el resultado en el CI (ADR-0011).

## 7. Decisiones

| ADR                                                      | Decisión                                                              |
| -------------------------------------------------------- | --------------------------------------------------------------------- |
| [0001](adr/0001-stack-vercel-hono-neon.md)               | Stack: Vercel (Vite + Hono) y Neon Postgres                           |
| [0002](adr/0002-identidad-votante-cookie-firmada.md)     | Identidad del votante con token anónimo en cookie firmada             |
| [0003](adr/0003-ranking-promedio-bayesiano.md)           | Ranking con promedio bayesiano                                        |
| [0004](adr/0004-autenticacion-admin.md)                  | Autenticación del admin con contraseña única y cookie firmada         |
| [0005](adr/0005-proteccion-csrf.md)                      | Protección CSRF con mismo origen y JSON obligatorio                   |
| [0006](adr/0006-pglite-desarrollo-y-pruebas.md)          | PGlite para desarrollo local y pruebas                                |
| [0007](adr/0007-typescript-y-convenciones.md)            | TypeScript estricto y convenciones del playbook                       |
| [0008](adr/0008-limites-de-los-agentes.md)               | Límites de los agentes de IA y chequeo de decisiones en CI            |
| [0009](adr/0009-flujo-git-y-versionado.md)               | Flujo de git con solo `main`, commitlint, release-please y Dependabot |
| [0010](adr/0010-migraciones-desde-actions.md)            | Migraciones de producción desde Actions con aprobación                |
| [0011](adr/0011-imports-ts-en-vercel.md)                 | Reescritura de imports `.ts` para la función de Vercel y prueba en CI |
| [0012](adr/0012-lista-de-participantes-desde-csv.md)     | Lista de participantes desde el CSV de la organización                |
| [0013](adr/0013-gestion-de-participantes-en-el-panel.md) | Añadir y ocultar participantes desde el panel                         |

## 8. Dependencias

Toda dependencia de `package.json` está en esta tabla con el ADR que la justifica.
`pnpm check:decisions` falla en el CI si falta alguna, si sobra alguna o si el ADR citado no
existe (ADR-0008). Añadir una dependencia requiere la aprobación del responsable del proyecto.

| Paquete                           | Uso                                                    | Justificación |
| --------------------------------- | ------------------------------------------------------ | ------------- |
| `hono`                            | Framework de la API                                    | ADR-0001      |
| `@neondatabase/serverless`        | Driver de Postgres para Neon en la Vercel Function     | ADR-0001      |
| `@hono/node-server`               | Servir la app Hono en Node en el entorno local         | ADR-0006      |
| `@electric-sql/pglite`            | Postgres embebido para desarrollo local y pruebas      | ADR-0006      |
| `vite`                            | Servidor de desarrollo y build de las páginas          | ADR-0001      |
| `vitest`                          | Pruebas unitarias y de la API                          | ADR-0007      |
| `typescript`                      | Comprobación de tipos (`pnpm typecheck`), fijado 6.0.3 | ADR-0007      |
| `@types/node`                     | Tipos de Node para el código de servidor               | ADR-0007      |
| `eslint`                          | Lint                                                   | ADR-0007      |
| `@eslint/js`                      | Reglas recomendadas de ESLint                          | ADR-0007      |
| `typescript-eslint`               | Reglas de ESLint para TypeScript                       | ADR-0007      |
| `globals`                         | Variables globales de Node y navegador para ESLint     | ADR-0007      |
| `eslint-config-prettier`          | Desactiva reglas de ESLint que chocan con Prettier     | ADR-0007      |
| `prettier`                        | Formato del código y la documentación                  | ADR-0007      |
| `@commitlint/cli`                 | Valida los mensajes de commit y el título del PR       | ADR-0009      |
| `@commitlint/config-conventional` | Reglas base de Conventional Commits                    | ADR-0009      |
| `husky`                           | Hooks locales de git (`commit-msg`, `pre-commit`)      | ADR-0009      |
| `lint-staged`                     | ESLint y Prettier sobre los archivos preparados        | ADR-0009      |

## Historial

| Versión | Fecha      | Autor        | Cambio                                                   |
| ------- | ---------- | ------------ | -------------------------------------------------------- |
| 0.1.0   | 2026-12-04 | Danild Pérez | Creación inicial                                         |
| 0.2.0   | 2026-12-04 | Danild Pérez | Migración a TypeScript; §8 Dependencias; ADR 0007 y 0008 |
| 0.3.0   | 2026-12-04 | Danild Pérez | Herramientas de commits y workflows; ADR 0009 y 0010     |
| 0.4.0   | 2026-12-17 | Danild Pérez | Rutas de gestión de participantes; ADR 0013              |
