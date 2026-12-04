# AGENTS.md

Instrucciones para asistentes de código (Claude, Cursor, Copilot, opencode y similares)
que trabajen en este repositorio. **Léelas antes de escribir o modificar código.**
`CLAUDE.md` es un enlace a este archivo.

## 1. Contexto

Feria de cooperativas — sistema de puntuación: el público de la feria de cooperativas lácteas y
emprendimientos del Corredor Seco (Fundación Ayuda en Acción, 18 dic 2026) puntúa del 1 al 5 lo que
probó; la organización ve el ranking y los votos en un panel de admin.

| Carpeta              | Aplicación                                 | Tecnología                       |
| -------------------- | ------------------------------------------ | -------------------------------- |
| `src/`, `*.html`     | Páginas de votación y panel                | TypeScript sin framework, Vite   |
| `server/`, `api/`    | API (Vercel Function)                      | Hono, Node 24                    |
| `db/`                | Migraciones SQL y lista de participantes   | Neon Postgres; PGlite en local   |
| `scripts/`, `tools/` | Entorno local, migraciones, chequeos de CI | TypeScript ejecutado por Node 24 |

| Dato                                               | Valor                                                                 |
| -------------------------------------------------- | --------------------------------------------------------------------- |
| Idioma de la documentación, comentarios e interfaz | Español; los comentarios del código hoy están en inglés (por decidir) |
| Idioma del código, identificadores y commits       | Inglés                                                                |
| Tablas y columnas                                  | Inglés, `snake_case`, plural (desviación: `docs/10` §1)               |
| Fechas                                             | `timestamptz` en BD; zona `APP_TIMEZONE` en el CSV                    |

## 2. Documentos obligatorios

| Voy a trabajar en…           | Debo leer                                                   |
| ---------------------------- | ----------------------------------------------------------- |
| Cualquier cosa               | `docs/14-arquitectura.md` y `docs/12-plan-pruebas.md`       |
| Base de datos o migraciones  | `docs/10-esquema-base-de-datos.md`                          |
| Reglas de negocio            | `docs/02-prd-mvp-moscow.md` §2                              |
| Seguridad                    | `docs/14-arquitectura.md` §4 y ADR 0002, 0004, 0005         |
| Una decisión de arquitectura | `docs/adr/` (registrar un ADR en `Propuesta` antes de nada) |
| Estado y próximos pasos      | `docs/00-estado-del-proyecto.md`                            |

## 3. Reglas innegociables

1. **Un voto por votante y participante**, garantizado por `UNIQUE (voter_id, participant_id)` en la
   base de datos, no solo en el código.
2. **No se guardan datos personales del votante.** El votante es un id aleatorio en una cookie
   firmada (ADR-0002).
3. **El esquema cambia solo por migración** nueva en `db/migrations/`; una migración ya aplicada no
   se edita.
4. **La autorización es del servidor.** Ocultar una opción en la interfaz no es seguridad.
5. **SQL siempre parametrizado** (`$1`, `$2`…); nunca interpolar valores en el texto.
6. **Texto de la API al DOM solo con `textContent`**, nunca `innerHTML`.
7. **Secretos solo en variables de entorno.** Nunca en el código, en los logs ni en los commits.
8. **Mensajes de error en español y accionables** en la interfaz; nunca SQL ni trazas al cliente.

## 4. Límites de los agentes

El agente propone; la persona responsable (Danild Pérez) decide. Ver ADR-0008.

### 4.1 Necesita aprobación explícita antes de hacerse

- Añadir, quitar o cambiar de versión mayor una dependencia.
- Cambiar el stack, el lenguaje, el framework, el proveedor o la forma de desplegar.
- Cambiar el esquema de la base de datos o las reglas de negocio.
- Cualquier cambio que afecte a la seguridad: autenticación, cookies, cabeceras, CSP, CORS, CSRF,
  validación, secretos, datos personales.
- Ampliar o reducir el alcance de la tarea, o desviarse del playbook (`~/Dev/playbook`).
- Acciones destructivas o externas: borrar datos, reescribir el historial, `push`, desplegar.

