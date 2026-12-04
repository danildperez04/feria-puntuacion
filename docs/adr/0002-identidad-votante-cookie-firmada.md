# 0002 — Identidad del votante con token anónimo en cookie firmada

- **Estado:** Aceptada
- **Fecha:** 2026-12-04
- **Propone:** agente (Claude), con alternativas
- **Decide:** Danild Pérez

## Contexto

Hay que evitar que una persona vote varias veces por el mismo participante, sin pedir datos
personales y sin frenar al votante, que tiene una muestra en la mano. En la feria casi todos comparten
la misma IP pública (el wifi del lugar o el NAT de la operadora): limitar por IP bloquearía a votantes
legítimos y no frenaría a quien hace trampa.

## Opciones consideradas

1. **Anónimo por dispositivo (token en cookie):** la fricción es mínima y no hay datos personales,
   pero borrando las cookies o usando el modo incógnito se puede votar otra vez.
2. **Código o QR único por asistente, entregado en la entrada:** da mucho control sin datos
   personales, pero exige imprimir y repartir tarjetas.
3. **OTP por SMS o correo:** da mucho control, pero cuesta dinero, implica tratar datos personales y
   es lento con mala señal.
4. **Híbrido:** invitados con código y público anónimo.
5. **Tablet en el stand:** el expositor podría votar por sí mismo y se forman colas.

## Decisión

Opción 1:

- en la primera visita, el servidor genera un identificador aleatorio de 128 bits y lo entrega en la
  cookie `vid`, firmada con HMAC (`COOKIE_SECRET`), HttpOnly, SameSite=Lax, Secure y con vida de 60
  días;
- votar exige una cookie válida;
- la base de datos impone `UNIQUE (voter_id, participant_id)`.

## Consecuencias

- No se guarda ningún dato personal del votante (RN-04).
- Quien borre las cookies o use el modo incógnito puede volver a votar, así que **los resultados se
  presentan como indicativos**.
- Rotar `COOKIE_SECRET` invalida todas las identidades: cada votante podría votar de nuevo. No hay que
  rotarlo durante la feria salvo por un incidente de seguridad.
- Si la organización liga premios al ranking, se migra a la opción 2. El modelo lo admite porque
  `voter_id` ya es un identificador opaco: solo cambia cómo se emite.
