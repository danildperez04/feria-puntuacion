# Registro de decisiones

**Versión:** 0.1.0
**Fecha:** 2026-12-04
**Autor:** Danild Pérez

Cada decisión técnica, con su contexto, la alternativa elegida y sus consecuencias. El plan de
trabajo está en `~/Dev/plans/feria-puntuacion/2026-12-04-prototipo-supabase-vercel.md`.

---

## ADR-001. Stack: Vercel (Vite + Hono) y Neon Postgres

**Estado:** aceptada (2026-12-04)

**Contexto.** Prototipo funcional para el 11 dic y uso real el 18 dic. Se necesita guardar los votos
en un sitio común para tener el panel de admin, con el menor trabajo de operación posible y seguro por
defecto. El frontend va en Vercel.

**Alternativas evaluadas.**

| Opción | Motivo para descartarla |
| ------ | ----------------------- |
| Supabase (plan gratuito) | Pausa los proyectos tras una semana con poca actividad: hay que vigilarlo. Además, la seguridad dependería por completo de las políticas RLS. |
| Firebase | Es NoSQL y quedaba por verificar el límite de altas anónimas por IP, que con la IP compartida de la feria es un riesgo. |
| Contenedor en un PaaS | Dominio aparte (CORS y cookies de terceros), y el plan gratuito se duerme. |
| VPS | Habría que operar parches, TLS, firewall y respaldos con una semana de plazo. |

**Decisión.**
- Las páginas son estáticas, compiladas con Vite.
- La API es Hono en una Vercel Function, en el mismo dominio, servida en `/api`.
- La base de datos es Neon Postgres, consultada por HTTP con `@neondatabase/serverless`.

**Consecuencias.**
- Sin CORS ni cookies de terceros, todo en planes gratuitos.
- Neon no pausa los proyectos: el cómputo se apaga tras 5 min sin uso y vuelve solo en unos cientos
  de ms con la siguiente consulta.
- La primera petición tras un rato inactivo tarda algo más.

## ADR-002. Identidad del votante: token anónimo en cookie firmada

**Estado:** aceptada (2026-12-04)

**Contexto.** Hay que evitar votos repetidos sin pedir datos personales y sin frenar al votante. En la
feria casi todos comparten la misma IP pública, así que limitar por IP no sirve.

**Decisión.** Es la opción A del discovery.
- Al cargar la página, el servidor entrega un identificador aleatorio de 128 bits en la cookie `vid`,
  firmada con HMAC, HttpOnly, SameSite=Lax y con vida de 60 días.
- La base de datos impone `UNIQUE (voter_id, participant_id)`.
- Votar exige una cookie válida.

**Consecuencias.**
- No se guarda ningún dato personal.
- Quien borre las cookies o use el modo incógnito puede votar otra vez, así que los resultados se
  presentan como **indicativos**.
- Si la organización pide más control (por ejemplo, si hay premios), el siguiente paso es la
  opción B: tarjetas con un código único en la entrada. El modelo admite ese cambio porque
  `voter_id` ya es un identificador opaco.

## ADR-003. Ranking con promedio bayesiano

**Estado:** aceptada (2026-12-04)

**Contexto.** Con el promedio simple, un participante con un solo voto de 5 queda por encima de otro
con 80 votos y promedio 4,8.

**Decisión.** El puntaje es `(v/(v+m))·R + (m/(v+m))·C`, donde `R` es el promedio del participante,
`v` sus votos, `C` el promedio global y `m = 5`. Se ordena por puntaje, luego por número de votos y
luego por nombre. Los participantes sin votos van al final, sin posición.

**Consecuencias.** El panel muestra el puntaje junto al promedio simple, el número de votos y la
distribución, para que el ajuste se entienda. `m` se puede cambiar con `?m=` en la API.

## ADR-004. Autenticación del admin: contraseña única y sesión en cookie firmada

**Estado:** aceptada (2026-12-04)

**Contexto.** Hay una o dos personas de la organización que administran, durante una semana. Un
sistema de usuarios sería desproporcionado.

**Decisión.**
- `ADMIN_PASSWORD` (16 caracteres como mínimo) vive en una variable de entorno y se compara en tiempo
  constante.
- La sesión es una cookie `adm` firmada con su fecha de expiración: 8 h, HttpOnly, SameSite=Strict,
  Secure.
- Tras 10 intentos fallidos por IP en 15 minutos, el login responde 429. Los intentos se guardan en
  `login_attempts`.

**Consecuencias.**
- No hay revocación individual de sesiones: rotar `COOKIE_SECRET` las cierra todas.
- Todos los admins comparten contraseña, así que no hay trazabilidad por persona.

## ADR-005. Protección CSRF

**Estado:** aceptada (2026-12-04)

**Decisión.**
- Toda petición que no sea GET debe traer una cabecera `Origin` con el mismo host que la petición y
  `Content-Type: application/json`.
- Las cookies se envían con SameSite (Lax para el votante, Strict para el admin).

**Consecuencias.**
- Un formulario o un `fetch` desde otro sitio no puede votar ni iniciar sesión.
- En desarrollo, el proxy de Vite conserva el `Host` (`changeOrigin: false`) para que la validación
  funcione.

## ADR-006. PGlite para desarrollo local y pruebas

**Estado:** aceptada (2026-12-04)

**Decisión.** El desarrollo local y las pruebas usan PGlite: Postgres compilado a WebAssembly, dentro
del mismo proceso. El adaptador tiene la misma interfaz que el de Neon: `query` y `exec`.

**Consecuencias.**
- Las pruebas corren contra Postgres real, no contra un simulacro, y sin Docker ni cuenta de Neon.
- PGlite vive en `server/pglite.js`, separado, para que la función de Vercel no lo empaquete.
