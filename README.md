# Feria de cooperativas: sistema de puntuación

App web para que el público de la feria de cooperativas y emprendimientos del Corredor Seco
(Fundación Ayuda en Acción) puntúe del 1 al 5 lo que probó, y para que la organización vea el ranking
y las votaciones en un panel de administración.

- **Votación** (`/`): el votante elige una cooperativa o emprendimiento y lo puntúa. Un voto por
  teléfono y participante.
- **Panel** (`/admin`): ranking con promedio bayesiano, distribución de notas, lista de votos
  filtrable y exportación a CSV. Se protege con contraseña.

## Arquitectura

```
Navegador ──> Vercel ── estático (Vite): index.html, admin.html
                    └── /api/* ──> Vercel Function (Hono) ──> Neon (Postgres)
```

| Pieza | Tecnología | Archivo |
| ----- | ---------- | ------- |
| Páginas | HTML + JS sin framework, compilado con Vite | `index.html`, `admin.html`, `src/` |
| API | Hono | `server/app.js`, entrada de Vercel en `api/index.js` |
| Base de datos | Neon Postgres (producción) y PGlite (local y pruebas) | `server/db.js`, `server/pglite.js` |
| Esquema | Migraciones SQL | `db/migrations/` |
| Participantes | JSON que se carga con el script de migración | `db/participants.json` |

La documentación completa está en [`docs/`](docs/README.md): definición, PRD, backlog, arquitectura,
esquema de base de datos, despliegue, plan de pruebas, glosario, checklist UAT y los
[ADR](docs/adr/README.md), uno por decisión.

## Desarrollo local

Requisitos: Node 24 y pnpm.

```bash
pnpm install
cp .env.example .env   # opcional: pon ADMIN_PASSWORD y COOKIE_SECRET
pnpm dev               # http://localhost:5173 y /admin.html
pnpm dev --host        # también accesible desde otros dispositivos de la red local
```

En local no hace falta Neon: `pnpm dev` usa un Postgres embebido (PGlite) guardado en `.data/`,
aplica las migraciones y carga los participantes. Si no hay `ADMIN_PASSWORD`, imprime una contraseña
temporal en la consola.

## Pruebas

```bash
pnpm test    # API completa contra PGlite, ranking, CSV y validación de participantes
pnpm build
```

El CI (`.github/workflows/ci.yml`) ejecuta los dos comandos en cada push a `main` y en cada PR.

## Participantes

Edita `db/participants.json` con la lista real. Cada elemento lleva `name`, `type` (`cooperativa` o
`emprendimiento`) y, si hace falta, `"active": false` para ocultarlo. El orden del archivo es el
orden de la lista. Luego ejecuta `pnpm db:migrate`. Los nombres existentes se actualizan y no se
borra nada, así que un participante con votos nunca pierde su historial.

## Despliegue

Vercel (páginas y API) + Neon (Postgres). Los pasos, las variables de entorno y los respaldos están en
[`docs/11-guia-despliegue.md`](docs/11-guia-despliegue.md). Resumen:

```bash
DATABASE_URL='postgres://…' pnpm db:migrate   # esquema + participantes en Neon
```

Después, importar el repo en Vercel con `DATABASE_URL`, `ADMIN_PASSWORD`, `COOKIE_SECRET` y
`APP_TIMEZONE`.

## Seguridad

El resumen de controles está en [`docs/14-arquitectura.md`](docs/14-arquitectura.md) §4, y las
decisiones en los ADR 0002, 0004 y 0005. La checklist del día de la feria está en
[`docs/15-checklist-uat-s1.md`](docs/15-checklist-uat-s1.md) y en
[`docs/11-guia-despliegue.md`](docs/11-guia-despliegue.md) §5 y §6.

## Limitaciones conocidas

- Quien borre las cookies o use el modo incógnito puede votar otra vez. Por eso los resultados son
  indicativos ([ADR-0002](docs/adr/0002-identidad-votante-cookie-firmada.md)).
- Los participantes se gestionan con `db/participants.json`, no desde el panel.