Para pedirla: explicar el problema, dar las opciones con sus ventajas y desventajas, recomendar una
con su fundamento técnico o de producto (siempre con la seguridad en cuenta) y **esperar la
respuesta**. Un silencio o un "continúa" sobre otra cosa no es aprobación.

### 4.2 Decisiones registradas

- Toda decisión aprobada queda en un ADR de `docs/adr/`. El agente lo escribe en estado `Propuesta`
  con `Propone: agente (<nombre>)` y `Decide: pendiente`.
- **Solo la persona responsable** pasa un ADR a `Aceptada` y pone su nombre en **Decide**. El agente
  no lo hace por ella, aunque crea que ya lo aprobó.
- Una dependencia nueva lleva su fila en `docs/14-arquitectura.md` §8 con el ADR que la justifica.
- `pnpm check:decisions` lo comprueba en el CI.

### 4.3 No inventar

- APIs, opciones y versiones se comprueban en la documentación oficial, en los tipos
  (`node_modules/**/*.d.ts`) o ejecutando código, y se cita la fuente. No se escriben de memoria.
- Lo que no se pudo comprobar se marca **"sin verificar"**, en el código o en la documentación y en
  el resumen al usuario.
- Nunca se dice que algo está probado o funciona sin haberlo ejecutado. Se informa del comando y de
  su resultado, también cuando falla.
- No se inventan datos del negocio (participantes, fechas, país, reglas). Si hacen falta para avanzar,
  se usan supuestos **marcados como tales** y se anotan en `docs/00-estado-del-proyecto.md` §5.
- Se siguen las convenciones y los ejemplos que ya existen en el repo y en el playbook antes que
  crear patrones nuevos.

### 4.4 Forma de trabajar

- **Por fases.** Cada fase tiene un objetivo acotado; al terminarla, el agente para, resume qué
  hizo, qué verificó, qué queda sin verificar y qué decisiones esperan aprobación, y espera la
  revisión antes de seguir.
- Commits atómicos y locales en Conventional Commits. `push` y PR los hace la persona responsable.
- Todo el código del agente lo revisa y aprueba la persona responsable antes de integrarse.

## 5. Comandos

```bash
pnpm install
pnpm dev                                   # local: API + PGlite + Vite en http://localhost:5173
pnpm lint && pnpm typecheck && pnpm test   # antes de dar algo por terminado
pnpm format:check && pnpm check:decisions  # también los corre el CI
pnpm check:api-build                       # la función de Vercel compilada carga (ADR-0011)
pnpm build
```

## 6. Git

- Solo `main` (ADR-0009): una rama corta por historia (`feature/hu-XX-<slug>`), PR a `main` con
  squash. No apilar ramas.
- Conventional Commits en inglés con **alcance obligatorio** de `commitlint.config.mjs`
  (`feat(vote): …`). Los hooks de husky lo validan en cada commit; no se saltan con `--no-verify`.
- Commits pequeños, uno por cambio lógico.
- Las migraciones de producción se aplican solo con el workflow _Migraciones (producción)_, que
  aprueba la persona responsable (ADR-0010). El agente nunca usa una `DATABASE_URL` de producción.
- Commits locales sí; `git push` y PR no: los hace la persona responsable.
- Los planes de trabajo no van en el repo: se guardan en
  `~/Dev/plans/feria-puntuacion/AAAA-MM-DD-<slug>.md`.

## 7. Documentación

Si el cambio altera el comportamiento, actualiza el `docs/NN-*.md` correspondiente en el mismo commit
y agrega una fila a su tabla de historial.

## 8. Convenciones comunes

Este repo sigue el playbook en `~/Dev/playbook` (`CONVENCIONES.md` y `METODOLOGIA.md`), con las
desviaciones documentadas en `docs/`. Si detectas una mejora que aplica a todos los proyectos,
propónla en el playbook (ver su `AGENTS.md`) en lugar de desviarte aquí.
