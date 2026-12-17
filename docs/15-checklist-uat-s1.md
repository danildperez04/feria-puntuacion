# Checklist UAT — Sprint 1 — Feria de cooperativas: sistema de puntuación

**Versión:** 0.1.1
**Fecha:** 2026-12-04
**Autor:** Danild Pérez

---

## 1. Datos de la ejecución

| Dato            | Valor                                                                  |
| --------------- | ---------------------------------------------------------------------- |
| Fecha           | Por definir (antes del 11 dic)                                         |
| Versión probada | 0.1.0                                                                  |
| Entorno         | URL de Vercel (producción, con votos de prueba que se borran después)  |
| Dispositivos    | Al menos 2 teléfonos Android y 1 iPhone, más un portátil para el panel |
| Participantes   | Danild Pérez y una o dos personas de la fundación                      |

## 2. Criterio de aprobación

- El 100 % de los casos de las historias Must pasan.
- Ningún defecto de severidad crítica o alta queda abierto (`12-plan-pruebas.md` §6).
- Los defectos medios y bajos se registran y se planifican para el Sprint 2.

## 3. Casos de prueba

| #   | HU    | Pasos                                                                               | Resultado esperado                                                                      | Resultado |
| --- | ----- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | --------- |
| 1   | HU-01 | Abrir la URL en el teléfono                                                         | Se ven los participantes agrupados en cooperativas y emprendimientos                    |           |
| 2   | HU-02 | Con la página abierta, activar el modo avión, enviar un voto y luego desactivarlo   | Aparece "No se pudo enviar" y, al volver la señal, el voto se envía                     |           |
| 3   | HU-02 | Elegir un participante y la nota 4, y enviar                                        | "¡Gracias por puntuar!" con la nota 4                                                   |           |
| 4   | HU-02 | Enviar sin elegir la nota                                                           | Mensaje "Elige una puntuación del 1 al 5"                                               |           |
| 5   | HU-03 | Volver al formulario y abrir la lista                                               | El participante votado aparece como "(ya puntuado)" y no se puede elegir                |           |
| 6   | HU-03 | Recargar la página                                                                  | "Tus puntuaciones" sigue mostrando el voto                                              |           |
| 7   | HU-03 | Puntuar el mismo participante desde otro teléfono                                   | Se acepta: cada teléfono es un votante distinto                                         |           |
| 8   | HU-02 | Votar en menos de 30 s desde que se abre la página, con cronómetro                  | Se logra en menos de 30 s                                                               |           |
| 9   | HU-04 | Entrar a `/admin` con una contraseña incorrecta y luego con la correcta             | "Contraseña incorrecta" y después se ve el panel                                        |           |
| 10  | HU-05 | Con el panel abierto, votar desde un teléfono                                       | En 15 s o menos sube el contador y cambia el ranking                                    |           |
| 11  | HU-05 | Revisar que un participante sin votos aparece                                       | Está al final, con "–" como posición                                                    |           |
| 12  | HU-06 | Filtrar los votos por un participante                                               | Solo se ven sus votos, con la fecha y la hora correctas                                 |           |
| 13  | HU-07 | Pulsar "Exportar CSV" y abrirlo en Excel                                            | Tildes correctas, una fila por voto, columnas fecha, participante, tipo, nota y votante |           |
| 14  | HU-04 | Pulsar "Cerrar sesión" y recargar `/admin`                                          | Pide la contraseña de nuevo                                                             |           |
| 15  | HU-08 | Revisar que aparezcan todos los participantes reales con su nombre correcto         | Lista completa, sin datos de ejemplo                                                    |           |
| 16  | HU-10 | En el panel, añadir un participante de prueba, votarlo desde un teléfono y quitarlo | Aparece al recargar; al quitarlo desaparece de la votación y del ranking                |           |

## 4. Registro de defectos

Cada defecto se registra como issue `tipo:bug` en GitHub cuando exista el repositorio remoto.

| #   | Descripción | Severidad | Issue |
| --- | ----------- | --------- | ----- |
|     |             |           |       |

## 5. Resultado

- **Resultado:** pendiente.
- **Observaciones:**
- **Valida:** nombre y cargo de la persona de la fundación, y fecha.

Al terminar hay que borrar los votos de prueba (`11-guia-despliegue.md` §5, paso 8).

## Historial

| Versión | Fecha      | Autor        | Cambio                                                |
| ------- | ---------- | ------------ | ----------------------------------------------------- |
| 0.1.0   | 2026-12-04 | Danild Pérez | Creación inicial                                      |
| 0.1.1   | 2026-12-17 | Danild Pérez | Caso 16; el caso 2 se prueba con la página ya abierta |
