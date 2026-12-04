# 0004 — Autenticación del admin con contraseña única y cookie firmada

- **Estado:** Aceptada
- **Fecha:** 2026-12-04
- **Propone:** agente (Claude), con alternativas
- **Decide:** Danild Pérez

## Contexto

El panel lo usan una o dos personas de la fundación durante unas dos semanas. Hace falta impedir el
acceso a terceros sin construir un sistema de usuarios.

## Opciones consideradas

1. **Usuarios y contraseñas en la base de datos:** dan trazabilidad por persona, pero exigen
   registro, recuperación de contraseña y más superficie de ataque.
2. **Enlace secreto (`/admin?key=…`):** es lo más simple, pero el enlace se filtra por el historial,
   las capturas o el reenvío.
3. **Contraseña única en una variable de entorno y sesión en cookie firmada:** es simple y no guarda
   credenciales en la base de datos.

## Decisión

Opción 3:

- `ADMIN_PASSWORD` tiene 16 caracteres como mínimo y se compara en tiempo constante;
- la sesión es la cookie `adm`, firmada con HMAC, que contiene su propia expiración: 8 h, HttpOnly,
  SameSite=Strict y Secure;
- tras 10 intentos fallidos desde una IP en 15 minutos, el login responde 429. Los intentos se guardan
  en `login_attempts` y se purgan al día.

## Consecuencias

- No hay revocación individual de sesiones: rotar `COOKIE_SECRET` cierra todas, pero también
  reinicia a los votantes (ADR-0002).
- Todos los admins comparten la contraseña, así que no hay trazabilidad por persona.
- En la feria, la IP compartida también afecta al bloqueo del login: si alguien hace fuerza bruta
  desde la misma red, el admin legítimo queda bloqueado 15 minutos. Es un riesgo aceptado frente al
  de permitir la fuerza bruta.
