# Esquema de Base de Datos — Feria de cooperativas: sistema de puntuación

**Versión:** 0.1.0
**Fecha:** 2026-12-04
**Autor:** Danild Pérez

---

## 0. Convenciones de nombres

- Tablas y columnas en inglés y en `snake_case`.
- **Desviación del playbook:** las tablas están en plural (`participants`, `votes`). Se mantiene así
  porque ya hay una migración aplicada y renombrar ahora no aporta valor. Las tablas nuevas también
  irán en plural, para que el esquema sea coherente.
- Claves primarias: `uuid` (`gen_random_uuid()`) en entidades que se exponen en la API y `bigint
identity` en registros internos.
- Fechas en `timestamptz`, en UTC. La zona horaria solo se aplica al exportar (`APP_TIMEZONE`).
- Motor: PostgreSQL 17, en Neon en producción y en PGlite en local y pruebas (ADR-0006).

## 1. Diagrama de entidades

```
┌──────────────────────┐          ┌───────────────────────────┐
│ participants         │ 1      * │ votes                     │
├──────────────────────┤──────────├───────────────────────────┤
│ id          uuid  PK │          │ id             bigint  PK │
│ name        text  UQ │          │ voter_id       text       │
│ type        text     │          │ participant_id uuid    FK │
│ active      boolean  │          │ score          smallint   │
│ sort_order  integer  │          │ created_at     timestamptz│
└──────────────────────┘          │ UQ (voter_id, participant_id)
                                  └───────────────────────────┘
┌───────────────────────────┐     ┌───────────────────────────┐
│ login_attempts            │     │ schema_migrations         │
├───────────────────────────┤     ├───────────────────────────┤
│ id           bigint    PK │     │ name        text       PK │
│ ip           text         │     │ applied_at  timestamptz   │
│ attempted_at timestamptz  │     └───────────────────────────┘
└───────────────────────────┘
```

```mermaid
erDiagram
  participants ||--o{ votes : recibe
  participants {
    uuid id PK
    text name UK
    text type
    boolean active
    integer sort_order
  }
  votes {
    bigint id PK
    text voter_id
    uuid participant_id FK
    smallint score
    timestamptz created_at
  }
  login_attempts {
    bigint id PK
    text ip
    timestamptz attempted_at
  }
  schema_migrations {
    text name PK
    timestamptz applied_at
  }
```

## 2. Tablas

### 2.1 `participants`

Productores lácteos y emprendimientos que se pueden puntuar. Se cargan desde `db/participants.json`,
generado desde el CSV de la organización (ADR-0012). Quien sale de la lista queda con `active = false`.

| Columna      | Tipo      | Nulo | Descripción                                                                             |
| ------------ | --------- | ---- | --------------------------------------------------------------------------------------- |
| `id`         | `uuid`    | No   | Clave primaria, generada                                                                |
| `name`       | `text`    | No   | Nombre visible, único, de 1 a 120 caracteres                                            |
| `type`       | `text`    | No   | `cooperativa` o `emprendimiento` (§3)                                                   |
| `active`     | `boolean` | No   | `false` lo oculta de la votación y del ranking sin borrar sus votos. Por defecto `true` |
| `sort_order` | `integer` | No   | Orden de aparición: la posición en el JSON                                              |

### 2.2 `votes`

Una puntuación de un votante a un participante.

| Columna          | Tipo              | Nulo | Descripción                                                                                                           |
| ---------------- | ----------------- | ---- | --------------------------------------------------------------------------------------------------------------------- |
| `id`             | `bigint` identity | No   | Clave primaria                                                                                                        |
| `voter_id`       | `text`            | No   | Identificador anónimo del votante, de 22 a 64 caracteres `[A-Za-z0-9_-]`. Viene de la cookie firmada `vid` (ADR-0002) |
| `participant_id` | `uuid`            | No   | FK a `participants.id`                                                                                                |
| `score`          | `smallint`        | No   | Nota de 1 a 5 (`CHECK`, RN-02)                                                                                        |
| `created_at`     | `timestamptz`     | No   | Momento del voto, por defecto `now()`                                                                                 |

**Restricciones e índices:**

- `UNIQUE (voter_id, participant_id)`: un voto por votante y participante (RN-01).
- `votes_participant_idx (participant_id)`: para el ranking y el filtro.
- `votes_created_at_idx (created_at desc)`: para la lista de votos.

### 2.3 `login_attempts`

Intentos fallidos de login de admin, para bloquear la fuerza bruta (ADR-0004). Se borran los de más
de un día.

| Columna        | Tipo              | Nulo | Descripción                                             |
| -------------- | ----------------- | ---- | ------------------------------------------------------- |
| `id`           | `bigint` identity | No   | Clave primaria                                          |
| `ip`           | `text`            | No   | IP de origen, tomada de `x-real-ip` o `x-forwarded-for` |
| `attempted_at` | `timestamptz`     | No   | Momento del intento                                     |

Índice: `login_attempts_ip_idx (ip, attempted_at)`.

### 2.4 `schema_migrations`

Control de migraciones aplicadas, gestionado por `server/migrate.ts`.

| Columna      | Tipo          | Nulo | Descripción                               |
| ------------ | ------------- | ---- | ----------------------------------------- |
| `name`       | `text`        | No   | Nombre del archivo `.sql`, clave primaria |
| `applied_at` | `timestamptz` | No   | Momento en que se aplicó                  |

## 3. Enums

Se implementan con `CHECK`, no con tipos `enum` de Postgres, para que agregar un valor sea una
migración simple.

| Columna             | Valor            | Significado                                |
| ------------------- | ---------------- | ------------------------------------------ |
| `participants.type` | `cooperativa`    | Productor lácteo («Participantes lácteos») |
| `participants.type` | `emprendimiento` | Emprendimiento («Emprendimientos feria»)   |
| `votes.score`       | 1 a 5            | Malo, Regular, Bueno, Muy bueno, Excelente |

## 4. Relaciones y reglas de borrado

| Relación                                   | Regla de borrado                    | Motivo                                                                                                                                          |
| ------------------------------------------ | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `votes.participant_id` → `participants.id` | `NO ACTION` (equivale a `RESTRICT`) | Un participante con votos no se puede borrar. Para retirarlo se usa `active = false` (borrado lógico) y sus votos se conservan para el informe. |

La app no borra votos (RN-07). Borrar los votos de prueba antes de la feria es una operación
manual (`11-guia-despliegue.md` §5).

## 5. Migraciones

Están en `db/migrations/` y se aplican en orden por nombre con `pnpm db:migrate`, cada una en una
transacción. Una migración ya aplicada nunca se edita: el cambio va en una nueva.

| Migración      | Sprint | Cambio                                                                             |
| -------------- | ------ | ---------------------------------------------------------------------------------- |
| `001_init.sql` | 1      | Tablas `participants`, `votes` y `login_attempts`, con sus restricciones e índices |

## Historial

| Versión | Fecha      | Autor        | Cambio           |
| ------- | ---------- | ------------ | ---------------- |
| 0.1.0   | 2026-12-04 | Danild Pérez | Creación inicial |
