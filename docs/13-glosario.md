# Glosario — Feria de cooperativas: sistema de puntuación

**Versión:** 0.1.0
**Fecha:** 2026-12-04
**Autor:** Danild Pérez

---

## 1. Términos de negocio

| Término             | Definición                                                                     | Nombre en el código                 |
| ------------------- | ------------------------------------------------------------------------------ | ----------------------------------- |
| Feria               | Evento del 18 de diciembre de 2026 donde se exponen y prueban los productos    | —                                   |
| Participante        | Cooperativa o emprendimiento que expone en la feria y recibe puntuaciones      | `participant`, tabla `participants` |
| Productor lácteo    | Participante de la lista «Participantes lácteos» (cooperativa, MiPYME o grupo) | `type = 'cooperativa'`              |
| Emprendimiento      | Participante de la lista «Emprendimientos feria»                               | `type = 'emprendimiento'`           |
| Votante             | Persona del público que puntúa. Es anónima y se identifica por su teléfono     | `voter`, `voter_id`                 |
| Voto / puntuación   | Nota que un votante da a un participante                                       | `vote`, tabla `votes`               |
| Nota                | Valor entero del 1 (Malo) al 5 (Excelente)                                     | `score`                             |
| Admin / organizador | Persona de la fundación que entra al panel                                     | `admin`                             |
| Panel               | Página de administración con el ranking y los votos                            | `admin.html`                        |
| Ranking             | Lista de participantes ordenada por puntaje                                    | `ranking`                           |
| Puntaje             | Promedio bayesiano que ordena el ranking (ADR-0003)                            | `bayes`                             |
| Promedio            | Media simple de las notas de un participante                                   | `avg`                               |
| Distribución        | Cuántos votos de cada nota (1 a 5) recibió un participante                     | `dist`                              |
| Participante activo | Participante visible y votable; inactivo es retirado sin borrar sus votos      | `active`                            |

## 2. Términos técnicos

| Término               | Definición                                                                                                   |
| --------------------- | ------------------------------------------------------------------------------------------------------------ |
| Promedio bayesiano    | Promedio que se acerca al promedio global cuando hay pocos votos: `(v/(v+m))·R + (m/(v+m))·C`                |
| Cookie firmada        | Cookie cuyo valor lleva una firma HMAC: el servidor detecta si alguien la alteró                             |
| Migración             | Archivo SQL que cambia el esquema; se aplica una sola vez y en orden                                         |
| Seed                  | Carga inicial de datos, aquí los participantes desde `db/participants.json`                                  |
| PGlite                | Postgres compilado a WebAssembly que corre dentro de Node; se usa en local y en pruebas                      |
| Función serverless    | Código que el proveedor (Vercel) ejecuta por petición, sin servidor propio                                   |
| Escalado a cero       | Neon apaga el cómputo tras 5 min sin uso y lo reanuda solo con la siguiente consulta                         |
| Mismo origen          | Petición cuyo `Origin` tiene el mismo host que la página; base de la protección CSRF                         |
| Inyección de fórmulas | Ataque en el que un texto que empieza por `=` se ejecuta como fórmula al abrir un CSV en una hoja de cálculo |

## 3. Abreviaturas

| Abreviatura | Significado                                                         |
| ----------- | ------------------------------------------------------------------- |
| ADR         | Architecture Decision Record (registro de decisión de arquitectura) |
| API         | Interfaz de programación de la aplicación                           |
| COSE        | Corredor Seco                                                       |
| CSP         | Content Security Policy                                             |
| CSRF        | Cross-Site Request Forgery (falsificación de petición entre sitios) |
| CSV         | Valores separados por comas                                         |
| HMAC        | Código de autenticación de mensajes basado en hash                  |
| HU          | Historia de usuario                                                 |
| MoSCoW      | Must, Should, Could, Won't                                          |
| PRD         | Product Requirements Document                                       |
| PT          | Caso de prueba                                                      |
| RF / RNF    | Requerimiento funcional / no funcional                              |
| RN          | Regla de negocio                                                    |
| UAT         | User Acceptance Testing (pruebas de aceptación)                     |

## Historial

| Versión | Fecha      | Autor        | Cambio           |
| ------- | ---------- | ------------ | ---------------- |
| 0.1.0   | 2026-12-04 | Danild Pérez | Creación inicial |
