# 0009 — Flujo de git con solo `main`, commitlint, release-please y Dependabot

- **Estado:** Propuesta
- **Fecha:** 2026-12-04
- **Propone:** agente (Claude)
- **Decide:** pendiente

## Contexto

El repositorio se publicará en GitHub como público. El playbook (`docs/05-versionado-commits-y-ramas.md`
de la plantilla) usa `develop` + `main`, commitlint en hooks locales y en el CI, release-please para
la versión y el `CHANGELOG.md`, y Dependabot. Es un proyecto de una persona, con la feria el 18 de
diciembre de 2026. El responsable eligió el 2026-12-04: solo `main`, commitlint en el CI y en hooks
locales, release-please con un token de grano fino y Dependabot.

## Opciones consideradas

1. **`develop` + `main`, como el playbook** — separa integración y producción, pero añade un PR
   `develop`→`main` por entrega, y aquí cada merge a `main` ya despliega en Vercel.
2. **Solo `main` con ramas cortas y PR** — menos ceremonia; `main` protegida por los checks del CI.
3. Commitlint **solo en el CI** (2 dependencias) o **también en hooks locales** (4 dependencias: se
   ven los errores antes del push).
4. release-please con **`GITHUB_TOKEN`** (sin secretos, pero su PR no dispara el CI) o con un **token
   de grano fino** limitado a este repositorio.

## Decisión

- **Solo `main`.** Desviación del playbook: ramas `feature/hu-XX-<slug>` → PR a `main` con squash.
  Dependabot y release-please apuntan a `main`.
- **Commitlint en el CI y en hooks locales**, con la configuración de la plantilla y alcance
  obligatorio. Alcances del dominio: `vote` y `admin`; transversales: `api`, `web`, `db`, `deps`,
  `deps-dev`, `docs`, `cicd`, `repo`. Dependencias nuevas: `@commitlint/cli`,
  `@commitlint/config-conventional`, `husky` y `lint-staged` (`pre-commit`: ESLint y Prettier sobre
  los `.ts` preparados; Prettier sobre el resto).
- **release-please** (`.github/workflows/release.yml`, copiado de la plantilla) con el secreto
  `RELEASE_PLEASE_TOKEN`: token de grano fino, solo este repositorio, _Contents_, _Pull requests_ e
  _Issues_ de escritura, con vencimiento. Versión inicial `0.1.0`, la actual de `package.json`.
- **Dependabot** semanal para npm y para las acciones, agrupado como en la plantilla, sin etiquetas
  (el repositorio aún no las tiene).
- El CI se divide en _Calidad_ (formato, chequeo de decisiones, commits y título del PR) y _Lint ·
  typecheck · pruebas · build_, como en la plantilla.

## Consecuencias

- Los commits anteriores a esta decisión no tienen alcance. El CI solo valida los commits de cada PR,
  así que no les afecta.
- El token de release-please hay que renovarlo antes de que venza.
- Un PR de Dependabot que añada una dependencia nueva falla `check:decisions` hasta que se registre
  con su ADR: es lo esperado (ADR-0008).
- **Sin verificar:** los workflows en GitHub, porque el repositorio aún no tiene remoto. Se verifican
  con el primer push.
