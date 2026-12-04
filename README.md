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

Las decisiones y su fundamento están en [`docs/decisiones.md`](docs/decisiones.md).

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

1. **Neon:** crea un proyecto (región cercana al público, p. ej. `us-east`) y copia la cadena de
   conexión *pooled*.
2. **Esquema y participantes:**
   ```bash
   DATABASE_URL='postgres://…' pnpm db:migrate
   ```
3. **Vercel:** importa el repo y define estas variables de entorno en *Production* (y en *Preview*
   si usas una base de pruebas):

   | Variable | Valor |
   | -------- | ----- |
   | `DATABASE_URL` | cadena de conexión de Neon |
   | `ADMIN_PASSWORD` | 16 caracteres como mínimo |
   | `COOKIE_SECRET` | 32 caracteres aleatorios como mínimo (`node -e "console.log(crypto.randomBytes(32).toString('base64url'))"`) |
   | `APP_TIMEZONE` | zona horaria para el CSV, p. ej. `America/Managua` |

   Si falta alguna variable o es débil, la API no arranca: falla cerrada en lugar de quedar abierta.
4. Despliega y comprueba que `/api/participants` responde y que `/admin` pide la contraseña.

## Seguridad

- Voto único garantizado por la base de datos (`UNIQUE (voter_id, participant_id)`), no solo por la
  interfaz.
- El votante es anónimo: un identificador aleatorio en una cookie firmada (HttpOnly, SameSite=Lax,
  Secure). No se guardan datos personales ni IP de votantes.
- El admin usa contraseña comparada en tiempo constante y sesión en cookie firmada con 8 h de vida
  (HttpOnly, SameSite=Strict, Secure). Tras 10 intentos fallidos desde la misma IP se bloquea el
  login durante 15 minutos.
- Todo POST exige el mismo origen y `Content-Type: application/json` (protección CSRF). Los cuerpos
  están limitados a 4 KB.
- CSP estricta sin scripts inline y cabeceras de seguridad en páginas (`vercel.json`) y API.
- El CSV neutraliza las celdas que empiezan por `=`, `+`, `-` o `@` (inyección de fórmulas).
- Los secretos solo viven en variables de entorno. Rotar `COOKIE_SECRET` cierra todas las sesiones de
  admin, y también reinicia la identidad de los votantes.

## Checklist para el día de la feria

- [ ] La lista real de participantes está cargada (`pnpm db:migrate`) y sin los datos de ejemplo.
- [ ] Se borraron los votos de prueba (`delete from votes;` en la consola SQL de Neon).
- [ ] Probado desde varios teléfonos con datos móviles y con el wifi del lugar.
- [ ] El admin entra desde el dispositivo que se usará en la feria.
- [ ] Se exportó un CSV al cierre y se guardó un respaldo (rama o *snapshot* de Neon).

## Limitaciones conocidas

- Quien borre las cookies o use el modo incógnito puede votar otra vez. Por eso los resultados son
  indicativos (ver ADR-002 en `docs/decisiones.md`).
- Los participantes se gestionan con `db/participants.json`, no desde el panel.
