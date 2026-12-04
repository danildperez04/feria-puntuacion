# 0005 — Protección CSRF con mismo origen y JSON obligatorio

- **Estado:** Aceptada
- **Fecha:** 2026-12-04
- **Propone:** agente (Claude)
- **Decide:** Danild Pérez
- **Aprobación:** propuesta por el agente y aprobada por Danild Pérez el 2026-12-04, en la revisión de la fase de TypeScript.

## Contexto

Las sesiones (de votante y de admin) viajan en cookies. Sin protección, otro sitio podría hacer que
el navegador de un visitante vote o inicie sesión sin que lo sepa.

## Opciones consideradas

1. **Token CSRF sincronizado:** es robusto, pero añade estado y una petición previa.
2. **Solo SameSite en las cookies:** es simple, pero depende del navegador y Lax no cubre todos los
   casos.
3. **Origen igual al host + `Content-Type: application/json` + SameSite:** son varias capas, sin
   estado.

## Decisión

Opción 3:

- toda petición que no sea GET o HEAD debe traer una cabecera `Origin` con el mismo host que la
  petición, o recibe 403;
- también debe traer `Content-Type: application/json`, o recibe 415;
- las cookies van con SameSite: Lax para el votante y Strict para el admin.

## Consecuencias

- Un formulario HTML de otro sitio no puede enviar JSON, y un `fetch` de otro sitio trae su propio
  `Origin`: ambos se rechazan (PT-07).
- Los clientes que no son navegadores tienen que enviar `Origin`. No afecta, porque la API no es
  pública.
- En desarrollo, el proxy de Vite tiene que conservar el `Host` (`changeOrigin: false` en
  `vite.config.js`).
