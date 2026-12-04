# 0011 — Reescritura de imports `.ts` para la función de Vercel y prueba en CI

- **Estado:** Propuesta
- **Fecha:** 2026-12-04
- **Propone:** agente (Claude)
- **Decide:** pendiente

## Contexto

En el primer despliegue la función de Vercel falló con «module not found» al buscar
`server/app.ts`. ADR-0007 había dejado este punto como «sin verificar».

Vercel compila cada `.ts` de la función a `.js` por separado y conserva las rutas de los imports tal
como están escritas: `api/index.js` sigue importando `'../server/app.ts'`, que no existe en el
servidor. Se reprodujo en local compilando con `tsc` a una carpeta temporal: sin reescritura, el
import queda `'../server/app.ts'` y Node responde `ERR_MODULE_NOT_FOUND`; con
`rewriteRelativeImportExtensions`, queda `'../server/app.js'` y el módulo carga.

Hilos de la comunidad de Vercel con el mismo síntoma:
[Hono API on Vercel crashes with ERR_MODULE_NOT_FOUND](https://community.vercel.com/t/hono-api-on-vercel-crashes-with-err-module-not-found-when-importing-server-files/35901)
y [Node Express TS source somehow being read as JS](https://community.vercel.com/t/node-express-ts-source-somehow-being-read-as-js/4900).
En el segundo se resolvió usando imports con `.js`.

## Opciones consideradas

1. **`rewriteRelativeImportExtensions` en `tsconfig.json`** — una línea, sin dependencias; `tsc`
   reescribe `.ts` → `.js` al emitir. Depende de que el compilador de Vercel respete esa opción.
2. **Imports con `.js` y `tsx` para los scripts** — la convención clásica de `NodeNext`, confirmada en
   la comunidad; pero Node no ejecuta los scripts con imports `.js` que apuntan a `.ts`, así que
   `dev`, `db:migrate` y `check:*` necesitan `tsx` (dependencia nueva).
3. **Empaquetar la API en el build** (esbuild) — independiente de cómo compile Vercel, pero añade una
   dependencia y cambia la estructura de la función.

## Decisión

Opción 1, elegida por el responsable el 2026-12-04, más una prueba en el CI:

- `tsconfig.json`: `"rewriteRelativeImportExtensions": true`. `pnpm typecheck` sigue sin emitir.
- `pnpm check:api-build` (`scripts/check-api-build.ts`): compila con `tsc` a
  `node_modules/.cache/api-build`, importa `api/index.js` con valores de relleno en las variables de
  entorno y comprueba que exporta `GET` y `POST`. Corre en el job de checks del CI. Se comprobó que
  falla si se quita la opción.

## Consecuencias

- **Sin verificar:** que el compilador de Vercel respete `rewriteRelativeImportExtensions`. Se
  comprueba con un deploy de preview. Si vuelve a fallar, se pasa a la opción 2 con su propio ADR.
- La prueba del CI detecta imports que no resuelven tras compilar con `tsc`; no reproduce
  exactamente el compilador de Vercel.
