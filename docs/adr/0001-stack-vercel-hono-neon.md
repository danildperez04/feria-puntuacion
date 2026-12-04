# 0001 — Stack: Vercel (Vite + Hono) y Neon Postgres

- **Estado:** Aceptada
- **Fecha:** 2026-12-04
- **Propone:** agente (Claude), con alternativas
- **Decide:** Danild Pérez

## Contexto

Hay que tener un prototipo funcional para el 11 de diciembre y usarlo de verdad el 18 de diciembre
de 2026. Los votos tienen que guardarse en un sitio común para que exista el panel de admin. Lo
desarrolla y lo opera una sola persona, sin presupuesto de infraestructura. El sistema tiene que ser
seguro por defecto y dar poco trabajo de operación. Ya estaba decidido que el frontend va en Vercel.

## Opciones consideradas

1. **Supabase (BaaS: Postgres, Auth y RLS)**
   - A favor: casi no hay código de servidor y trae login y panel de datos.
   - En contra: el plan gratuito pausa el proyecto tras una semana con poca actividad, y hay que
     vigilarlo. Toda la seguridad depende de escribir bien las políticas RLS. Además, el límite de
     altas anónimas por IP choca con la IP compartida de la feria.
2. **Firebase (Firestore, Auth anónima y reglas)**
   - A favor: no pausa en el plan Spark.
   - En contra: es NoSQL, el ranking necesita agregaciones del lado del cliente y quedaba por
     verificar el límite de altas anónimas por IP.
3. **Contenedor en un PaaS (Railway, Render, Fly.io)**
   - A favor: el código es portable.
   - En contra: la API queda en otro dominio, con CORS y cookies de terceros (Safari las bloquea), y
     el plan gratuito se duerme.
4. **VPS con Docker**
   - A favor: control total.
   - En contra: parches, TLS, firewall y respaldos quedan a cargo del desarrollador, con una semana
     de plazo.
5. **Vercel Functions con Hono + Neon Postgres**
   - A favor: mismo dominio, plan gratuito, y Neon no pausa los proyectos.
   - En contra: hay que escribir y mantener una API propia.

## Decisión

Opción 5:

- las páginas son estáticas, compiladas con Vite;
- la API es Hono en una Vercel Function en `/api`, en el mismo dominio;
- la base de datos es Neon Postgres, consultada por HTTP con `@neondatabase/serverless`.

Supabase se descartó después de iniciarlo, al confirmar la pausa por inactividad del plan gratuito.

## Consecuencias

- Sin CORS ni cookies de terceros: la seguridad de las cookies es sencilla (ADR-0004 y ADR-0005).
- Sin servidor que mantener, y todo cabe en los planes gratuitos.
- Neon apaga el cómputo tras 5 minutos sin uso: la primera consulta después tarda unos cientos de
  ms más.
- Las reglas de negocio viven en el código propio y en la base de datos, con pruebas automáticas,
  y no en la configuración de un proveedor.
- Queda por verificar el despliegue en Vercel con pnpm 12 (`11-guia-despliegue.md` §5).
