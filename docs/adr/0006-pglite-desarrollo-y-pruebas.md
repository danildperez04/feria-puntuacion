# 0006 — PGlite para desarrollo local y pruebas

- **Estado:** Aceptada
- **Fecha:** 2026-12-04
- **Propone:** agente (Claude)
- **Decide:** Danild Pérez
- **Aprobación:** propuesta por el agente y aprobada por Danild Pérez el 2026-12-04, en la revisión de la fase de TypeScript.

## Contexto

Las pruebas y el desarrollo local tienen que correr contra Postgres para validar las restricciones
reales (`UNIQUE`, `CHECK`, FK), sin depender de la cuenta de Neon ni de la red.

## Opciones consideradas

1. **Postgres en Docker:** es fiel a producción, pero exige Docker en local y en el CI, y arranca
   más lento.
2. **Una rama de Neon para pruebas:** es el mismo motor, pero depende de la red y de credenciales en
   el CI.
3. **Simular la base de datos (mocks):** es rápido, pero no prueba las restricciones, que son
   justamente las reglas de negocio.
4. **PGlite:** Postgres compilado a WebAssembly, dentro del mismo proceso de Node.

## Decisión

Opción 4. `server/pglite.ts` expone la misma interfaz que el adaptador de Neon (`query` y `exec`):

- cada prueba crea una instancia en memoria;
- `pnpm dev` guarda los datos en `.data/pglite`.

## Consecuencias

- Las pruebas corren contra Postgres real, sin Docker ni red, también en el CI.
- PGlite vive en un módulo aparte para que la función de Vercel no lo empaquete.
- Cada prueba de integración tarda alrededor de un segundo en crear su base. Es aceptable con el
  tamaño actual de la suite.
