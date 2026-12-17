# Decisiones de arquitectura (ADR)

Cada decisión que cambia cómo se construye el sistema queda registrada aquí, con su
contexto y las alternativas descartadas, para que dentro de un año se entienda por qué.

| ADR                                                  | Decisión                                                              | Estado    |
| ---------------------------------------------------- | --------------------------------------------------------------------- | --------- |
| [0001](0001-stack-vercel-hono-neon.md)               | Stack: Vercel (Vite + Hono) y Neon Postgres                           | Aceptada  |
| [0002](0002-identidad-votante-cookie-firmada.md)     | Identidad del votante con token anónimo en cookie firmada             | Aceptada  |
| [0003](0003-ranking-promedio-bayesiano.md)           | Ranking con promedio bayesiano                                        | Aceptada  |
| [0004](0004-autenticacion-admin.md)                  | Autenticación del admin con contraseña única y cookie firmada         | Aceptada  |
| [0005](0005-proteccion-csrf.md)                      | Protección CSRF con mismo origen y JSON obligatorio                   | Aceptada  |
| [0006](0006-pglite-desarrollo-y-pruebas.md)          | PGlite para desarrollo local y pruebas                                | Aceptada  |
| [0007](0007-typescript-y-convenciones.md)            | TypeScript estricto y convenciones del playbook                       | Aceptada  |
| [0008](0008-limites-de-los-agentes.md)               | Límites de los agentes de IA y chequeo de decisiones en CI            | Aceptada  |
| [0009](0009-flujo-git-y-versionado.md)               | Flujo de git con solo `main`, commitlint, release-please y Dependabot | Propuesta |
| [0010](0010-migraciones-desde-actions.md)            | Migraciones de producción desde Actions con aprobación                | Propuesta |
| [0011](0011-imports-ts-en-vercel.md)                 | Reescritura de imports `.ts` para la función de Vercel y prueba en CI | Propuesta |
| [0012](0012-lista-de-participantes-desde-csv.md)     | Lista de participantes desde el CSV de la organización                | Propuesta |
| [0013](0013-gestion-de-participantes-en-el-panel.md) | Añadir y ocultar participantes desde el panel                         | Propuesta |

## Cómo escribir uno

Copiar `plantilla.md` a `NNNN-titulo-corto.md` (número siguiente), completar y abrir un
PR. **Propone** dice quién la plantea (persona o agente) y **Decide**, la persona que la
aprueba. Un agente solo escribe ADR en `Propuesta` con `Decide: pendiente`; la persona
responsable lo pasa a `Aceptada`. `pnpm check:decisions` rechaza un ADR aceptado sin
aprobador o aprobado por un agente (ADR-0008). Estados: `Propuesta` → `Aceptada` o `Rechazada`; una decisión que se reemplaza
pasa a `Reemplazada por NNNN` (no se borra).
