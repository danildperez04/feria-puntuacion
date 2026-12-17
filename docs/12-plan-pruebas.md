# Plan de Pruebas — Feria de cooperativas: sistema de puntuación

**Versión:** 0.1.1
**Fecha:** 2026-12-04
**Autor:** Danild Pérez

---

## 1. Objetivos

- Garantizar las reglas de negocio (RN-01 a RN-07), sobre todo el voto único y el acceso del admin.
- Verificar los controles de seguridad: CSRF, cookies firmadas, bloqueo del login, cabeceras y
  escape del CSV.
- Confirmar con la organización que la app sirve para la feria (UAT).

## 2. Pirámide de pruebas

| Nivel        | Qué cubre                                                                         | Herramienta                                                             |
| ------------ | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Unitarias    | Funciones puras: ranking, CSV y validación de participantes                       | Vitest (`server/*.spec.ts`, `tools/*.spec.ts`)                          |
| Integración  | La API completa contra Postgres real (PGlite en memoria), con cookies y cabeceras | Vitest + `app.request()` de Hono (`test/api.e2e.spec.ts`)               |
| E2E          | Flujo en navegador                                                                | No automatizado en esta versión; cubierto por la prueba manual y el UAT |
| Manual / UAT | Votación desde teléfonos reales, panel y CSV en Excel                             | `15-checklist-uat-s1.md`                                                |
| Carga        | Pico de votos de la feria (RNF-06)                                                | Pendiente, Sprint 2                                                     |

## 3. Estrategia por módulo

| Módulo                        | Unitarias           | Integración                 | E2E          |
| ----------------------------- | ------------------- | --------------------------- | ------------ |
| `server/ranking.ts`           | Sí                  | Vía `/api/admin/ranking`    | —            |
| `server/csv.ts`               | Sí                  | Vía `/api/admin/export.csv` | —            |
| `server/seed.ts`              | Validación del JSON | Carga en cada prueba        | —            |
| `server/app.ts` (votación)    | —                   | Sí                          | Manual       |
| `server/app.ts` (admin)       | —                   | Sí                          | Manual       |
| `src/vote.ts`, `src/admin.ts` | —                   | —                           | Manual y UAT |

## 4. Casos críticos

| ID    | Caso                                                                                                                          | Cubre           | Nivel                  |
| ----- | ----------------------------------------------------------------------------------------------------------------------------- | --------------- | ---------------------- |
| PT-01 | Un solo voto de 5 no supera a 80 votos con promedio 4,8                                                                       | RN-06           | Unitaria               |
| PT-02 | Sin votos: al final, sin posición; feria vacía sin errores                                                                    | RN-06           | Unitaria               |
| PT-03 | Segundo voto del mismo votante al mismo participante → 409; otro votante sí puede                                             | RN-01           | Integración            |
| PT-04 | Notas 0, 6, 4,5, `"5"` y sin participante → 400                                                                               | RN-02           | Integración            |
| PT-05 | Participante inexistente o inactivo → 404                                                                                     | RN-03           | Integración            |
| PT-06 | Votar sin cookie `vid` o con una firma falsa → 401                                                                            | RN-01, ADR-0002 | Integración            |
| PT-07 | Origen ajeno o vacío → 403; `Content-Type` no JSON → 415                                                                      | RNF-02          | Integración            |
| PT-08 | Rutas de admin sin sesión → 401; la cookie del votante no sirve como sesión de admin                                          | RN-05           | Integración            |
| PT-09 | 10 fallos de login desde una IP → 429; otra IP no queda afectada                                                              | RNF-04          | Integración            |
| PT-10 | El ranking por API refleja votos, promedio, distribución y posiciones                                                         | RF-05           | Integración            |
| PT-11 | Lista de votos con filtro y paginación; parámetros inválidos → 400                                                            | RF-06           | Integración            |
| PT-12 | El CSV lleva BOM, CRLF, escapa comillas y comas y neutraliza `= + - @`                                                        | RF-07           | Unitaria e integración |
| PT-13 | `participants.json` inválido se rechaza; el CSV solo aporta nombre y grupo; quien sale de la lista se oculta sin perder votos | RF-10           | Unitaria e integración |
| PT-14 | La API no arranca con `ADMIN_PASSWORD` o `COOKIE_SECRET` débiles                                                              | RNF-01          | Integración            |
| PT-15 | Las respuestas llevan `Cache-Control: no-store`, `nosniff` y CSP                                                              | RNF-01          | Integración            |
| PT-16 | Login correcto → sesión; cerrar sesión la invalida                                                                            | RF-04           | Integración            |
| PT-17 | Añadir, ocultar y volver a mostrar participantes: exige sesión, valida, rechaza repetidos y conserva los votos                | RF-12           | Integración            |

## 5. Datos de prueba

- Cada prueba de integración crea un **PGlite en memoria nuevo**, aplica las migraciones y carga
  `test/fixtures/participants.json` (8 participantes de ejemplo), no la lista real. Una prueba aparte
  comprueba que `db/participants.json` carga sin errores. No hay estado compartido entre pruebas.
- En local, `pnpm dev` usa `.data/pglite`. Para empezar de cero: `rm -rf .data`.
- Las pruebas nunca tocan Neon.

## 6. Severidad de defectos

| Severidad | Criterio                                                                                  | Bloquea                     |
| --------- | ----------------------------------------------------------------------------------------- | --------------------------- |
| Crítica   | Pérdida o corrupción de votos, votos duplicados aceptados, acceso al panel sin contraseña | Sí, la entrega y la feria   |
| Alta      | No se puede votar o no se ve el ranking en algún navegador soportado                      | Sí                          |
| Media     | Error visual o mensaje confuso con alternativa                                            | No; se corrige en el sprint |
| Baja      | Detalle estético o de texto                                                               | No                          |

## 7. Cobertura

Todavía no hay umbral configurado. Los 16 casos críticos de §4 son obligatorios y corren en el CI
(`.github/workflows/ci.yml`) con `pnpm test`. Pendiente en el Sprint 2: activar
`vitest --coverage` con un umbral del 80 % sobre `server/`.

## Historial

| Versión | Fecha      | Autor        | Cambio           |
| ------- | ---------- | ------------ | ---------------- |
| 0.1.0   | 2026-12-04 | Danild Pérez | Creación inicial |
| 0.1.1   | 2026-12-17 | Danild Pérez | PT-17            |
