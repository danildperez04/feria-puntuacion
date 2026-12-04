<!--
Título del PR en Conventional Commits con alcance; será el commit de `main` tras el squash:
  feat(vote): show a confirmation stamp after voting
Alcances válidos: commitlint.config.mjs. Una historia por PR.
-->

## Historia

HU-XX — <!-- qué puede hacer ahora el usuario, en una frase -->

Closes #<!-- número del issue, si existe -->

## Qué cambia

-

## Cómo se probó

- [ ] `pnpm lint && pnpm typecheck && pnpm test`
- [ ] `pnpm format:check && pnpm check:decisions`
- [ ] Revisado en el navegador a 1366 px y 390 px (si toca interfaz)

<!-- Comandos ejecutados y su resultado, o casos del plan de pruebas (PT-XX) que cubre. -->

## Definición de terminado (docs/03-backlog-del-producto.md §4)

- [ ] Cumple los criterios de aceptación de la historia
- [ ] Pruebas para las reglas de negocio nuevas
- [ ] Documentación actualizada (esquema, backlog, trazabilidad en docs/00)
- [ ] Sin migraciones editadas: los cambios de esquema van en una migración nueva
- [ ] Si hay migración nueva: aplicada en producción con el workflow «Migraciones» **antes** del merge

## Decisiones y uso de IA

- [ ] Sin dependencias, cambios de stack o de seguridad sin aprobar (AGENTS.md §4.1)
- [ ] Las decisiones nuevas tienen su ADR; lo no verificado está marcado «sin verificar»

<!-- Si un agente de IA escribió parte del cambio, indícalo. Quien abre el PR responde por todo. -->
