# Documentación — Feria de cooperativas: sistema de puntuación

## Convenciones de esta documentación

| Elemento          | Convención                                                                                                              |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Nombre de archivo | `NN-kebab-case.md` con prefijo numérico de dos dígitos                                                                  |
| Idioma            | Español                                                                                                                 |
| Encabezado        | Título, **Versión**, **Fecha**, **Autor**                                                                               |
| Secciones         | Numeradas (`## 1.`, `## 2.`, …)                                                                                         |
| Cierre            | Tabla de historial de versiones del documento                                                                           |
| Diagramas         | ASCII en bloque de código (legible sin herramientas) + fuente Mermaid                                                   |
| Requerimientos    | `RN-nn` regla de negocio, `RF-nn` funcional, `RNF-nn` no funcional, `HU-nn` historia de usuario, `PT-nn` caso de prueba |
| Emojis            | No se usan en `docs/`                                                                                                   |

### Estados de implementación

| Marcador       | Significado                        |
| -------------- | ---------------------------------- |
| `PENDIENTE`    | No desarrollado                    |
| `EN CURSO`     | Desarrollado en el sprint actual   |
| `IMPLEMENTADO` | En código y verificado por pruebas |
| `DESPLEGADO`   | En producción                      |

---

## Índice

Basado en la plantilla de `~/Dev/playbook`. Los números `06` y `07` están reservados. Los documentos
omitidos no se reutilizan.

| #   | Documento                                                    | Contenido                                                  |
| --- | ------------------------------------------------------------ | ---------------------------------------------------------- |
| 00  | [Estado del Proyecto](00-estado-del-proyecto.md)             | Dónde estamos hoy, avance, trazabilidad y riesgos abiertos |
| 01  | [Definición de la Solución](01-definicion-de-la-solucion.md) | Problema, objetivos, alcance, stakeholders, restricciones  |
| 02  | [PRD — MVP con MoSCoW](02-prd-mvp-moscow.md)                 | Reglas de negocio, RF, RNF y su prioridad                  |
| 03  | [Backlog del Producto](03-backlog-del-producto.md)           | Épicas, historias y criterios de aceptación                |
| 10  | [Esquema de Base de Datos](10-esquema-base-de-datos.md)      | Entidades, tablas, enums, migraciones                      |
| 11  | [Guía de Despliegue](11-guia-despliegue.md)                  | Vercel, Neon, secretos, despliegue y respaldos             |
| 12  | [Plan de Pruebas](12-plan-pruebas.md)                        | Estrategia, casos críticos, severidad                      |
| 13  | [Glosario](13-glosario.md)                                   | Términos de negocio y técnicos                             |
| 14  | [Arquitectura](14-arquitectura.md)                           | Backend, frontend, seguridad, estructura del repositorio   |
| 15  | [Checklist UAT — Sprint 1](15-checklist-uat-s1.md)           | Pruebas de aceptación con la organización                  |
| ADR | [Decisiones de arquitectura](adr/README.md)                  | Una decisión por archivo y la plantilla                    |

### Documentos omitidos

Es un proyecto de una persona y dos semanas, así que estos documentos se omiten. Si el proyecto crece,
se recuperan con su número original.

| #   | Documento                   | Dónde queda cubierto                                             |
| --- | --------------------------- | ---------------------------------------------------------------- |
| 04  | Plan Scrum                  | Sprints en `03` §3 y `00` §2; definición de terminado en `03` §4 |
| 05  | Versionado, commits y ramas | Conventional Commits, como en el resto de `~/Dev`                |
| 08  | Plan de desarrollo          | Plan en `~/Dev/plans/feria-puntuacion/`                          |
| 09  | Matriz de trazabilidad      | `00` §3                                                          |
| 16  | Sistema de diseño           | Comentario de cabecera de `src/styles.css`                       |
| 17  | Revisión de código          | Revisión personal de cada PR                                     |

## Fuentes

- Overview original: `~/Dev/plans/feria-puntuacion/2026-12-04-overview.md`
- Discovery y preguntas a la organización: `~/Dev/plans/feria-puntuacion/2026-12-04-discovery-fase-1.md`
