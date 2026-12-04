# Guía de Despliegue — Feria de cooperativas: sistema de puntuación

**Versión:** 0.1.0
**Fecha:** 2026-12-04
**Autor:** Danild Pérez

---

## 1. Objetivo

Desplegar la app en **Vercel** (páginas estáticas y API como función) con la base de datos en
**Neon** (Postgres). Lo despliega y lo opera Danild Pérez. La organización solo usa el panel.

Estado: `PENDIENTE`. Esta guía todavía no se ha ejecutado contra Vercel y Neon reales.

## 2. Arquitectura de despliegue

```
                 HTTPS (dominio de Vercel)
Teléfonos ──────────────────────────────────> Vercel
                                              ├─ CDN: /, /admin, /assets/*   (dist/)
                                              └─ Function: /api/*  ──TLS──> Neon Postgres
                                                 (api/index.ts, Node)        (cadena pooled)
```

- `vercel.json` reescribe `/api/(.*)` hacia la función `api/index.ts` y aplica las cabeceras de
  seguridad a todas las rutas.
- `cleanUrls: true` sirve `admin.html` en `/admin`.

## 3. Requisitos del servidor

No hay servidor propio. Hace falta:

| Requisito                             | Para qué                                   |
| ------------------------------------- | ------------------------------------------ |
| Cuenta de Vercel (plan Hobby)         | Alojar las páginas y la función            |
| Cuenta de Neon (plan Free)            | Base de datos                              |
| Repositorio en GitHub                 | Despliegue automático y CI                 |
| Node 24 y pnpm 12 en la máquina local | Aplicar migraciones y cargar participantes |

## 4. Configuración y secretos

Se configuran en Vercel, en _Project Settings → Environment Variables_. Nunca van en el repositorio.

| Variable         | Descripción                                                         | Cómo se genera                                                           |
| ---------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `DATABASE_URL`   | Cadena de conexión de Neon (_pooled_)                               | Panel de Neon → _Connect_                                                |
| `ADMIN_PASSWORD` | Contraseña del panel, de 16 caracteres como mínimo                  | Gestor de contraseñas; se entrega a la organización por un canal privado |
| `COOKIE_SECRET`  | Secreto con que se firman las cookies, de 32 caracteres como mínimo | `node -e "console.log(crypto.randomBytes(32).toString('base64url'))"`    |
| `APP_TIMEZONE`   | Zona horaria de las fechas del CSV                                  | Nombre IANA, p. ej. `America/Managua` (falta confirmar el país)          |

Si falta una variable o es débil, la función falla al arrancar y no queda abierta.

## 5. Despliegue

### Primera vez

1. Crear el proyecto en Neon, en la región más cercana al público, y copiar la cadena _pooled_.
2. Poner la lista real en `db/participants.json` y hacer commit.
3. Aplicar el esquema y cargar los participantes desde la máquina local:
   ```bash
   DATABASE_URL='postgres://…' pnpm db:migrate
   ```
4. Subir el repo a GitHub e importarlo en Vercel. `vercel.json` ya define la instalación, el build y
   la carpeta de salida.
5. Definir las variables de §4 en _Production_. _Preview_ solo si se usa una base aparte.
6. Desplegar y comprobar:
   - `GET /api/participants` devuelve la lista y una cookie `vid` con `Secure`;
   - `/admin` pide la contraseña y, tras entrar, muestra el ranking;
   - `curl -I` de `/` incluye `Content-Security-Policy`.
7. Borrar los votos de prueba antes de abrir la feria. En la consola SQL de Neon:
   `delete from votes;`

**Riesgo conocido:** el lockfile es de pnpm 12. Si Vercel falla al instalar, definir
`ENABLE_EXPERIMENTAL_COREPACK=1` para que use la versión de `packageManager` en `package.json`.

### Actualizar una versión

1. Merge a `main`: Vercel despliega solo.
2. Si hay migraciones nuevas, ejecutar `pnpm db:migrate` contra Neon **antes** del merge, siempre que
   sean compatibles con la versión anterior.
3. Repetir las comprobaciones del paso 6.

## 6. Respaldo y restauración

| Cuándo                    | Qué                                                          | Dónde                                                    |
| ------------------------- | ------------------------------------------------------------ | -------------------------------------------------------- |
| Antes de abrir la feria   | Rama de Neon (_branch_) como punto de restauración           | Neon                                                     |
| Cada 2 h durante la feria | CSV desde el panel ("Exportar CSV")                          | Equipo del operador y carpeta compartida de la fundación |
| Al cierre                 | CSV final y `pg_dump "$DATABASE_URL" > feria-AAAA-MM-DD.sql` | Equipo del operador                                      |

**Restaurar:**

- Desde la rama de Neon (_Restore_).
- O cargando el volcado en una base nueva con `psql "$DATABASE_URL" < feria-….sql` y cambiando
  `DATABASE_URL` en Vercel.

**Probar el respaldo:** restaurar el volcado en una base local o en una rama de Neon y comparar el
número de votos con el panel.

La retención del historial de Neon depende del plan: hay que verificarla en el panel antes de contar
con ella.

## Historial

| Versión | Fecha      | Autor        | Cambio           |
| ------- | ---------- | ------------ | ---------------- |
| 0.1.0   | 2026-12-04 | Danild Pérez | Creación inicial |
