# Definición de la Solución — Feria de cooperativas: sistema de puntuación

**Versión:** 0.1.0
**Fecha:** 2026-12-04
**Autor:** Danild Pérez

---

## 1. Resumen ejecutivo

Una app web para la feria de cooperativas lácteas y emprendimientos que organiza la Fundación Ayuda
en Acción en el Corredor Seco (COSE).

- **Para el público:** quien prueba un producto lo puntúa del 1 al 5 desde su móvil, sin instalar
  nada ni registrarse.
- **Para la fundación:** un panel con el ranking, las votaciones y su exportación, para conocer cómo
  valoró el público a cada participante.

Fuente original: `~/Dev/plans/feria-puntuacion/2026-12-04-overview.md`.

## 2. Problema

Hoy la fundación no tiene forma de recoger de forma ordenada la opinión del público sobre los
productos de la feria. Sin datos, no puede:

- dar retroalimentación a cada cooperativa sobre la aceptación de sus productos;
- documentar el resultado del evento;
- decidir apoyos futuros con base en la valoración del público.

Las encuestas en papel son lentas de tabular y fáciles de perder.

## 3. Objetivos

**Objetivo general.** Recoger y consolidar las puntuaciones del público durante la feria del 18 de
diciembre de 2026.

**Objetivos específicos:**

| #   | Objetivo                                                   | Indicador                                                                     |
| --- | ---------------------------------------------------------- | ----------------------------------------------------------------------------- |
| O1  | Que votar sea rápido                                       | Un voto en menos de 30 s desde que se abre la página                          |
| O2  | Evitar votos repetidos del mismo teléfono                  | 0 votos duplicados por votante y participante (lo garantiza la base de datos) |
| O3  | Resultados disponibles en tiempo real para la organización | El panel refleja un voto nuevo en 15 s como máximo                            |
| O4  | Entregar los datos al cierre                               | CSV con todos los votos, legible en Excel                                     |

## 4. Alcance

**Entra en esta versión:**

- votación por participante con nota del 1 al 5;
- un voto por teléfono y participante;
- panel de admin con ranking, distribución de notas, lista de votos y exportación a CSV;
- carga de participantes desde un archivo.

**Queda fuera** (ver `02-prd-mvp-moscow.md` §6):

- gestionar participantes desde el panel;
- abrir y cerrar la votación desde el panel;
- puntuar varios criterios;
- códigos de entrada por asistente;
- ranking público en vivo;
- comentarios y datos demográficos.

## 5. Stakeholders

| Actor                            | Rol                                                 | Interés                                            |
| -------------------------------- | --------------------------------------------------- | -------------------------------------------------- |
| Fundación Ayuda en Acción (COSE) | Organiza la feria, decide el alcance y usa el panel | Datos fiables sobre la valoración de los productos |
| Visitantes e invitados           | Votan                                               | Votar rápido y sin registrarse                     |
| Cooperativas y emprendimientos   | Exponen sus productos                               | Retroalimentación sobre sus productos              |
| Danild Pérez                     | Desarrollo, despliegue y operación                  | Entregar a tiempo, de forma segura y mantenible    |

## 6. Supuestos

Pendientes de confirmar con la organización. El checklist completo está en
`~/Dev/plans/feria-puntuacion/2026-12-04-discovery-fase-1.md`.

| #   | Supuesto                                                                  | Si resulta falso                                                   |
| --- | ------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| S1  | El votante usa su propio móvil y llega a la página con un QR o un enlace. | Añadir un modo kiosco en tablet.                                   |
| S2  | Hay datos móviles o wifi suficientes en el lugar.                         | Evaluar una cola de votos sin conexión.                            |
| S3  | Entre 300 y 1 000 asistentes y menos de 50 participantes.                 | Repetir la prueba de carga con la cifra real.                      |
| S4  | Una sola nota por producto es suficiente.                                 | Añadir criterios configurables.                                    |
| S5  | Los resultados los ve solo la fundación.                                  | Añadir una vista pública o una vista por participante.             |
| S6  | No se piden datos personales al votante.                                  | Consentimiento, política de privacidad y la ley de datos del país. |
| S7  | No hay premios ligados al ranking.                                        | Pasar a códigos de entrada (ADR-0002).                             |

## 7. Restricciones

- **Plazo:** prototipo el 11 de diciembre y uso real el 18 de diciembre de 2026.
- **Presupuesto:** sin costo de infraestructura; planes gratuitos de Vercel y Neon.
- **Equipo:** una persona.
- **Seguridad:** el sistema es seguro por defecto. Ninguna decisión puede poner en riesgo la
  integridad de los datos.
- **Normativa:** queda pendiente confirmar el país de la feria y su ley de protección de datos. Por
  ahora no se guardan datos personales del votante.

## 8. Criterios de éxito

- La votación funciona durante todo el horario de la feria sin caídas.
- Al cierre, la fundación recibe el CSV y el ranking.
- El checklist UAT (`15-checklist-uat-s1.md`) se aprueba antes del 18 de diciembre.

## 9. Riesgos principales

| Riesgo                                               | Probabilidad | Impacto                    | Mitigación                                                                            |
| ---------------------------------------------------- | ------------ | -------------------------- | ------------------------------------------------------------------------------------- |
| Votos repetidos borrando cookies o en modo incógnito | Media        | Medio, alto si hay premios | Resultados presentados como indicativos; códigos de entrada si hay premios (ADR-0002) |
| Mala conectividad en el lugar                        | Media        | Alto                       | Confirmar la red con la organización; páginas ligeras (~10 KB)                        |
| La lista de participantes llega tarde                | Media        | Medio                      | Carga desde un JSON en minutos (`db/participants.json`)                               |
| Pico de tráfico                                      | Baja         | Medio                      | Prueba de carga en el Sprint 2                                                        |
| Fallo de Vercel o de Neon el día del evento          | Baja         | Alto                       | Exportar CSV periódicamente; respaldo de la base antes de la feria                    |

## Historial

| Versión | Fecha      | Autor        | Cambio           |
| ------- | ---------- | ------------ | ---------------- |
| 0.1.0   | 2026-12-04 | Danild Pérez | Creación inicial |
