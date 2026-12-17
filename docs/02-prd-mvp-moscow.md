# PRD — MVP con MoSCoW — Feria de cooperativas: sistema de puntuación

**Versión:** 0.1.1
**Fecha:** 2026-12-04
**Autor:** Danild Pérez

---

## 1. Cómo leer este documento

| Prefijo  | Qué identifica                                         |
| -------- | ------------------------------------------------------ |
| `RN-nn`  | Regla de negocio, una invariante que siempre se cumple |
| `RF-nn`  | Requerimiento funcional                                |
| `RNF-nn` | Requerimiento no funcional                             |
| `HU-nn`  | Historia de usuario, en `03-backlog-del-producto.md`   |
| `PT-nn`  | Caso de prueba, en `12-plan-pruebas.md`                |

Prioridades MoSCoW: **Must** (el MVP no existe sin esto), **Should** (importante, pero hay
alternativa), **Could** (deseable si sobra tiempo) y **Won't** (no en esta versión).

## 2. Reglas de negocio

| ID    | Regla                                                                                               | Verificación                                                   |
| ----- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| RN-01 | Un votante puede puntuar a cada participante **una sola vez**.                                      | `UNIQUE (voter_id, participant_id)` en la base de datos; PT-03 |
| RN-02 | La nota es un número entero del 1 al 5.                                                             | `CHECK` en la base de datos y validación en la API; PT-04      |
| RN-03 | Solo se puede votar por participantes activos.                                                      | La inserción filtra `active`; PT-05                            |
| RN-04 | El votante es anónimo: no se guarda ningún dato personal suyo.                                      | Esquema (`10-esquema-base-de-datos.md`); revisión de código    |
| RN-05 | Solo el admin ve los votos individuales, el ranking y la exportación.                               | Las rutas `/api/admin/*` exigen sesión; PT-08                  |
| RN-06 | El ranking se ordena por promedio bayesiano con m = 5. Un participante sin votos no tiene posición. | PT-01, PT-02                                                   |
| RN-07 | Desde la app, un voto no se puede editar ni borrar.                                                 | No existen esas rutas en la API                                |

## 3. Requerimientos funcionales

| ID    | Requerimiento                                                                             | Prioridad | HU    |
| ----- | ----------------------------------------------------------------------------------------- | --------- | ----- |
| RF-01 | Listar los participantes activos, agrupados en cooperativas y emprendimientos.            | Must      | HU-01 |
| RF-02 | Registrar una puntuación del 1 al 5 para un participante.                                 | Must      | HU-02 |
| RF-03 | Mostrar al votante sus puntuaciones y bloquear los participantes ya puntuados.            | Must      | HU-03 |
| RF-04 | Iniciar y cerrar sesión de admin con contraseña.                                          | Must      | HU-04 |
| RF-05 | Mostrar el ranking: posición, votos, promedio, puntaje bayesiano y distribución de notas. | Must      | HU-05 |
| RF-06 | Listar los votos con filtro por participante y paginación.                                | Must      | HU-06 |
| RF-07 | Exportar todos los votos a CSV.                                                           | Must      | HU-07 |
| RF-08 | Mostrar cifras resumen: votos, votantes, participantes con votos y promedio global.       | Should    | HU-05 |
| RF-09 | Actualizar el panel automáticamente cada 15 s.                                            | Should    | HU-05 |
| RF-10 | Cargar y actualizar los participantes desde un archivo.                                   | Must      | HU-08 |
| RF-11 | Abrir y cerrar la votación desde el panel.                                                | Could     | HU-09 |
| RF-12 | Añadir, ocultar y volver a mostrar participantes desde el panel.                          | Could     | HU-10 |
| RF-13 | Mostrar un ranking público en vivo.                                                       | Won't     | —     |
| RF-14 | Puntuar varios criterios por producto (sabor, presentación…).                             | Won't     | —     |

## 4. Requerimientos no funcionales

| ID     | Requerimiento                                                                                           | Métrica                                                                          |
| ------ | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| RNF-01 | Seguridad por defecto: secretos solo en variables de entorno y API que no arranca con secretos débiles. | Pruebas de `createApp`; revisión de código                                       |
| RNF-02 | Protección CSRF en toda petición que cambia datos.                                                      | Origen ajeno: 403; contenido no JSON: 415 (PT-07)                                |
| RNF-03 | Privacidad: sin datos personales del votante.                                                           | Esquema sin columnas personales                                                  |
| RNF-04 | Sesión de admin limitada y protegida contra fuerza bruta.                                               | 8 h de vida; bloqueo tras 10 fallos en 15 min por IP (PT-09)                     |
| RNF-05 | Rápido en red móvil.                                                                                    | Página de votación < 15 KB comprimida; tiempo de voto p95 < 1 s (por medir)      |
| RNF-06 | Aguanta el pico de la feria.                                                                            | 1 000 votos en 10 min sin errores (por medir, Sprint 2)                          |
| RNF-07 | Usable en móvil.                                                                                        | Funciona a 360 px de ancho; botones de 44 px como mínimo; voto en < 30 s         |
| RNF-08 | Accesible.                                                                                              | Etiquetas en todos los controles, foco visible, respeta `prefers-reduced-motion` |
| RNF-09 | Disponible durante la feria.                                                                            | Servicios sin pausa por inactividad (ADR-0001)                                   |
| RNF-10 | Compatible.                                                                                             | Últimas 2 versiones de Chrome, Safari iOS y Samsung Internet                     |

## 5. Clasificación MoSCoW

| Prioridad | Requerimientos                                         |
| --------- | ------------------------------------------------------ |
| Must      | RF-01, RF-02, RF-03, RF-04, RF-05, RF-06, RF-07, RF-10 |
| Should    | RF-08, RF-09                                           |
| Could     | RF-11, RF-12                                           |
| Won't     | RF-13, RF-14                                           |

El MVP es todo lo Must.

## 6. Fuera del alcance

- Registro de votantes y códigos de entrada por asistente (ver ADR-0002).
- Comentarios libres y datos demográficos del votante.
- Varios criterios de puntuación, hasta que la organización los defina.
- App nativa, funcionamiento sin conexión y gestión de varias ferias a la vez.

## 7. Criterios de aceptación del MVP

1. Todos los RF Must están `IMPLEMENTADO` y cubiertos por los casos PT de `12-plan-pruebas.md`.
2. `pnpm test` y `pnpm build` pasan en el CI.
3. El sistema está desplegado en Vercel con Neon y la lista real de participantes.
4. El checklist UAT (`15-checklist-uat-s1.md`) está aprobado por la organización.

## Historial

| Versión | Fecha      | Autor        | Cambio                                            |
| ------- | ---------- | ------------ | ------------------------------------------------- |
| 0.1.0   | 2026-12-04 | Danild Pérez | Creación inicial                                  |
| 0.1.1   | 2026-12-17 | Danild Pérez | RF-12 pasa a HU-10: añadir y ocultar, sin edición |
