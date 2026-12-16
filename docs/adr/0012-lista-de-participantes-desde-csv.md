# 0012 — Lista de participantes desde el CSV de la organización

- **Estado:** Propuesta
- **Fecha:** 2026-12-16
- **Propone:** agente (Claude)
- **Decide:** pendiente

## Contexto

La organización entregó la lista final de 38 participantes en un CSV con el nombre del
emprendimiento o de la persona, la persona responsable, el municipio, la comunidad, el tipo de
organización, el número de asistentes y la figura jurídica. El repositorio es público. La app solo
muestra un nombre y un grupo. En producción ya estaban cargados los 8 participantes de ejemplo, y
el seed anterior nunca ocultaba a nadie.

## Opciones consideradas

1. **Versionar el CSV tal cual** — sencillo, pero publica para siempre datos personales que la app
   no usa.
2. **CSV fuera del repo y un script que extrae solo lo público** — `db/participants.json` lleva solo
   nombre y grupo.
3. Para los que salen de la lista: **borrarlos** (se pierden sus votos o falla la FK) u
   **ocultarlos** (`active = false`).

## Decisión

Elegida por el responsable el 2026-12-16:

- El CSV va en `db/private/`, ignorado por git. `pnpm participants:import` genera
  `db/participants.json` solo con `name` y `type`.
- Nombre visible: la columna «Emprendimiento o persona» tal cual; si está vacía, la persona
  responsable. No se usa la figura jurídica.
- Grupo por «Lista de origen»: «Participantes lácteos» → `cooperativa`, mostrado como «Productores
  lácteos» (la mayoría son MiPYMEs, no cooperativas); «Emprendimientos feria» → `emprendimiento`. Un
  valor desconocido detiene la importación. Sin cambio de esquema.
- Los 38 se cargan activos, aunque los lácteos no tengan la confirmación marcada.
- El seed oculta a quien ya no está en el archivo, sin borrar nada.
- Las pruebas usan `test/fixtures/participants.json` y no la lista real.

## Consecuencias

- El valor `cooperativa` del esquema significa ahora «productor lácteo» (`docs/13`).
- Al cargar la lista real en Neon, los 8 de ejemplo quedan ocultos sin pasos manuales.
- Los nombres de las personas que participan con su propio nombre aparecen en `db/participants.json`
  (público) y en la página de votación, igual que en la feria.
