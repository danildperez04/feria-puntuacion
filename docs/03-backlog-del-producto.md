# Backlog del Producto — Feria de cooperativas: sistema de puntuación

**Versión:** 0.1.2
**Fecha:** 2026-12-04
**Autor:** Danild Pérez

---

## 1. Convenciones

- Cada historia tiene un ID `HU-nn` y el formato "Como `<rol>`, quiero `<acción>`, para
  `<beneficio>`".
- Los criterios de aceptación son verificables y se escriben como "Dado / Cuando / Entonces" cuando
  ayuda.
- Estados: `PENDIENTE`, `EN CURSO`, `IMPLEMENTADO` y `DESPLEGADO`. Ver `README.md` de esta carpeta.

## 2. Épicas

| Épica             | Descripción                                       | Historias                  |
| ----------------- | ------------------------------------------------- | -------------------------- |
| E1 Votación       | El público puntúa lo que probó                    | HU-01, HU-02, HU-03        |
| E2 Panel de admin | La organización consulta y exporta los resultados | HU-04, HU-05, HU-06, HU-07 |
| E3 Operación      | Preparar y controlar la feria                     | HU-08, HU-09, HU-10        |

## 3. Historias por sprint

### Sprint 1: prototipo (7 al 11 de diciembre de 2026)

| HU    | Historia                                                                                                         | Prioridad | RF                  | Sprint | Estado       |
| ----- | ---------------------------------------------------------------------------------------------------------------- | --------- | ------------------- | ------ | ------------ |
| HU-01 | Como visitante, quiero ver la lista de cooperativas y emprendimientos, para elegir el que probé.                 | Must      | RF-01               | 1      | IMPLEMENTADO |
| HU-02 | Como visitante, quiero puntuar del 1 al 5 lo que probé, para dar mi opinión.                                     | Must      | RF-02               | 1      | IMPLEMENTADO |
| HU-03 | Como visitante, quiero ver lo que ya puntué, para no repetir y saber a quién me falta.                           | Must      | RF-03               | 1      | IMPLEMENTADO |
| HU-04 | Como organizador, quiero entrar al panel con una contraseña, para que solo la fundación vea los resultados.      | Must      | RF-04               | 1      | IMPLEMENTADO |
| HU-05 | Como organizador, quiero ver el ranking con la distribución de notas, para saber qué productos gustan más.       | Must      | RF-05, RF-08, RF-09 | 1      | IMPLEMENTADO |
| HU-06 | Como organizador, quiero revisar los votos uno a uno, para detectar comportamientos raros.                       | Must      | RF-06               | 1      | IMPLEMENTADO |
| HU-07 | Como organizador, quiero exportar los votos a CSV, para hacer el informe de la feria.                            | Must      | RF-07               | 1      | IMPLEMENTADO |
| HU-08 | Como operador, quiero cargar la lista real de participantes desde un archivo, para preparar la feria en minutos. | Must      | RF-10               | 1      | IMPLEMENTADO |

### Sprint 2: estabilización y feria (12 al 17 de diciembre de 2026)

| HU    | Historia                                                                                                         | Prioridad | RF    | Sprint | Estado       |
| ----- | ---------------------------------------------------------------------------------------------------------------- | --------- | ----- | ------ | ------------ |
| HU-09 | Como organizador, quiero abrir y cerrar la votación, para que no entren votos fuera del horario.                 | Could     | RF-11 | 2      | PENDIENTE    |
| HU-10 | Como organizador, quiero añadir o quitar participantes desde el panel, para responder a los imprevistos del día. | Could     | RF-12 | 2      | IMPLEMENTADO |

Tareas técnicas del Sprint 2 (no son historias):

- despliegue en Vercel y Neon (`11-guia-despliegue.md`);
- prueba de carga (RNF-06);
- UAT con la organización (`15-checklist-uat-s1.md`);
- carga de la lista real de participantes.

### Criterios de aceptación

**HU-01**

- Dado que abro la página, veo los participantes activos agrupados en "Cooperativas lácteas" y
  "Emprendimientos".
- Si no hay conexión, veo un mensaje y un botón "Reintentar".

**HU-02**

- Cuando elijo un participante y una nota y envío, veo "¡Gracias por puntuar!" con la nota que di.
- Sin participante o sin nota, veo un mensaje que dice qué falta y no se envía nada.
- Una nota fuera de 1 a 5 se rechaza en el servidor (RN-02).

**HU-03**

- Los participantes que ya puntué aparecen como "(ya puntuado)" y no se pueden elegir.
- "Tus puntuaciones" lista mis votos, también si recargo la página.
- Si intento votar dos veces por el mismo participante, el servidor lo rechaza (RN-01) y veo "Ya
  puntuaste a este participante".

**HU-04**

- Desde la página de votación llego al login con el enlace «Acceso para la organización».
- Con la contraseña correcta entro al panel; con una incorrecta veo "Contraseña incorrecta".
- Tras 10 intentos fallidos en 15 min, veo "Demasiados intentos".
- "Cerrar sesión" me devuelve al login, y la sesión caduca sola a las 8 h.

**HU-05**

- Veo las cifras resumen y el ranking ordenado por puntaje bayesiano, con votos, promedio y una
  barra de distribución de notas.
- Los participantes sin votos aparecen al final, sin posición.
- El panel se actualiza solo cada 15 s y muestra la hora de la última actualización.

**HU-06**

- Veo los votos del más reciente al más antiguo: fecha y hora, participante, nota y un identificador
  corto del votante.
- Puedo filtrar por participante y paginar de 25 en 25.

**HU-07**

- "Exportar CSV" descarga `votos-feria-AAAA-MM-DD.csv`, con las columnas fecha, participante, tipo,
  nota y votante.
- Abre bien en Excel, con tildes correctas, y sin ejecutar fórmulas.

**HU-08**

- Regenerar `db/participants.json` desde el CSV (`pnpm participants:import`) y aplicar el workflow
  de migraciones agrega los nuevos participantes, actualiza los existentes y oculta a quien ya no
  está en la lista, sin borrar votos.
- Un archivo con tipos inválidos o nombres duplicados se rechaza con un mensaje claro.

**HU-09**

- Con la votación cerrada, el servidor rechaza los votos nuevos y la página lo explica.

**HU-10**

- Un participante añadido aparece en la votación al recargar la página y entra en el ranking.
- No se aceptan nombres vacíos ni repetidos, aunque el existente esté oculto.
- Al quitar a alguien, el panel pide confirmación; deja de verse en la votación y en el ranking.
- Nada se borra: al volver a mostrarlo, recupera sus votos.

## 4. Definición de terminado por historia

Este proyecto no tiene `04-plan-scrum.md`: se omitió por ser de una persona y dos semanas. Una
historia está terminada cuando:

1. cumple todos sus criterios de aceptación;
2. tiene pruebas automáticas de sus reglas de negocio (`12-plan-pruebas.md`);
3. pasan `pnpm test` y `pnpm build`;
4. la documentación afectada está actualizada (este backlog, el PRD y la trazabilidad en
   `00-estado-del-proyecto.md`);
5. los cambios están en commits atómicos con Conventional Commits.

## Historial

| Versión | Fecha      | Autor        | Cambio                                              |
| ------- | ---------- | ------------ | --------------------------------------------------- |
| 0.1.0   | 2026-12-04 | Danild Pérez | Creación inicial                                    |
| 0.1.1   | 2026-12-17 | Danild Pérez | HU-04: enlace al panel desde la página de votación  |
| 0.1.2   | 2026-12-17 | Danild Pérez | HU-10: añadir o quitar participantes desde el panel |
