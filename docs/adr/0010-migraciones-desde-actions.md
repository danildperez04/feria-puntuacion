# 0010 — Migraciones de producción desde Actions con aprobación

- **Estado:** Propuesta
- **Fecha:** 2026-12-04
- **Propone:** agente (Claude)
- **Decide:** pendiente

## Contexto

Vercel despliega cada merge a `main`. Las migraciones y la carga de participantes
(`pnpm db:migrate`) necesitan la `DATABASE_URL` de producción de Neon. Hasta ahora la guía las
ejecutaba desde la máquina local, con la cadena en la línea de comandos. El repositorio será público.

## Opciones consideradas

1. **Seguir en local** — ningún secreto de producción en GitHub, pero depende de una máquina, no deja
   registro y la cadena acaba en el historial de la shell si no se usa `.env`.
2. **Automático en cada push a `main`** — cómodo, pero un merge cambia producción sin un paso de
   aprobación y compite con el despliegue de Vercel.
3. **Workflow manual con environment protegido** — `workflow_dispatch` en el environment
   `production`, con revisor obligatorio y la `DATABASE_URL` como secreto del environment.

## Decisión

Opción 3, elegida por el responsable el 2026-12-04 (`.github/workflows/migrate.yml`):

- Solo se lanza a mano, solo desde `main` y escribiendo `migrar` en el campo de confirmación.
- El job usa el environment `production`: no arranca sin la aprobación del responsable, y solo ahí
  existe el secreto `DATABASE_URL`, que ningún otro workflow puede leer.
- Permisos de solo lectura del repositorio; una sola ejecución a la vez (`concurrency`).
- Se lanza **antes** del merge del código que usa el nuevo esquema; las migraciones tienen que ser
  compatibles con la versión anterior.

Según la documentación de GitHub, los revisores obligatorios de un environment están disponibles en
repositorios públicos en todos los planes; en privados dependen del plan
([Managing environments](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)).
Si el repositorio pasara a privado, hay que revisar esta decisión.

## Consecuencias

- La configuración del environment es manual y única (`11-guia-despliegue.md` §4.1).
- Cada migración queda registrada en el historial de Actions, con quién la aprobó.
- La ejecución local sigue siendo posible como respaldo, con la cadena en `.env`.
- **Sin verificar:** `scripts/migrate.ts` contra un Neon real (solo se probó con PGlite) y el
  workflow en GitHub. Se comprueban en el primer despliegue.
