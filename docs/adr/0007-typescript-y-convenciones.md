# 0007 — TypeScript estricto y convenciones del playbook

- **Estado:** Aceptada
- **Fecha:** 2026-12-04
- **Propone:** agente (Claude)
- **Decide:** Danild Gabriel Pérez Martínez

## Contexto

La primera versión se escribió en JavaScript. Fue una decisión del agente que no se consultó: el
playbook (`CONVENCIONES.md` §6 y §7) pide TypeScript, Prettier, EditorConfig, pruebas unitarias junto
al código en `*.spec.ts` con nombres en español y `pnpm lint && pnpm typecheck && pnpm test` antes de
dar algo por terminado. El responsable pidió migrar y alinear el repositorio a esas convenciones; este
ADR registra cómo se hizo, para su aprobación.

## Opciones consideradas

1. **Seguir en JavaScript con JSDoc** — sin migración, pero se aparta del playbook y los tipos no se
   comprueban de verdad.
2. **TypeScript con paso de compilación (`tsc` o un bundler para la API)** — más configuración y un
   artefacto más que desplegar.
3. **TypeScript sin compilación en Node** — Node 24 elimina los tipos al ejecutar. `tsc` solo
   comprueba (`noEmit`) y Vite compila el código del navegador.

## Decisión

Opción 3:

- `strict` más `noUncheckedIndexedAccess`, `noImplicitOverride` y `noFallthroughCasesInSwitch`.
- `erasableSyntaxOnly` y `verbatimModuleSyntax`: solo sintaxis que Node sabe borrar (sin `enum` ni
  `namespace`). Los imports relativos llevan la extensión `.ts` (`allowImportingTsExtensions`).
- Dos `tsconfig`: el raíz para el código de Node (`server`, `api`, `scripts`, `tools`, `test`) y
  `src/tsconfig.json` para el navegador (DOM).
- ESLint 10 con configuración plana basada en la de storecore: `@eslint/js`, `typescript-eslint`,
  `globals` y `eslint-config-prettier`. Prettier y EditorConfig copiados de la plantilla del playbook.
- Vitest: unitarias en `server/*.spec.ts` y `tools/*.spec.ts`; la API completa en
  `test/api.e2e.spec.ts`.
- **TypeScript fijado a 6.0.3**, no a la última (7.0.2): `typescript-eslint` 8.74 exige
  `typescript >=4.8.4 <6.1.0` en sus `peerDependencies`. Se sube cuando `typescript-eslint` admita la 7.

## Consecuencias

- El CI comprueba formato, lint y tipos además de las pruebas.
- **Sin verificar:** que la Vercel Function resuelva los imports `.ts` de `api/index.ts`. No se pudo
  ejecutar `vercel build` en local durante la migración. Se comprueba en el primer despliegue
  (`11-guia-despliegue.md`); si falla, la alternativa es empaquetar la API con un paso de build, como
  nueva decisión.
- La versión fija de TypeScript hay que revisarla cuando salga una versión de `typescript-eslint`
  compatible con la 7.
