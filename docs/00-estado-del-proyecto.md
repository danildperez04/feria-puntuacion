# Estado del Proyecto — Feria de cooperativas: sistema de puntuación

**Versión:** 0.1.1
**Fecha:** 2026-12-04
**Autor:** Danild Pérez

---

## 1. Situación actual

- **Versión publicada:** ninguna. Todavía no hay despliegue.
- **Sprint en curso:** Sprint 1, el prototipo (7 al 11 de diciembre). El código del MVP se adelantó
  el 4 de diciembre.
- **Resumen:**
  - Las historias Must están implementadas y probadas en local: 38 pruebas en verde, en TypeScript (ADR-0007).
  - Falta desplegar en Vercel y Neon, cargar la lista real de participantes y hacer el UAT con la
    organización.

## 2. Avance por sprint

| Sprint         | Objetivo                                        | Versión | Estado                                  |
| -------------- | ----------------------------------------------- | ------- | --------------------------------------- |
| 1 (7–11 dic)   | Prototipo funcional: votación y panel de admin  | 0.1.0   | EN CURSO: código listo, falta desplegar |
| 2 (12–17 dic)  | Despliegue, prueba de carga, UAT y datos reales | 1.0.0   | PENDIENTE                               |
| Feria (18 dic) | Uso en producción                               | 1.0.x   | PENDIENTE                               |

## 3. Avance por requerimiento

| RF    | Descripción                                           | Estado                     |
| ----- | ----------------------------------------------------- | -------------------------- |
| RF-01 | Listar participantes activos por tipo                 | IMPLEMENTADO               |
| RF-02 | Registrar una puntuación del 1 al 5                   | IMPLEMENTADO               |
| RF-03 | Mostrar los votos propios y bloquear los ya puntuados | IMPLEMENTADO               |
| RF-04 | Login y logout de admin                               | IMPLEMENTADO               |
| RF-05 | Ranking con puntaje bayesiano y distribución          | IMPLEMENTADO               |
| RF-06 | Lista de votos con filtro y paginación                | IMPLEMENTADO               |
| RF-07 | Exportar CSV                                          | IMPLEMENTADO               |
| RF-08 | Cifras resumen                                        | IMPLEMENTADO               |
| RF-09 | Actualización automática cada 15 s                    | IMPLEMENTADO               |
| RF-10 | Cargar participantes desde un archivo                 | IMPLEMENTADO               |
| RF-11 | Abrir y cerrar la votación                            | PENDIENTE                  |
| RF-12 | Gestionar participantes desde el panel                | IMPLEMENTADO (sin edición) |

### Trazabilidad

| RF           | HU    | Prueba                     | Sprint |
| ------------ | ----- | -------------------------- | ------ |
| RF-01        | HU-01 | PT-05 + UAT                | 1      |
| RF-02        | HU-02 | PT-03, PT-04, PT-06, PT-07 | 1      |
| RF-03        | HU-03 | PT-03 + UAT                | 1      |
| RF-04        | HU-04 | PT-08, PT-09, PT-16        | 1      |
| RF-05        | HU-05 | PT-01, PT-02, PT-10        | 1      |
| RF-06        | HU-06 | PT-11                      | 1      |
| RF-07        | HU-07 | PT-12                      | 1      |
| RF-08, RF-09 | HU-05 | UAT                        | 1      |
| RF-10        | HU-08 | PT-13                      | 1      |
| RF-11        | HU-09 | —                          | 2      |
| RF-12        | HU-10 | PT-17                      | 2      |

## 4. Riesgos abiertos

| Riesgo                                                                                                   | Impacto | Acción                                                                | Responsable                    |
| -------------------------------------------------------------------------------------------------------- | ------- | --------------------------------------------------------------------- | ------------------------------ |
| La función de Vercel falló con «module not found» por los imports `.ts`; arreglo sin verificar en Vercel | Alto    | Deploy de preview con ADR-0011; si falla, imports `.js` + tsx         | Danild Pérez                   |
| Votos repetidos borrando cookies                                                                         | Medio   | Presentar los resultados como indicativos; preguntar si habrá premios | Danild Pérez y la organización |
| Conectividad en el lugar                                                                                 | Alto    | Confirmar con la organización si hay wifi o buena señal               | Organización                   |
| Carga en el pico de la feria sin medir                                                                   | Medio   | Prueba de carga en el Sprint 2 (RNF-06)                               | Danild Pérez                   |

## 5. Decisiones pendientes

| Decisión                                                                    | Decide       | Fecha límite |
| --------------------------------------------------------------------------- | ------------ | ------------ |
| País y zona horaria de la feria (`APP_TIMEZONE`, ley de datos)              | Organización | 11 dic       |
| Lista definitiva de participantes                                           | Organización | 14 dic       |
| ¿Habrá premios según el ranking? (si los hay, códigos de entrada, ADR-0002) | Organización | 11 dic       |
| ¿Una nota o varios criterios?                                               | Organización | 11 dic       |
| ¿Se implementa abrir y cerrar la votación (HU-09)?                          | Danild Pérez | 12 dic       |
| Idioma de los comentarios del código (hoy inglés; el playbook dice español) | Danild Pérez | 11 dic       |
| Aprobar ADR-0009 (flujo de git) y ADR-0010 (migraciones desde Actions)      | Danild Pérez | 11 dic       |
| Aprobar ADR-0011 (imports `.ts` en Vercel) tras el deploy de preview        | Danild Pérez | 11 dic       |

## 6. Próximos pasos

1. Revisar esta documentación.
2. Crear el repositorio público en GitHub con la configuración de `11-guia-despliegue.md` §4.1, el
   proyecto en Neon y el proyecto en Vercel; desplegar.
3. Enviar el checklist de preguntas a la organización.
4. Hacer el UAT del Sprint 1 con la organización (`15-checklist-uat-s1.md`).

## Historial

| Versión | Fecha      | Autor        | Cambio                              |
| ------- | ---------- | ------------ | ----------------------------------- |
| 0.1.0   | 2026-12-04 | Danild Pérez | Creación inicial                    |
| 0.1.1   | 2026-12-17 | Danild Pérez | RF-12 implementado (alta y ocultar) |
