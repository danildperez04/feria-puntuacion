# Changelog

## [0.2.0](https://github.com/danildperez04/feria-puntuacion/compare/v0.1.0...v0.2.0) (2026-12-17)


### Funcionalidades

* add check for registered dependencies and approved ADRs ([99d94ef](https://github.com/danildperez04/feria-puntuacion/commit/99d94ef67948c795407d4ecefae488ac317181b1))
* **admin:** add and hide participants from the panel ([2951410](https://github.com/danildperez04/feria-puntuacion/commit/295141040fb3f84a6a6a184af8794e060301a048))
* **api:** add bayesian ranking and safe csv export helpers ([1e292c4](https://github.com/danildperez04/feria-puntuacion/commit/1e292c4beca0a1ee3e185d046136abc8a5fc7543))
* **api:** add voting and admin endpoints with signed cookies ([6f29259](https://github.com/danildperez04/feria-puntuacion/commit/6f292595c73a91e37bbbbd934ef3e724c67624c0))
* **db:** add initial schema, migrations runner and participants seed ([5eda810](https://github.com/danildperez04/feria-puntuacion/commit/5eda8103db6de5d0c065e6cb48ead03257cc7938))
* **db:** hide participants that are no longer in the list ([3b0131f](https://github.com/danildperez04/feria-puntuacion/commit/3b0131f7337a4e9f474f4f1a24dad2b488a269df))
* **db:** import the participant list from the organisers' csv ([5ce71c5](https://github.com/danildperez04/feria-puntuacion/commit/5ce71c57ce9f7a0b46a49a3d599352cbfd19bfde))
* **deploy:** add vercel function entry and security headers ([c21e836](https://github.com/danildperez04/feria-puntuacion/commit/c21e836f3f2bb3f9f804ee0f91d1a35feeadc12b))
* **dev:** add local dev server and neon migration script ([af148ec](https://github.com/danildperez04/feria-puntuacion/commit/af148ecb990d5b4db0d5e390ceebb98e5b2b7d49))
* **vote:** group dairy participants as productores lácteos ([d3fba96](https://github.com/danildperez04/feria-puntuacion/commit/d3fba96b92dce92e071f506aed3ad254d6f07a61))
* **vote:** link to the admin panel from the voting page ([3af1bcc](https://github.com/danildperez04/feria-puntuacion/commit/3af1bcc94595b508562960b434e02dea2f86f6e3))
* **web:** add admin panel with ranking, votes and csv export ([6c5ae5f](https://github.com/danildperez04/feria-puntuacion/commit/6c5ae5f0f086005f337f46e86d824e17e26e1cfb))
* **web:** add voting page backed by the api ([6ef957f](https://github.com/danildperez04/feria-puntuacion/commit/6ef957f75d92b6d481edf4337383329317b856ea))


### Correcciones

* **api:** rewrite relative .ts imports when the function is compiled ([1aab670](https://github.com/danildperez04/feria-puntuacion/commit/1aab670998e4bae30256cd85aec36a0409bb1de4))


### Cambios internos

* **db:** move pglite adapter to its own module ([e0fe916](https://github.com/danildperez04/feria-puntuacion/commit/e0fe9167747d728b85bd900da80cf75ac56e5b94))
* migrate api, server and scripts to typescript ([3943106](https://github.com/danildperez04/feria-puntuacion/commit/39431060d6d814ba81051652f2f9770fdfcb4a99))
* migrate frontend pages to typescript ([7fd2204](https://github.com/danildperez04/feria-puntuacion/commit/7fd22048ecb4c535c56287a7bfaed773e2cbfe0d))


### Documentación

* accept ADRs 0007 and 0008 ([8411161](https://github.com/danildperez04/feria-puntuacion/commit/8411161a8b91f0c25d75c8d0852b2beb7424810b))
* add AGENTS.md with limits for AI agents ([ba286c6](https://github.com/danildperez04/feria-puntuacion/commit/ba286c639487c80ea4e0c46303ccabe48314ca14))
* add project documentation following the playbook template ([c08b2c0](https://github.com/danildperez04/feria-puntuacion/commit/c08b2c04915baf64e2248b4cc3a4add3a316a3d8))
* add readme and decision records ([215c3f0](https://github.com/danildperez04/feria-puntuacion/commit/215c3f0a4fdf5ded383ac256d83b81cbfa0b6848))
* **docs:** add qr code and printable poster for the voting page ([17ee722](https://github.com/danildperez04/feria-puntuacion/commit/17ee722e90629bfc08a08ba47abf1c1ecdaae8e1))
* **docs:** document git flow, workflows and adrs 0009-0010 ([77e37b7](https://github.com/danildperez04/feria-puntuacion/commit/77e37b71689e7d1f8f20f6251d675145b6e11f04))
* **docs:** document participant management in the panel ([4322f4d](https://github.com/danildperez04/feria-puntuacion/commit/4322f4db1c0eb162f354c40462ae61b331a46ff8))
* **docs:** document the participant import and adr 0012 ([1b445e8](https://github.com/danildperez04/feria-puntuacion/commit/1b445e8b91902bd9f41ad7f44080816914a5fac0))
* **docs:** record adr 0011 for .ts imports on vercel ([8dfa4be](https://github.com/danildperez04/feria-puntuacion/commit/8dfa4be96a6d2402e1882a27b77dbdfccca1dc1b))
* **docs:** use the direct neon connection string for migrations ([60eb872](https://github.com/danildperez04/feria-puntuacion/commit/60eb872863e72e791043771db3f7d66641d15914))
* link readme to the documentation instead of repeating it ([031b509](https://github.com/danildperez04/feria-puntuacion/commit/031b5090b695516f1b1cec0f4b71148716853dfa))
* **repo:** add pull request template ([61aa1f0](https://github.com/danildperez04/feria-puntuacion/commit/61aa1f045c5509ecb48fd675b859d82eede7f09c))
* split decision log into one ADR per file ([43180a0](https://github.com/danildperez04/feria-puntuacion/commit/43180a008272e0e264e8470306f1c0fae4066932))
* update docs for typescript, dependency registry and ADRs 0007-0008 ([43d3de2](https://github.com/danildperez04/feria-puntuacion/commit/43d3de24e01bf0abc9f7cfed97fc335cfdd5bd2e))
