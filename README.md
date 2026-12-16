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

| Pieza         | Tecnología                                            | Archivo                                              |
| ------------- | ----------------------------------------------------- | ---------------------------------------------------- |
| Páginas       | HTML + TypeScript sin framework, compilado con Vite   | `index.html`, `admin.html`, `src/`                   |
| API           | Hono                                                  | `server/app.ts`, entrada de Vercel en `api/index.ts` |
| Base de datos | Neon Postgres (producción) y PGlite (local y pruebas) | `server/db.ts`, `server/pglite.ts`                   |
| Esquema       | Migraciones SQL                                       | `db/migrations/`                                     |
| Participantes | JSON que se carga con el script de migración          | `db/participants.json`                               |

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
pnpm lint && pnpm typecheck && pnpm test   # antes de dar algo por terminado
pnpm format:check                          # formato (Prettier)
pnpm check:decisions                       # dependencias y ADR registrados (ADR-0008)
pnpm build
```

Las pruebas unitarias están junto al código (`server/*.spec.ts`) y las de la API completa, contra
PGlite, en `test/api.e2e.spec.ts`. El CI (`.github/workflows/ci.yml`) ejecuta todo en cada push a
`main` y en cada PR, y valida con commitlint los commits y el título del PR. Los hooks locales
(husky) validan el mensaje de cada commit y formatean los archivos preparados.

## Asistentes de IA

Quien use un asistente de código (Claude, Cursor, Copilot…) debe hacer que lea
[`AGENTS.md`](AGENTS.md), que fija qué puede decidir solo y qué tiene que consultar.

## Participantes

La lista de la organización (CSV) va en `db/private/`, que git ignora porque tiene datos
personales: el repositorio es público (ADR-0012).

```bash
pnpm participants:import [db/private/lista.csv]   # regenera db/participants.json
```

Del CSV solo salen el nombre visible (columna «Emprendimiento o persona», o la persona responsable si
está vacía) y el grupo según «Lista de origen»: «Participantes lácteos» → productores lácteos
(`cooperativa`) y «Emprendimientos feria» → emprendimientos. El orden del archivo es el orden de la
lista. `pnpm dev` y el workflow de migraciones cargan `db/participants.json`: los nombres existentes
se actualizan y quien ya no está en la lista se oculta (`active = false`) sin borrar sus votos.

## Despliegue

Vercel (páginas y API) + Neon (Postgres). Los pasos, las variables de entorno y los respaldos están en
[`docs/11-guia-despliegue.md`](docs/11-guia-despliegue.md). Resumen:

- Las migraciones y los participantes se aplican en Neon con el workflow manual _Migraciones
  (producción)_, que exige aprobación (ADR-0010).
- Vercel despliega solo cada merge a `main`, con `DATABASE_URL`, `ADMIN_PASSWORD`, `COOKIE_SECRET` y
  `APP_TIMEZONE` como variables del proyecto.
- release-please versiona y escribe el `CHANGELOG.md`; Dependabot mantiene las dependencias
  (ADR-0009).

## Seguridad

El resumen de controles está en [`docs/14-arquitectura.md`](docs/14-arquitectura.md) §4, y las
decisiones en los ADR 0002, 0004 y 0005. La checklist del día de la feria está en
[`docs/15-checklist-uat-s1.md`](docs/15-checklist-uat-s1.md) y en
[`docs/11-guia-despliegue.md`](docs/11-guia-despliegue.md) §5 y §6.

## Limitaciones conocidas

- Quien borre las cookies o use el modo incógnito puede votar otra vez. Por eso los resultados son
  indicativos ([ADR-0002](docs/adr/0002-identidad-votante-cookie-firmada.md)).
- Los participantes se gestionan con `db/participants.json`, no desde el panel.
