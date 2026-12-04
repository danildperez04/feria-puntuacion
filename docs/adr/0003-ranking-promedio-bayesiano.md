# 0003 — Ranking con promedio bayesiano

- **Estado:** Aceptada
- **Fecha:** 2026-12-04
- **Propone:** agente (Claude)
- **Decide:** Danild Pérez
- **Aprobación:** propuesta por el agente y aprobada por Danild Pérez el 2026-12-04, en la revisión de la fase de TypeScript.

## Contexto

Con el promedio simple, un participante con un solo voto de 5 queda por encima de otro con 80 votos y
promedio 4,8. En una feria, los stands reciben cantidades de visitas muy distintas.

## Opciones consideradas

1. **Promedio simple:** es fácil de explicar, pero premia a quien tiene pocos votos.
2. **Promedio simple con un mínimo de votos para entrar al ranking:** es simple, pero el corte es
   arbitrario y los que no llegan quedan fuera del todo.
3. **Promedio bayesiano:** cuando hay pocos votos acerca el resultado al promedio global, y su peso
   se va diluyendo a medida que llegan más votos.

## Decisión

Opción 3:

```
puntaje = (v / (v + m)) · R + (m / (v + m)) · C
```

- `R` es el promedio del participante y `v` su número de votos.
- `C` es el promedio global de la feria.
- `m = 5` es el peso de confianza, medido en votos.

El ranking se ordena por puntaje, luego por número de votos y luego por nombre. Los participantes sin
votos van al final, sin posición.

## Consecuencias

- El panel muestra el puntaje junto al promedio simple, los votos y la distribución, para que el
  ajuste se entienda (RF-05).
- `m` se puede cambiar con `?m=` en `/api/admin/ranking`, sin desplegar de nuevo, si la organización
  prefiere otro equilibrio.
- El cálculo vive en `server/ranking.ts`, como función pura con pruebas (PT-01 y PT-02).
