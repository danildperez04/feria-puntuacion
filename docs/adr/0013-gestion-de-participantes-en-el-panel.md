# 0013 — Añadir y ocultar participantes desde el panel

- **Estado:** Propuesta
- **Fecha:** 2026-12-17
- **Propone:** agente (Claude)
- **Decide:** pendiente

## Contexto

El día de la feria puede llegar un participante imprevisto o faltar uno de la lista. Hasta ahora la
lista solo cambiaba con `db/participants.json` y el workflow de migraciones, o con SQL en Neon.

## Opciones consideradas

1. **«Otro» con texto libre para el público** — cada persona escribe el nombre a su manera, permite
   insultos o datos personales y obliga a migrar la base.
2. **Un «Otro» fijo en la lista** — mezcla las notas de todos los imprevistos.
3. **Añadir y quitar desde el panel**, con la sesión de admin — nombres únicos, sin cambio de esquema.
4. Para quitar: **borrar** (se pierden los votos o falla la FK) u **ocultar** (`active = false`).

## Decisión

El responsable pidió el 2026-12-17 poder añadir o quitar participantes durante la feria. Se propone
la opción 3, y ocultar en lugar de borrar:

- Rutas bajo `/api/admin/participants`, con la misma sesión y protección CSRF que el resto del panel.
- El nombre se valida en el servidor (1 a 120 caracteres, sin caracteres de control) y no se puede
  repetir, ni cambiando las mayúsculas ni si el existente está oculto.
- Un participante oculto no se puede votar y no cuenta en el ranking ni en las cifras. Sus votos
  siguen en la lista de votos y en el CSV, y vuelven al ranking si se muestra de nuevo.
- Sin edición de nombres ni borrado.

## Consecuencias

- El seed sigue mandando: ejecutar el workflow de migraciones **oculta** a los añadidos desde el
  panel y **vuelve a mostrar** a los quitados que estén en `db/participants.json`. No se ejecuta
  durante la feria (`docs/11` §5).
- Quien ya tiene abierta la votación ve los cambios al recargar.
- No queda registro de quién hizo cada cambio: hay una sola contraseña de admin (ADR-0004).
