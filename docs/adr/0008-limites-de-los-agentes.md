# 0008 — Límites de los agentes de IA y chequeo de decisiones en CI

- **Estado:** Aceptada
- **Fecha:** 2026-12-04
- **Propone:** agente (Claude)
- **Decide:** Danild Gabriel Pérez Martínez

## Contexto

El proyecto se desarrolla con asistentes de IA. En la primera iteración el agente construyó todo de
una vez y tomó decisiones sin consultarlas (el lenguaje, JavaScript en lugar de TypeScript). El
overview del proyecto fija que no se inventa código, que todo lo revisa y aprueba el desarrollador, y
que ninguna decisión se toma sin fundamento técnico o de producto. Hace falta que eso no dependa
solo de la buena conducta del agente.

El responsable eligió tres medidas: un `AGENTS.md` con límites, un chequeo en el CI y proponerlo al
playbook después de probarlo aquí. Este ADR registra cómo se implementan, para su aprobación.

## Opciones consideradas

1. **Solo instrucciones en `AGENTS.md`** — barato, pero nada comprueba que se cumplan.
2. **Instrucciones más un chequeo en el CI** — lo que se puede verificar de forma mecánica falla el
   build: dependencias sin justificar y decisiones aceptadas sin una persona que las apruebe.
3. **Hooks locales del asistente** (bloquear `pnpm add`, etc.) — dependen de cada herramienta y de
   cada máquina; no protegen el repositorio.

## Decisión

Opción 2:

- `AGENTS.md` (con `CLAUDE.md` como enlace) tiene una sección **Límites de los agentes**: qué
  necesita aprobación, cómo citar las fuentes, cómo marcar lo no verificado y que el trabajo va por
  fases con una parada para revisión.
- `pnpm check:decisions` (`scripts/check-decisions.ts`, lógica en `tools/decisions.ts` con pruebas)
  falla si:
  - una dependencia de `package.json` no está en `docs/14-arquitectura.md` §8 con un ADR que exista,
    o la tabla lista una que ya no está;
  - un ADR no dice quién lo propuso (**Propone**);
  - un ADR `Aceptada` no nombra en **Decide** a la persona que lo aprobó, o nombra a un agente;
  - el índice `docs/adr/README.md` no lista todos los ADR.
- Si funciona aquí, se propone al playbook en una rama propia (`playbook/AGENTS.md` §4).

## Consecuencias

- Un agente puede escribir un ADR, pero solo en `Propuesta` con `Decide: pendiente`. Pasarlo a
  `Aceptada` con el nombre de quien aprueba lo hace esa persona, y la revisión del PR lo confirma.
- El chequeo no detecta todo: decisiones sin dependencia nueva (un patrón, un cambio de alcance) o
  un dato inventado siguen dependiendo de la revisión humana. Por eso las reglas de `AGENTS.md` van
  más allá de lo que el CI comprueba.
- Añadir una dependencia cuesta un paso más: su fila en §8 y su ADR.
