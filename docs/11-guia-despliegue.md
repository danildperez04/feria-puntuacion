# Guía de Despliegue — Feria de cooperativas: sistema de puntuación

**Versión:** 0.2.1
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

### 4.1 GitHub (repositorio público)

Configuración única, la hace el responsable del proyecto (ADR-0009, ADR-0010):

1. **Environment `production`** (_Settings → Environments → New environment_):
   - _Required reviewers_: el responsable del proyecto. Ningún job de migraciones arranca sin su
     aprobación.
   - _Deployment branches_: solo `main`.
   - Secreto del environment `DATABASE_URL`: la cadena **directa** de Neon (sin `-pooler`; en
     _Connect_, desactivar _Connection pooling_). Neon recomienda la conexión directa para las
     migraciones y la _pooled_ para la app. No se guarda como secreto del
     repositorio, así que ningún otro workflow puede leerla.
2. **Permitir que Actions abra PR** (_Settings → Actions → General → Workflow permissions_): marcar
   _Allow GitHub Actions to create and approve pull requests_, para release-please.
3. **Token de release-please:** _fine-grained personal access token_ con acceso **solo a este
   repositorio**, permisos _Contents_, _Pull requests_ e _Issues_ de lectura y escritura, y
   vencimiento. Guardarlo como secreto de Actions `RELEASE_PLEASE_TOKEN` y anotar la fecha de
   renovación. Sin él, el PR de release se abre con `GITHUB_TOKEN` y el CI no corre sobre él.
4. **Protección de `main`:** exigir PR y los checks _Calidad_ y _Lint · typecheck · pruebas · build_
   del CI, sin push directo.
5. **Dependabot:** activar las _security updates_ en _Settings → Code security_. Las actualizaciones
   periódicas ya están en `.github/dependabot.yml`.

Repositorio público: el código y el historial son visibles. Ningún secreto va en el repositorio; los
PR desde forks no reciben secretos (el CI solo usa `pull_request` y permisos de lectura).

## 5. Despliegue

### Primera vez

1. Crear el proyecto en Neon, en la región más cercana al público, y copiar la cadena _pooled_.
2. Poner el CSV de la organización en `db/private/`, ejecutar `pnpm participants:import`, revisar
   `db/participants.json` y hacer commit (solo ese archivo: el CSV no se sube).
3. Subir el repo a GitHub y hacer la configuración de §4.1.
4. Aplicar el esquema y cargar los participantes: _Actions → Migraciones (producción) → Run
   workflow_ desde `main`, escribir `migrar` y aprobar el job. Si hiciera falta hacerlo desde la
   máquina local, poner `DATABASE_URL` en `.env` (nunca en la línea de comandos) y ejecutar
   `pnpm db:migrate`.
5. Importar el repo en Vercel. `vercel.json` ya define la instalación, el build y
   la carpeta de salida.
6. Definir las variables de §4 en _Production_. _Preview_ solo si se usa una base aparte.
7. Desplegar y comprobar:
   - `GET /api/participants` devuelve la lista y una cookie `vid` con `Secure`;
   - `/admin` pide la contraseña y, tras entrar, muestra el ranking;
   - `curl -I` de `/` incluye `Content-Security-Policy`.
8. Borrar los votos de prueba antes de abrir la feria. En la consola SQL de Neon:
   `delete from votes;`

**Riesgo conocido:** el lockfile es de pnpm 12. Si Vercel falla al instalar, definir
`ENABLE_EXPERIMENTAL_COREPACK=1` para que use la versión de `packageManager` en `package.json`.

### Actualizar una versión

1. Si hay migraciones nuevas, lanzar el workflow _Migraciones (producción)_ **antes** del merge,
   siempre que sean compatibles con la versión anterior. El workflow corre desde `main`, así que la
   migración llega a `main` en un PR propio, previo al del código que la usa.
2. Merge a `main`: Vercel despliega solo.
3. release-please mantiene abierto un PR de release; al mergearlo se crea la etiqueta `vX.Y.Z` y el
   `CHANGELOG.md`.
4. Repetir las comprobaciones del paso 7.

**Sin verificar:** `scripts/migrate.ts` contra un Neon real (solo se probó con PGlite) y el workflow
en GitHub (el repo aún no tiene remoto). Se comprueban en el primer despliegue.

### Cambiar participantes durante la feria

Desde el panel: _Añadir o quitar participantes_ (ADR-0013). Quien ya tenga abierta la votación debe
recargar la página.

**No ejecutar el workflow de migraciones con la feria abierta:** oculta a los añadidos desde el panel
y vuelve a mostrar a los quitados que estén en `db/participants.json`.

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

| Versión | Fecha      | Autor        | Cambio                                                              |
| ------- | ---------- | ------------ | ------------------------------------------------------------------- |
| 0.1.0   | 2026-12-04 | Danild Pérez | Creación inicial                                                    |
| 0.2.0   | 2026-12-04 | Danild Pérez | Configuración de GitHub, migraciones desde Actions y release-please |
| 0.2.1   | 2026-12-17 | Danild Pérez | Cambios de participantes durante la feria                           |
