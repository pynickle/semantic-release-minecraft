## [2.5.3](https://github.com/pynickle/semantic-release-minecraft/compare/v2.5.2...v2.5.3) (2026-12-20)

### 🔧 Miscellaneous Changes

* **deps:** update dependency conventional-changelog-conventionalcommits to ^10.4.3 ([791f958](https://github.com/pynickle/semantic-release-minecraft/commit/791f9588b24c28d40890ae04137c950972f97f70))

## [2.5.2](https://github.com/pynickle/semantic-release-minecraft/compare/v2.5.1...v2.5.2) (2026-12-20)

### 🐛 Bug Fixes

* **modrinth:** require USER_READ scope for v2 token preflight and clarify auth errors ([361ec62](https://github.com/pynickle/semantic-release-minecraft/commit/361ec62898d111bf6dc5c8f74e20fe3692033db1))

## [2.5.1](https://github.com/pynickle/semantic-release-minecraft/compare/v2.5.0...v2.5.1) (2026-12-20)

### 🔧 Miscellaneous Changes

* **deps:** update dependency conventional-changelog-conventionalcommits to ^10.4.2 ([ee2c482](https://github.com/pynickle/semantic-release-minecraft/commit/ee2c48259bd42b3ef3bfddb283d0595d9132925f))

## [2.5.0](https://github.com/pynickle/semantic-release-minecraft/compare/v2.4.9...v2.5.0) (2026-12-19)

### ✨ Features

* **config:** add schema validation, strategy overrides, and deduplicated file resolver ([ca6c599](https://github.com/pynickle/semantic-release-minecraft/commit/ca6c599187db62dad1dded731ac9d9a0213ceeb7))
* **core:** add PluginError, safe template engine, and HTTP retry utility ([fdfac4b](https://github.com/pynickle/semantic-release-minecraft/commit/fdfac4b6bbab50c1f4366a82387eb2d9bdaf94fb))
* **lifecycle:** shift preflight checks to verifyConditions/verifyRelease and isolate publish errors ([b5831a8](https://github.com/pynickle/semantic-release-minecraft/commit/b5831a878dc425c51146daa5bc31d39863e2ad45))
* **platforms:** harden CurseForge and Modrinth clients with strict validation ([7c34a1f](https://github.com/pynickle/semantic-release-minecraft/commit/7c34a1f42937f16a865a80a6bdabeb571137feef))

### 🐛 Bug Fixes

* address code-review findings across validation, platform clients, and lifecycle ([56faa94](https://github.com/pynickle/semantic-release-minecraft/commit/56faa94697fca876fce75248fe4a506ddfdea661))

### 📚 Documentation

* fix documentation errors and document preflight validation and strategy overrides ([da8aa54](https://github.com/pynickle/semantic-release-minecraft/commit/da8aa54a71b3c1b893fd6bbe45528eb8de8360d2))

### 👷 CI/CD

* enable oxlint correctness rules and run lint and tests in workflows ([5c25c1b](https://github.com/pynickle/semantic-release-minecraft/commit/5c25c1be092e90bc59e5f7bc9475c6c691910120))

### 🔧 Miscellaneous Changes

* **deps:** update all dependencies to latest versions ([a63b1af](https://github.com/pynickle/semantic-release-minecraft/commit/a63b1afb792e1d2adf693cf3deb7dcda26a0813f))
* ignore .grok directory ([672d778](https://github.com/pynickle/semantic-release-minecraft/commit/672d778fb553d3add658360f59bfa0d75eda4b46))

## [2.4.9](https://github.com/pynickle/semantic-release-minecraft/compare/v2.4.8...v2.4.9) (2026-12-18)

### 🔧 Miscellaneous Changes

* **deps:** update dependency glob to ^15.0.7 ([fd80f5e](https://github.com/pynickle/semantic-release-minecraft/commit/fd80f5e9602d59879c2843baff7c6be0eda94718))

## [2.4.8](https://github.com/pynickle/semantic-release-minecraft/compare/v2.4.7...v2.4.8) (2026-12-17)

### 🔧 Miscellaneous Changes

* **deps:** update dependency semantic-release to ^26.0.2 ([b698f45](https://github.com/pynickle/semantic-release-minecraft/commit/b698f45cef7b4f4eb58f76d0e957cb51fb1b23a0))

## [2.4.7](https://github.com/pynickle/semantic-release-minecraft/compare/v2.4.6...v2.4.7) (2026-12-17)

### 🔧 Miscellaneous Changes

* **deps:** update dependency node to v26.15.0 ([5567d7a](https://github.com/pynickle/semantic-release-minecraft/commit/5567d7a0c280e3e5135f892bd2a4143565073e04))
* **deps:** update dependency oxfmt to ^0.83.0 ([4678afc](https://github.com/pynickle/semantic-release-minecraft/commit/4678afc0437b90d4af86a56d0c3fe067242d942d))

## [2.4.6](https://github.com/pynickle/semantic-release-minecraft/compare/v2.4.5...v2.4.6) (2026-12-17)

### 🔧 Miscellaneous Changes

* **deps:** update dependency glob to ^15.0.5 ([af92943](https://github.com/pynickle/semantic-release-minecraft/commit/af92943dc24af6c195f9f898d8faf980a82db603))

## [2.4.5](https://github.com/pynickle/semantic-release-minecraft/compare/v2.4.4...v2.4.5) (2026-12-04)

### 🐛 Bug Fixes

* use separate CurseForge keys for versions and uploads ([db3e2fa](https://github.com/pynickle/semantic-release-minecraft/commit/db3e2fa11126e65e5f3eec5c1e9c1c582fb88431))

## [2.4.4](https://github.com/pynickle/semantic-release-minecraft/compare/v2.4.3...v2.4.4) (2026-12-04)

### 🐛 Bug Fixes

* identify CurseForge uploads to Cloudflare ([4bfe585](https://github.com/pynickle/semantic-release-minecraft/commit/4bfe585f61df952ac2f8b7feb7810650c3bae21c))

### 📚 Documentation

* document the CurseForge Core API key [skip ci] ([8bc69a6](https://github.com/pynickle/semantic-release-minecraft/commit/8bc69a63109914762f65baa0cf379d9fa689a1c2))

## [2.4.3](https://github.com/pynickle/semantic-release-minecraft/compare/v2.4.2...v2.4.3) (2026-12-04)

### 🐛 Bug Fixes

* fetch CurseForge versions from the Core API ([a3685cc](https://github.com/pynickle/semantic-release-minecraft/commit/a3685ccb2a3dc92dc297115a048752e50b87137d))

### 👷 CI/CD

* run releases on Node 26 ([c038adf](https://github.com/pynickle/semantic-release-minecraft/commit/c038adf9161d8c558c0bfc272112180a6cf3de47))

## [2.4.2](https://github.com/pynickle/semantic-release-minecraft/compare/v2.4.1...v2.4.2) (2026-10-11)

### 🔧 Miscellaneous Changes

* update deps ([b94a56f](https://github.com/pynickle/semantic-release-minecraft/commit/b94a56fe32a6a9af67835c5b03acee4afb93506c))

## [2.4.1](https://github.com/pynickle/semantic-release-minecraft/compare/v2.4.0...v2.4.1) (2026-09-17)

### 🔧 Miscellaneous Changes

* **deps:** update dependency conventional-changelog-conventionalcommits to ^10.4.0 ([b25572e](https://github.com/pynickle/semantic-release-minecraft/commit/b25572e79529c083f5043019f825fe8e5f65bd27))
* update deps ([8e92d49](https://github.com/pynickle/semantic-release-minecraft/commit/8e92d4947f036b7b79d8fdd6fae7c1820dd942f3))

## [2.4.0](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.82...v2.4.0) (2026-08-11)

## [2.3.82](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.81...v2.3.82) (2026-08-11)

## [2.3.81](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.80...v2.3.81) (2026-08-07)

## [2.3.80](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.79...v2.3.80) (2026-07-24)

## [2.3.79](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.78...v2.3.79) (2026-07-24)

## [2.3.78](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.77...v2.3.78) (2026-07-13)

## [2.3.77](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.76...v2.3.77) (2026-07-09)

## [2.3.76](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.75...v2.3.76) (2026-07-09)

## [2.3.75](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.74...v2.3.75) (2026-07-08)

## [2.3.74](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.73...v2.3.74) (2026-06-30)

## [2.3.73](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.72...v2.3.73) (2026-06-30)

### 🔧 Miscellaneous Changes

* **deps:** update dependency oxlint to ^1.72.0 ([aedd496](https://github.com/pynickle/semantic-release-minecraft/commit/aedd4964b82a2e51e918f42d444fd79e11dfd927))

## [2.3.72](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.71...v2.3.72) (2026-06-24)

### 🔧 Miscellaneous Changes

* **deps:** update dependency oxlint to ^1.71.0 ([954e1d8](https://github.com/pynickle/semantic-release-minecraft/commit/954e1d8363516bd0d0004b11cc13f96d985c97af))

## [2.3.71](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.70...v2.3.71) (2026-06-24)

### 🔧 Miscellaneous Changes

* **deps:** update dependency oxfmt to ^0.56.0 ([1812238](https://github.com/pynickle/semantic-release-minecraft/commit/181223838187dbf2390c708c0c1c8b18c1e0a734))

## [2.3.70](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.69...v2.3.70) (2026-06-24)

### 🔧 Miscellaneous Changes

* **deps:** update dependency axios to ^1.18.1 ([7d50c5e](https://github.com/pynickle/semantic-release-minecraft/commit/7d50c5e5603e01894ca26660593387748f076b9b))

## [2.3.69](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.68...v2.3.69) (2026-06-22)

### 🔧 Miscellaneous Changes

* **deps:** update actions/checkout action to v7 ([4aeaf88](https://github.com/pynickle/semantic-release-minecraft/commit/4aeaf882c36f6e5dd20ed928e0de43204610c7a2))

## [2.3.68](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.67...v2.3.68) (2026-06-16)

### 🐛 Bug Fixes

* fix curseforge api url ([cdf0b0b](https://github.com/pynickle/semantic-release-minecraft/commit/cdf0b0b9705c868c68c37dbdbaee87e5ab39f895))

### 🔧 Miscellaneous Changes

* use bun ([bd24b40](https://github.com/pynickle/semantic-release-minecraft/commit/bd24b4041c8c0e7ea00d5042c4428756f3a18044))

## [2.3.67](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.66...v2.3.67) (2026-06-02)

### 🔧 Miscellaneous Changes

* **deps:** update dependency oxlint to ^1.68.0 ([002395c](https://github.com/pynickle/semantic-release-minecraft/commit/002395c06d55a728ee4df0619343ca6411d9ccf0))

## [2.3.66](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.65...v2.3.66) (2026-05-28)

### 🔧 Miscellaneous Changes

* **deps:** update dependency oxlint to ^1.67.0 ([cbd638a](https://github.com/pynickle/semantic-release-minecraft/commit/cbd638ae705a9efea06c28f394ae21148bf7d93c))

## [2.3.65](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.64...v2.3.65) (2026-05-22)

### 🔧 Miscellaneous Changes

* **deps:** update dependency oxfmt to ^0.51.0 ([9e4cdd4](https://github.com/pynickle/semantic-release-minecraft/commit/9e4cdd4e6254b12de34aa2fc1eb0b6fcf62fdb6a))

## [2.3.64](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.63...v2.3.64) (2026-05-20)

### 🔧 Miscellaneous Changes

* **deps:** update dependency oxlint to ^1.66.0 ([4e41a58](https://github.com/pynickle/semantic-release-minecraft/commit/4e41a5848c0cd015d8f4bea7dcba615260a5068c))

## [2.3.63](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.62...v2.3.63) (2026-05-18)

### 🔧 Miscellaneous Changes

* **deps:** update dependency @semantic-release/release-notes-generator to ^14.1.1 ([b031fe6](https://github.com/pynickle/semantic-release-minecraft/commit/b031fe625ccd9bfefa903d870c7664114352dbcc))
* **deps:** update dependency @types/node to ^24.12.4 ([3a9fa62](https://github.com/pynickle/semantic-release-minecraft/commit/3a9fa62254d2bdceea5bf5910a1f81038d63c994))
* **deps:** update dependency axios to ^1.16.1 ([acc109a](https://github.com/pynickle/semantic-release-minecraft/commit/acc109ad02e548dfaa063c36657fe04029cdab84))

## [2.3.62](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.61...v2.3.62) (2026-05-07)

### 🔧 Miscellaneous Changes

* **deps:** update dependency axios to ^1.16.0 ([deb4d18](https://github.com/pynickle/semantic-release-minecraft/commit/deb4d1885ca077bd3a88e14002e47a8469468961))

## [2.3.61](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.60...v2.3.61) (2026-05-07)

### 🔧 Miscellaneous Changes

* **deps:** update dependency pnpm to v10.33.4 ([6ca18d7](https://github.com/pynickle/semantic-release-minecraft/commit/6ca18d7a6f6e3077b74236cac5d12d5745ad4106))

## [2.3.60](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.59...v2.3.60) (2026-04-28)

### 🔧 Miscellaneous Changes

* **deps:** update dependency oxlint to ^1.62.0 ([2566fcc](https://github.com/pynickle/semantic-release-minecraft/commit/2566fcc36e04e7e8570f0c027376e5b2d4d400a1))
* **deps:** update dependency pnpm to v10.33.2 ([0225e91](https://github.com/pynickle/semantic-release-minecraft/commit/0225e91636cd141b0c394ed81ca99ac802005caf))

## [2.3.59](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.58...v2.3.59) (2026-04-18)

### 🔧 Miscellaneous Changes

* **deps:** update dependency oxfmt to ^0.45.0 ([423e73f](https://github.com/pynickle/semantic-release-minecraft/commit/423e73fc8f7061248d0590c561fd0b3c51215311))

## [2.3.58](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.57...v2.3.58) (2026-04-17)

### 🔧 Miscellaneous Changes

* **deps:** update dependency oxlint to ^1.60.0 ([5c5c4cc](https://github.com/pynickle/semantic-release-minecraft/commit/5c5c4ccbbbefc6fb94a7c09edbfaf861edf81d50))
* **deps:** update dependency typescript to ^6.0.3 ([468a2af](https://github.com/pynickle/semantic-release-minecraft/commit/468a2af0509fe538d00e5e821993514e5e926b1a))

## [2.3.57](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.56...v2.3.57) (2026-04-09)

### 🔧 Miscellaneous Changes

* **deps:** update dependency axios to ^1.15.0 ([4da51b7](https://github.com/pynickle/semantic-release-minecraft/commit/4da51b70e5a0d8dad568481f8701a7d82dbdb9c9))

## [2.3.56](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.55...v2.3.56) (2026-04-07)

### 🔧 Miscellaneous Changes

* **deps:** update dependency oxlint to ^1.59.0 ([03ea95d](https://github.com/pynickle/semantic-release-minecraft/commit/03ea95dbfbc1158dba6796381ac75b5283a9d177))

## [2.3.55](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.54...v2.3.55) (2026-04-07)

### 🔧 Miscellaneous Changes

* **deps:** update dependency oxfmt to ^0.44.0 ([b7b1592](https://github.com/pynickle/semantic-release-minecraft/commit/b7b15922030c84a8bb138248f2437073da42ce76))

## [2.3.54](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.53...v2.3.54) (2026-04-05)

### 🔧 Miscellaneous Changes

* **deps:** update dependency @types/node to ^24.12.2 ([054a751](https://github.com/pynickle/semantic-release-minecraft/commit/054a751e901b9a44f0b09b1e831407168b82faaf))

## [2.3.53](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.52...v2.3.53) (2026-04-02)

### 🔧 Miscellaneous Changes

* **deps:** update dependency lodash to ^4.18.1 ([730b1d5](https://github.com/pynickle/semantic-release-minecraft/commit/730b1d5fd92962c248543d591d63b3ad21ae9d48))

## [2.3.52](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.51...v2.3.52) (2026-03-31)

### 🔧 Miscellaneous Changes

* **deps:** update dependency axios to ^1.14.0 ([8aeb6d2](https://github.com/pynickle/semantic-release-minecraft/commit/8aeb6d26af348ed353cece7cf07ad7e4da09964d))
* **deps:** update dependency conventional-changelog-conventionalcommits to ^9.3.1 ([c46a748](https://github.com/pynickle/semantic-release-minecraft/commit/c46a748a913122614d655cbb6527a4246691d636))
* **deps:** update dependency oxfmt to ^0.42.0 ([9e88b11](https://github.com/pynickle/semantic-release-minecraft/commit/9e88b11f46659f741b2c4736ecc656862538aff0))
* **deps:** update dependency oxlint to ^1.57.0 ([72d9119](https://github.com/pynickle/semantic-release-minecraft/commit/72d911905e33f666c172228897cbbb720d28a1ed))
* **deps:** update dependency pnpm to v10.33.0 ([a6d24ec](https://github.com/pynickle/semantic-release-minecraft/commit/a6d24ec60fd92c368c892b4b37522751503e5488))
* **deps:** update dependency typescript to v6 ([93ecf4b](https://github.com/pynickle/semantic-release-minecraft/commit/93ecf4b8e68298643a9d9e3596f3ee113b030d90))
* update config ([630c820](https://github.com/pynickle/semantic-release-minecraft/commit/630c8204497658f6d21bb76824f997e351c7e651))

## [2.3.51](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.50...v2.3.51) (2026-03-17)

### 🔧 Miscellaneous Changes

* **deps:** update dependency oxlint to ^1.56.0 ([ca34bde](https://github.com/pynickle/semantic-release-minecraft/commit/ca34bdee0acb1d40ebbf6c6ac795bf7e44ab9b2f))

## [2.3.50](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.49...v2.3.50) (2026-03-16)

### 🔧 Miscellaneous Changes

* **deps:** update dependency oxfmt to ^0.41.0 ([9ed382b](https://github.com/pynickle/semantic-release-minecraft/commit/9ed382b5346af158f198defecb58efc1e6402e14))

## [2.3.49](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.48...v2.3.49) (2026-03-15)

### 🔧 Miscellaneous Changes

* **deps:** update dependency pnpm to v10.32.1 ([ad5b523](https://github.com/pynickle/semantic-release-minecraft/commit/ad5b523716db852ac6866e708314b8eda35674a5))

## [2.3.48](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.47...v2.3.48) (2026-03-15)

### 🔧 Miscellaneous Changes

* **deps:** update dependency oxlint to ^1.55.0 ([514df4b](https://github.com/pynickle/semantic-release-minecraft/commit/514df4bdeef60950480026893e598e28074b6b03))

## [2.3.47](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.46...v2.3.47) (2026-03-09)

### 🔧 Miscellaneous Changes

* **deps:** update dependency @types/node to ^24.12.0 ([2553466](https://github.com/pynickle/semantic-release-minecraft/commit/255346665043f8d32cd46768174a0cb929e91b0a))
* **deps:** update dependency oxfmt to ^0.36.0 ([25994e6](https://github.com/pynickle/semantic-release-minecraft/commit/25994e6fb72dfdea482ea9680e11ebddb3ce5117))
* **deps:** update dependency pnpm to v10.31.0 ([46a21bd](https://github.com/pynickle/semantic-release-minecraft/commit/46a21bdfdcecb3194132ddfc138fc5bbefc58800))

## [2.3.46](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.45...v2.3.46) (2026-03-07)

### 🔧 Miscellaneous Changes

* **deps:** update dependency conventional-changelog-conventionalcommits to ^9.3.0 ([c7be950](https://github.com/pynickle/semantic-release-minecraft/commit/c7be950dcf546140f8756e92fb784c2a5b2d32ec))

## [2.3.45](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.44...v2.3.45) (2026-03-04)

### 🔧 Miscellaneous Changes

* **deps:** update dependency @semantic-release/npm to ^13.1.5 ([ca4da46](https://github.com/pynickle/semantic-release-minecraft/commit/ca4da46b05efad755c5deda9d22e00f49b4d53a2))
* **deps:** update dependency conventional-changelog-conventionalcommits to ^9.2.0 ([5390e96](https://github.com/pynickle/semantic-release-minecraft/commit/5390e9650d656136ed9c4dbae54253c2ea3a16e9))
* **deps:** update dependency oxlint to ^1.51.0 ([29b34b9](https://github.com/pynickle/semantic-release-minecraft/commit/29b34b9a8cff850f99e7fe1c1cf3c6f45afa9b4e))

## [2.3.44](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.43...v2.3.44) (2026-02-27)

### 🔧 Miscellaneous Changes

* **deps:** update dependency @types/node to ^24.10.15 ([c1a68e8](https://github.com/pynickle/semantic-release-minecraft/commit/c1a68e8f1975a3fd3973e3af5fd749b4b7a39f33))
* **deps:** update dependency axios to ^1.13.6 ([3e69675](https://github.com/pynickle/semantic-release-minecraft/commit/3e69675f737e8b52549f7997f9730d3fe3029bec))
* **deps:** update dependency oxlint to ^1.50.0 ([24560bb](https://github.com/pynickle/semantic-release-minecraft/commit/24560bb3b3667c9dc86833c0e541191e82eaefb1))
* **deps:** update dependency pnpm to v10.30.3 ([7a73d80](https://github.com/pynickle/semantic-release-minecraft/commit/7a73d802401fbd11fc1e49e0caa1f16cf0c4e572))

## [2.3.43](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.42...v2.3.43) (2026-02-25)

### 🔧 Miscellaneous Changes

* **deps:** update dependency @types/lodash to ^4.17.24 ([ae4f538](https://github.com/pynickle/semantic-release-minecraft/commit/ae4f538651e2f07130ae992669b494b77f9ecaed))
* **deps:** update dependency glob to ^13.0.6 ([4bcac11](https://github.com/pynickle/semantic-release-minecraft/commit/4bcac11c88edb448bb05c7111ff236046dcd1489))
* **deps:** update dependency pnpm to v10.30.2 ([18eb564](https://github.com/pynickle/semantic-release-minecraft/commit/18eb564573d16e026aaf2f3cfe291116c0c54842))

## [2.3.42](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.41...v2.3.42) (2026-02-19)

### 🔧 Miscellaneous Changes

* **deps:** update dependency glob to ^13.0.5 ([c691363](https://github.com/pynickle/semantic-release-minecraft/commit/c691363b447fdb2bdc190642ac99f3620981a984))
* **deps:** update dependency oxlint to ^1.48.0 ([998c865](https://github.com/pynickle/semantic-release-minecraft/commit/998c865c928fbb59f994210ad92b1d9c45bcb480))
* **deps:** update dependency pnpm to v10.30.0 ([18c735c](https://github.com/pynickle/semantic-release-minecraft/commit/18c735c44a9a7467698e9f4341a337344f05f273))

## [2.3.41](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.40...v2.3.41) (2026-02-13)

### 🔧 Miscellaneous Changes

* **deps:** update dependency glob to ^13.0.3 ([5ee78d6](https://github.com/pynickle/semantic-release-minecraft/commit/5ee78d66eb2a75f4db01c760f6f1f31f7f39e893))
* **deps:** update dependency oxlint to ^1.47.0 ([b8ed540](https://github.com/pynickle/semantic-release-minecraft/commit/b8ed540382514ac53dbe9a05e025ce59f4a52ba1))

## [2.3.40](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.39...v2.3.40) (2026-02-12)

### 🔧 Miscellaneous Changes

* **deps:** update dependency oxfmt to ^0.32.0 ([04f27d2](https://github.com/pynickle/semantic-release-minecraft/commit/04f27d23bb8745b6d6205745bc61e9c9788770a9))

## [2.3.39](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.38...v2.3.39) (2026-02-12)

### 🔧 Miscellaneous Changes

* **deps:** update dependency @types/node to ^24.10.13 ([96455e8](https://github.com/pynickle/semantic-release-minecraft/commit/96455e874657b2143d6cc41e5f962dffc3e75d94))
* **deps:** update dependency glob to ^13.0.2 ([4ad3bcf](https://github.com/pynickle/semantic-release-minecraft/commit/4ad3bcf759092592d7b94a7dcba58c2998d1e727))
* **deps:** update dependency pnpm to v10.29.3 ([cdbe199](https://github.com/pynickle/semantic-release-minecraft/commit/cdbe19939c67b01554cf2d7c1877e2fd06c2a9cb))

## [2.3.38](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.37...v2.3.38) (2026-02-09)

### 🔧 Miscellaneous Changes

* **deps:** update dependency pnpm to v10.29.2 ([6773056](https://github.com/pynickle/semantic-release-minecraft/commit/677305698d6cd560ef76b2d4ea2ee622cab0b579))

## [2.3.37](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.36...v2.3.37) (2026-02-08)

### 🔧 Miscellaneous Changes

* **deps:** update dependency @semantic-release/npm to ^13.1.4 ([911a208](https://github.com/pynickle/semantic-release-minecraft/commit/911a208188132193fcd8aed6bde24b8c81a192ee))
* **deps:** update dependency @types/node to ^24.10.12 ([98076c5](https://github.com/pynickle/semantic-release-minecraft/commit/98076c534ae91d98310723fec52d76b36a5ea170))
* **deps:** update dependency axios to ^1.13.5 ([9017b8e](https://github.com/pynickle/semantic-release-minecraft/commit/9017b8e6ea268b47b4a9652eefdf4e6c7bff5764))
* **deps:** update dependency pnpm to v10.29.1 ([3c6994a](https://github.com/pynickle/semantic-release-minecraft/commit/3c6994a7465831510881f8ba3e55626d3dd57a06))

## [2.3.36](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.35...v2.3.36) (2026-02-06)

### 🔧 Miscellaneous Changes

* **deps:** update dependency @types/node to ^24.10.11 ([9430247](https://github.com/pynickle/semantic-release-minecraft/commit/94302475a9d9b29084b11ab2fb1ef80161242ddd))
* **deps:** update dependency glob to ^13.0.1 ([a0a3301](https://github.com/pynickle/semantic-release-minecraft/commit/a0a3301203d91f98005c17a4dcd33bd0659f78c6))
* **deps:** update dependency oxfmt to ^0.28.0 ([e630256](https://github.com/pynickle/semantic-release-minecraft/commit/e6302569ef7cbf29a7e3bd7824e27cc2294ca6a1))
* **deps:** update dependency semantic-release to ^25.0.3 ([80ab84f](https://github.com/pynickle/semantic-release-minecraft/commit/80ab84f9de16e5d4b127194c95e1f00c0cb15fc5))

## [2.3.35](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.34...v2.3.35) (2026-02-03)

### 🔧 Miscellaneous Changes

* **deps:** update dependency @types/node to ^24.10.10 ([aa5ede7](https://github.com/pynickle/semantic-release-minecraft/commit/aa5ede7e7cb12742ec29a6a69c0209d8b2e216b0))
* **deps:** update dependency oxlint to ^1.43.0 ([569e712](https://github.com/pynickle/semantic-release-minecraft/commit/569e712d180480eb0c44d3715fd181cf7abef3a2))

## [2.3.34](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.33...v2.3.34) (2026-01-27)

### 🔧 Miscellaneous Changes

* **deps:** update dependency axios to ^1.13.4 ([57e48f2](https://github.com/pynickle/semantic-release-minecraft/commit/57e48f215e22442d474d809b7b20d90b2db4b5c5))
* **deps:** update dependency oxlint to ^1.42.0 ([68fd3ab](https://github.com/pynickle/semantic-release-minecraft/commit/68fd3abc00f9699a792a012a60e4ab3df50741ad))

## [2.3.33](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.32...v2.3.33) (2026-01-27)

### 🔧 Miscellaneous Changes

* **deps:** update dependency axios to ^1.13.3 ([aa1206f](https://github.com/pynickle/semantic-release-minecraft/commit/aa1206ff9a241e9ac4d0fd7d8f3c5658f4a9ab82))
* **deps:** update dependency oxfmt to ^0.27.0 ([1b1480e](https://github.com/pynickle/semantic-release-minecraft/commit/1b1480e62ed47a49a6e524d59bf47a097cca450a))
* **deps:** update dependency pnpm to v10.28.2 ([20f0efd](https://github.com/pynickle/semantic-release-minecraft/commit/20f0efd028a5def34e6067043541f2c0cb8fafb2))

## [2.3.32](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.31...v2.3.32) (2026-01-23)

### 🔧 Miscellaneous Changes

* **deps:** update dependency @types/node to ^24.10.7 ([4a42ec3](https://github.com/pynickle/semantic-release-minecraft/commit/4a42ec3a1def838bb57f7690dd0cae0e59909999))
* **deps:** update dependency @types/node to ^24.10.9 ([c6b988b](https://github.com/pynickle/semantic-release-minecraft/commit/c6b988b4661fce633c148f74d906394ccfdde9d5))
* **deps:** update dependency lodash to ^4.17.23 ([247bee5](https://github.com/pynickle/semantic-release-minecraft/commit/247bee5eb841a638be791ffad12823bf0c77319b))
* **deps:** update dependency oxfmt to ^0.24.0 ([2d92e90](https://github.com/pynickle/semantic-release-minecraft/commit/2d92e900bff1443201ca193c6403a21a060d6292))
* **deps:** update dependency oxfmt to ^0.26.0 ([cbd7d0f](https://github.com/pynickle/semantic-release-minecraft/commit/cbd7d0f2608c0707d4affcb1c16f372c5741e3c7))
* **deps:** update dependency oxlint to ^1.39.0 ([c8a2ee8](https://github.com/pynickle/semantic-release-minecraft/commit/c8a2ee875084c7fc8ead4f2dddeca324ad008e81))
* **deps:** update dependency oxlint to ^1.41.0 ([4dab5bc](https://github.com/pynickle/semantic-release-minecraft/commit/4dab5bca37b15200aa8b942d387015eec1aa24e6))
* **deps:** update dependency pnpm to v10.28.1 ([da3796d](https://github.com/pynickle/semantic-release-minecraft/commit/da3796d6e230dd6b553477b0beb64a656d647335))

## [2.3.31](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.30...v2.3.31) (2026-01-10)

### 🔧 Miscellaneous Changes

* **deps:** update dependency @types/lodash to ^4.17.23 ([7a38d61](https://github.com/pynickle/semantic-release-minecraft/commit/7a38d61da8fbd4ed77a0c16b2b68a7e468cce76e))

## [2.3.30](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.29...v2.3.30) (2026-01-10)

### 🔧 Miscellaneous Changes

* **deps:** update dependency @types/lodash to ^4.17.22 ([5e50504](https://github.com/pynickle/semantic-release-minecraft/commit/5e505047e6ea537032895206082acb2b73c754db))

## [2.3.29](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.28...v2.3.29) (2026-01-10)

### 🔧 Miscellaneous Changes

* **deps:** update dependency @types/node to ^24.10.6 ([c17cc77](https://github.com/pynickle/semantic-release-minecraft/commit/c17cc77c9e7198f22c7aeec2acd243a9cb41b957))
* **deps:** update dependency pnpm to v10.28.0 ([b11b3b3](https://github.com/pynickle/semantic-release-minecraft/commit/b11b3b3a1ec4ceb0cddc1acec76aed2f9e4da3f4))

## [2.3.28](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.27...v2.3.28) (2026-01-06)

### 🔧 Miscellaneous Changes

* **deps:** update dependency oxfmt to ^0.23.0 ([5392101](https://github.com/pynickle/semantic-release-minecraft/commit/5392101c7d16b71bfb456e24d96766e28f3d5059))
* **deps:** update dependency oxlint to ^1.38.0 ([bc01cfe](https://github.com/pynickle/semantic-release-minecraft/commit/bc01cfebc6b00514afddbf5ddbb7dd9f1a9096e9))

## [2.3.27](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.26...v2.3.27) (2026-01-06)

### 🔧 Miscellaneous Changes

* **deps:** update dependency oxlint to ^1.37.0 ([a00f582](https://github.com/pynickle/semantic-release-minecraft/commit/a00f582e2db1f43f5baf373c1aa38f7dcb622719))

## [2.3.26](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.25...v2.3.26) (2026-01-04)

### 🔧 Miscellaneous Changes

* remove unused dependency ([580f363](https://github.com/pynickle/semantic-release-minecraft/commit/580f363ba44e682a8953fece1d92deea5acb9788))

## [2.3.25](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.24...v2.3.25) (2025-12-31)

### 🐛 Bug Fixes

* fix modrinth file id not recognized correctly ([c56f41c](https://github.com/pynickle/semantic-release-minecraft/commit/c56f41ca0b8802ccea9e0fb1c6bab443982718c8))

## [2.3.24](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.23...v2.3.24) (2025-12-31)

### 🔧 Miscellaneous Changes

* **deps:** update dependency pnpm to v10.27.0 ([13967af](https://github.com/pynickle/semantic-release-minecraft/commit/13967af7d6f422a9b7e10d252c085c0d20a66a64))

## [2.3.23](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.22...v2.3.23) (2025-12-29)

### 🔧 Miscellaneous Changes

* **deps:** update dependency oxfmt to ^0.21.0 ([fec8057](https://github.com/pynickle/semantic-release-minecraft/commit/fec8057e7393fe9c01d4ec91ebbc65596cd866bc))
* **deps:** update dependency oxlint to ^1.36.0 ([efdc9ad](https://github.com/pynickle/semantic-release-minecraft/commit/efdc9ad6039287cc2a163d8fc764025548018e2c))

## [2.3.22](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.21...v2.3.22) (2025-12-25)

### 🔧 Miscellaneous Changes

* **deps:** update dependency pnpm to v10.26.2 ([96ee5c0](https://github.com/pynickle/semantic-release-minecraft/commit/96ee5c0b0324634c5a290719bfec577276d25057))

## [2.3.21](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.20...v2.3.21) (2025-12-23)

### 🔧 Miscellaneous Changes

* **deps:** update dependency oxfmt to ^0.20.0 ([ced7340](https://github.com/pynickle/semantic-release-minecraft/commit/ced73408b8023e42a447dbe1e8859e4bea8b9c6f))
* **deps:** update dependency oxlint to ^1.35.0 ([7f02d9b](https://github.com/pynickle/semantic-release-minecraft/commit/7f02d9bb7858019cea0a8e515c8711a9a5cc5eef))

## [2.3.20](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.19...v2.3.20) (2025-12-20)

### 🔧 Miscellaneous Changes

* **deps:** update dependency oxlint to ^1.34.0 ([8ab7ba5](https://github.com/pynickle/semantic-release-minecraft/commit/8ab7ba526b34a7d233fff316059d2311a3d8408f))

## [2.3.19](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.18...v2.3.19) (2025-12-19)

### 🔧 Miscellaneous Changes

* **deps:** update dependency oxfmt to ^0.19.0 ([288f420](https://github.com/pynickle/semantic-release-minecraft/commit/288f420a565b3b2e86d895d34a6634a49540f2df))
* **deps:** update dependency pnpm to v10.26.1 ([c9df51b](https://github.com/pynickle/semantic-release-minecraft/commit/c9df51b75301ef1c23c8436f07e1df9cdb865f4d))

## [2.3.18](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.17...v2.3.18) (2025-12-17)

### 🔧 Miscellaneous Changes

* **deps:** update dependency oxlint to ^1.33.0 ([c5eb0d1](https://github.com/pynickle/semantic-release-minecraft/commit/c5eb0d152339b7adfccb5087454748fd41c047c7))
* **deps:** update dependency pnpm to v10.26.0 ([d390a79](https://github.com/pynickle/semantic-release-minecraft/commit/d390a791a4aa87f70b0051b18fc8aea4862015d0))

## [2.3.17](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.16...v2.3.17) (2025-12-17)

### 🔧 Miscellaneous Changes

* **deps:** update dependency oxfmt to ^0.18.0 ([ae61573](https://github.com/pynickle/semantic-release-minecraft/commit/ae6157360a118b63ede39d219cbeb17299c31ce0))

## [2.3.16](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.15...v2.3.16) (2025-12-15)

### 🔧 Miscellaneous Changes

* **deps:** update dependency @types/node to ^24.10.4 ([7e010cc](https://github.com/pynickle/semantic-release-minecraft/commit/7e010ccfe76a4c4a64ad98ecc42074ab4b0368cb))
* update renovate settings [skip ci] ([87bebeb](https://github.com/pynickle/semantic-release-minecraft/commit/87bebebd3701d77ba645c459e2ad9aa5c91e23f1))

## [2.3.15](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.14...v2.3.15) (2025-12-13)

### 🔧 Miscellaneous Changes

* **deps:** update dependency @semantic-release/npm to ^13.1.3 ([fd4c574](https://github.com/pynickle/semantic-release-minecraft/commit/fd4c5746f51f5dca119d14cb97a01a1f10eba000))

## [2.3.14](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.13...v2.3.14) (2025-12-12)

### 💄 Style Improvements

* remove bom ([c54d484](https://github.com/pynickle/semantic-release-minecraft/commit/c54d4846c8c5f6a58eecd4ea79152650556b5e30))

### 🔧 Miscellaneous Changes

* update renovate settings [skip ci] ([780c1d8](https://github.com/pynickle/semantic-release-minecraft/commit/780c1d84c8f641ba216d9f1ec3809acecfd788ca))

## [2.3.13](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.12...v2.3.13) (2025-12-12)

### 🔧 Miscellaneous Changes

* add repository info ([684be7a](https://github.com/pynickle/semantic-release-minecraft/commit/684be7adee7532990f7443faaa8a59b5d7d05ac4))

## [2.3.12](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.11...v2.3.12) (2025-12-12)

### 🔧 Miscellaneous Changes

* trigger release ([1223202](https://github.com/pynickle/semantic-release-minecraft/commit/1223202e2140db312b1ed743a6021d305af9575c))

## [2.3.11](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.10...v2.3.11) (2025-12-12)

### 🔧 Miscellaneous Changes

* **deps:** update dependency @types/node to v24.10.2 ([fc03021](https://github.com/pynickle/semantic-release-minecraft/commit/fc03021963eaa38994c7e16c395b69826a9c2bd5))
* **deps:** update dependency @types/node to v24.10.3 ([b0efc35](https://github.com/pynickle/semantic-release-minecraft/commit/b0efc358bcae67ef72942399ebc473e429518471))
* fix npm release ([3f7ceaa](https://github.com/pynickle/semantic-release-minecraft/commit/3f7ceaa95545f1b94e2d87e90f43edd887fff61d))

## [2.3.10](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.9...v2.3.10) (2025-12-08)

### 💄 Style Improvements

* improve code style ([0156e87](https://github.com/pynickle/semantic-release-minecraft/commit/0156e87b95fc462c8209ccef149084c44d057d94))

### 🔧 Miscellaneous Changes

* **deps:** update dependency oxfmt to ^0.17.0 ([b399718](https://github.com/pynickle/semantic-release-minecraft/commit/b3997180f4d468658114137f5e11febe7fb8afc0))
* **deps:** update dependency oxlint to v1.32.0 ([6bf8b01](https://github.com/pynickle/semantic-release-minecraft/commit/6bf8b01c305c600068dd69d922dacc2cf41eeaab))

## [2.3.9](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.8...v2.3.9) (2025-12-04)

### 🔧 Miscellaneous Changes

* update dependencies, use oxfmt and oxlint ([6b12a6d](https://github.com/pynickle/semantic-release-minecraft/commit/6b12a6da28151655c2d92bdd37e5d573f6f13673))

## [2.3.8](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.7...v2.3.8) (2025-11-20)

### 🐛 Bug Fixes

* fix curseforge error with no dependency ([bfaa35d](https://github.com/pynickle/semantic-release-minecraft/commit/bfaa35d213dc1813bbc163bdfc7f00b8d840bcba))

## [2.3.7](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.6...v2.3.7) (2025-11-20)

## [2.3.6](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.5...v2.3.6) (2025-11-20)

### 🐛 Bug Fixes

* fix incorrect header ([344feec](https://github.com/pynickle/semantic-release-minecraft/commit/344feecd426b003d4da00f70059173efc3f3e092))

## [2.3.5](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.4...v2.3.5) (2025-11-20)

### 🐛 Bug Fixes

* fix data error ([fd43254](https://github.com/pynickle/semantic-release-minecraft/commit/fd432544859f5bdb30c89729caa36ed045445219))

## [2.3.4](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.3...v2.3.4) (2025-11-20)

## [2.3.3](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.2...v2.3.3) (2025-11-20)

### 🐛 Bug Fixes

* use api.curseforge.com for prepare ([4ce575b](https://github.com/pynickle/semantic-release-minecraft/commit/4ce575b701c5418497a3040ac642250a815de088))

## [2.3.2](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.1...v2.3.2) (2025-11-18)

### 🐛 Bug Fixes

* just trigger a release ([d8cdf83](https://github.com/pynickle/semantic-release-minecraft/commit/d8cdf83f53aaf1a8ed28c924c034d853176e0a27))

### 📚 Documentation

* update document for newer version ([21514b5](https://github.com/pynickle/semantic-release-minecraft/commit/21514b59813c2fb93e5d3a00aa5c04c5dc010729))

### 🔧 Miscellaneous Changes

* add imp for conventional commit type ([4c2d277](https://github.com/pynickle/semantic-release-minecraft/commit/4c2d277d67215ae6e904390db59174e2a79c753b))
* use pnpm instead of npm ([8d00dd8](https://github.com/pynickle/semantic-release-minecraft/commit/8d00dd88c357edc211ec50799a7e1611cdcb8f70))

## [2.3.1](https://github.com/pynickle/semantic-release-minecraft/compare/v2.3.0...v2.3.1) (2025-10-22)

### 🐛 Bug Fixes

* fix incorrect json key for publishing ([ad6b973](https://github.com/pynickle/semantic-release-minecraft/commit/ad6b97381a2883c452a75cd9a49817cdb196eb19))

## [2.3.0](https://github.com/pynickle/semantic-release-minecraft/compare/v2.2.1...v2.3.0) (2025-10-22)

### ✨ Features

* add global dependency configuration ([c1d1700](https://github.com/pynickle/semantic-release-minecraft/commit/c1d17003faffe1d8754759db7a1bcfd6c5fd5ac4))

### 📚 Documentation

* add missing platform api token configuration part ([833b18d](https://github.com/pynickle/semantic-release-minecraft/commit/833b18d59f64a0e786fe6adbf3c6be133c2043ff))

## [2.2.1](https://github.com/pynickle/semantic-release-minecraft/compare/v2.2.0...v2.2.1) (2025-10-21)

### 🐛 Bug Fixes

* fix curseforge changelog can not be correctly applied ([83ca07a](https://github.com/pynickle/semantic-release-minecraft/commit/83ca07a02d3d00e78ce74c771ea6d43517815281))

### 📚 Documentation

* fix docs link error ([0fb3bac](https://github.com/pynickle/semantic-release-minecraft/commit/0fb3bac4c4c5714f9f44302ae6de9aa26d122a05))

## [2.2.0](https://github.com/pynickle/semantic-release-minecraft/compare/v2.1.0...v2.2.0) (2025-10-21)

### ✨ Features

* use full context for lodash template and optimize dependency configuration ([88c1535](https://github.com/pynickle/semantic-release-minecraft/commit/88c1535b95ab3f7bbea74d65d2ecaa72dbdef6fb))

### 📚 Documentation

* add README ([ea09462](https://github.com/pynickle/semantic-release-minecraft/commit/ea09462309985ac15aa1a02ddd3f7e11f1e7a6ff))

## [2.1.0](https://github.com/pynickle/semantic-release-minecraft/compare/v2.0.11...v2.1.0) (2025-10-21)

### ✨ Features

* make strategies type any to fit more ([6402978](https://github.com/pynickle/semantic-release-minecraft/commit/6402978194a9e7be4850cd13759353b96c83ff7e))

### 🔧 Miscellaneous Changes

* add LICENSE ([8c5de2f](https://github.com/pynickle/semantic-release-minecraft/commit/8c5de2f5ff73464eb6251316da3f822e0b10cb7c))

## [2.0.11](https://github.com/pynickle/semantic-release-minecraft/compare/v2.0.10...v2.0.11) (2025-10-21)

### 🐛 Bug Fixes

* fix publish return value error ([7903c65](https://github.com/pynickle/semantic-release-minecraft/commit/7903c65076b0dfe634a35acec455011fc4127a98))

### 🔧 Miscellaneous Changes

* change changelog language to english ([454ddd0](https://github.com/pynickle/semantic-release-minecraft/commit/454ddd0ec58d3205ed5c97b73e954304d72b59d9))

## [2.0.10](https://github.com/pynickle/semantic-release-minecraft/compare/v2.0.9...v2.0.10) (2025-10-21)

### ♻️ 代码重构

* refactor code to make better understanding and performance ([f9f12da](https://github.com/pynickle/semantic-release-minecraft/commit/f9f12daac890b238848047e316b558fbc5d59389))

### 🔧 其他更改

* change preset to conventional commits and fix missing change of refactor ([06136f4](https://github.com/pynickle/semantic-release-minecraft/commit/06136f4c29e1ab6abe7101f130e734c05051a091))
* change refactor to ref ([c93ccb7](https://github.com/pynickle/semantic-release-minecraft/commit/c93ccb761452525e4a765137acdbbdd36b4fa18e))

## [2.0.9](https://github.com/pynickle/semantic-release-minecraft/compare/v2.0.8...v2.0.9) (2025-10-20)

### 🐛 Bug 修复

* try to fix modrinth upload error ([8751372](https://github.com/pynickle/semantic-release-minecraft/commit/875137212046de59dd422d0d56b40541c8c4a0d5))

## [2.0.8](https://github.com/pynickle/semantic-release-minecraft/compare/v2.0.7...v2.0.8) (2025-10-20)

### 🐛 Bug 修复

* fix debug code ([6a50377](https://github.com/pynickle/semantic-release-minecraft/commit/6a50377d91807776d54650ed68ee3a9ffb19ba57))

## [2.0.7](https://github.com/pynickle/semantic-release-minecraft/compare/v2.0.6...v2.0.7) (2025-10-20)

### 🐛 Bug 修复

* add debug code for test ([62d7a33](https://github.com/pynickle/semantic-release-minecraft/commit/62d7a33e37a290aa4fd2b0b37d7e11f960dace8f))

## [2.0.6](https://github.com/pynickle/semantic-release-minecraft/compare/v2.0.5...v2.0.6) (2025-10-20)

### 🐛 Bug 修复

* fix error key in modrinth publishing ([95969e0](https://github.com/pynickle/semantic-release-minecraft/commit/95969e0a15263b8624e924c5e7973fa9373e4522))

## [2.0.5](https://github.com/pynickle/semantic-release-minecraft/compare/v2.0.4...v2.0.5) (2025-10-20)

### 🐛 Bug 修复

* fix changelog not applied correctly ([53317c2](https://github.com/pynickle/semantic-release-minecraft/commit/53317c2b5c3d483488b9d3decfabddea3cd0e2b9))

## [2.0.4](https://github.com/pynickle/semantic-release-minecraft/compare/v2.0.3...v2.0.4) (2025-10-20)

### 🐛 Bug 修复

* fix form data error ([44eaf76](https://github.com/pynickle/semantic-release-minecraft/commit/44eaf76c6eeedbc63ebc4d7602a68a09ed4352e1))

## [2.0.3](https://github.com/pynickle/semantic-release-minecraft/compare/v2.0.2...v2.0.3) (2025-10-20)

### 🐛 Bug 修复

* fix import error ([7d49ea7](https://github.com/pynickle/semantic-release-minecraft/commit/7d49ea7e7841f7b44a46d7009dcd9a32a23b4ba6))
* fix mod loaders are not parsed with strategy ([5f0527e](https://github.com/pynickle/semantic-release-minecraft/commit/5f0527e45729983e067cf8bd5e701ea2d5d151ee))

## [2.0.2](https://github.com/pynickle/semantic-release-minecraft/compare/v2.0.1...v2.0.2) (2025-10-20)

### 🐛 Bug 修复

* fix import error again ([58305ec](https://github.com/pynickle/semantic-release-minecraft/commit/58305ecd396bd18c48cda0f2b950944bf932ef90))

## [2.0.1](https://github.com/pynickle/semantic-release-minecraft/compare/v2.0.0...v2.0.1) (2025-10-20)

### 🐛 Bug 修复

* add missing argument for findFilesAndPrimaryFile ([443c52d](https://github.com/pynickle/semantic-release-minecraft/commit/443c52db0fd63f908b5a17a0b2161e6923337be4))
* fix incorrect glob for curseforge ([4422258](https://github.com/pynickle/semantic-release-minecraft/commit/44222580c708825a46ff3b35a8f73129997075c5))
* trigger release ([e579951](https://github.com/pynickle/semantic-release-minecraft/commit/e5799515977cb3e1bf373aedd1d5a95d27625331))

### 🔧 其他更改

* **release:** 2.0.0 [skip ci] ([b7f49a9](https://github.com/pynickle/semantic-release-minecraft/commit/b7f49a9d4da207d4d310ff47b43f19aba667e0f5))

## [2.0.0](https://github.com/pynickle/semantic-release-minecraft/compare/v1.2.1...v2.0.0) (2025-10-20)

### ⚠ BREAKING CHANGES

* test if it works

### 🐛 Bug 修复

* add missing argument for findFilesAndPrimaryFile ([443c52d](https://github.com/pynickle/semantic-release-minecraft/commit/443c52db0fd63f908b5a17a0b2161e6923337be4))
* fix import error ([a4aa6d0](https://github.com/pynickle/semantic-release-minecraft/commit/a4aa6d0159a73465da9d1dc0dab308ab8a66763d))
* fix incorrect glob for curseforge ([4422258](https://github.com/pynickle/semantic-release-minecraft/commit/44222580c708825a46ff3b35a8f73129997075c5))

### 🔧 其他更改

* add parserOpts of noteKeywords ([a4d1114](https://github.com/pynickle/semantic-release-minecraft/commit/a4d11148c048547e3829d9347797da7cd09b1e73))
* **release:** 2.0.0 [skip ci] ([201f84d](https://github.com/pynickle/semantic-release-minecraft/commit/201f84d9d5c06a1cc0c209eebfbc588bb353b732))

## [2.0.0](https://github.com/pynickle/semantic-release-minecraft/compare/v1.2.1...v2.0.0) (2025-10-20)

### ⚠ BREAKING CHANGES

* test if it works

### 🐛 Bug 修复

* fix import error ([a4aa6d0](https://github.com/pynickle/semantic-release-minecraft/commit/a4aa6d0159a73465da9d1dc0dab308ab8a66763d))

### 🔧 其他更改

* add parserOpts of noteKeywords ([a4d1114](https://github.com/pynickle/semantic-release-minecraft/commit/a4d11148c048547e3829d9347797da7cd09b1e73))

## [1.2.1](https://github.com/pynickle/semantic-release-minecraft/compare/v1.2.0...v1.2.1) (2025-10-20)

### 💄 样式优化

* add more comment for code ([f8423eb](https://github.com/pynickle/semantic-release-minecraft/commit/f8423eb0adf5ff61c86f0e2a7c733709348a1adb))

### 🔧 其他更改

* update dev dependencies version ([af5a038](https://github.com/pynickle/semantic-release-minecraft/commit/af5a038f14de657bff1cacf9b5812771199e202d))

## [1.2.0](https://github.com/pynickle/semantic-release-minecraft/compare/v1.1.3...v1.2.0) (2025-10-20)

### ✨ 功能更新

* add strategy for multiple release ([b688b0c](https://github.com/pynickle/semantic-release-minecraft/commit/b688b0cd698c63f8e3f00216cd317a2f665561eb))

## [1.1.3](https://github.com/pynickle/semantic-release-minecraft/compare/v1.1.2...v1.1.3) (2025-10-18)

### 🐛 Bug 修复

* fix argument error ([b8f2f74](https://github.com/pynickle/semantic-release-minecraft/commit/b8f2f74035081b8637f9ce4ede90dfcc013e5f9c))

## [1.1.2](https://github.com/pynickle/semantic-release-minecraft/compare/v1.1.1...v1.1.2) (2025-10-18)

### 🐛 Bug 修复

* fix error headers ([34aef70](https://github.com/pynickle/semantic-release-minecraft/commit/34aef705e4fde15aa28ca48817d04020f12861ab))

## [1.1.1](https://github.com/pynickle/semantic-release-minecraft/compare/v1.1.0...v1.1.1) (2025-10-18)

### 🐛 Bug 修复

* fix template error ([33689ba](https://github.com/pynickle/semantic-release-minecraft/commit/33689ba606199912621f950c0c5f0c6b3ea4ab17))

## [1.1.0](https://github.com/pynickle/semantic-release-minecraft/compare/v1.0.3...v1.1.0) (2025-10-18)

### ✨ 功能更新

* add env glob ([0f49320](https://github.com/pynickle/semantic-release-minecraft/commit/0f493204f00fbc960b45ff0d27c5fcddb9a65953))

### 🐛 Bug 修复

* small fix ([aed0831](https://github.com/pynickle/semantic-release-minecraft/commit/aed0831071f53f0197fa07d37cc17ec430051dae))

## [1.0.3](https://github.com/pynickle/semantic-release-minecraft/compare/v1.0.2...v1.0.3) (2025-10-18)

### 🐛 Bug 修复

* fix lodash import ([dd8dd84](https://github.com/pynickle/semantic-release-minecraft/commit/dd8dd847057d9c0a5139c012cc455b7b70a9a1e1))

## [1.0.2](https://github.com/pynickle/semantic-release-minecraft/compare/v1.0.1...v1.0.2) (2025-10-18)

### 🐛 Bug 修复

* fix some error import ([9416d21](https://github.com/pynickle/semantic-release-minecraft/commit/9416d21c434fd76c609d131620e527dc0868f8c9))

## [1.0.1](https://github.com/pynickle/semantic-release-minecraft/compare/v1.0.0...v1.0.1) (2025-10-18)

### 🐛 Bug 修复

* fix import module style ([8a67f3f](https://github.com/pynickle/semantic-release-minecraft/commit/8a67f3faa905bf52eb2b704e0c4808ce2f6b528d))

### 🔧 其他更改

* **package:** fix unchanged package lock json ([864893d](https://github.com/pynickle/semantic-release-minecraft/commit/864893da8783fee41afa7906075d984243dc1a7f))

## 1.0.0 (2025-10-18)

### ✨ 功能更新

* basic implementation ([87acefd](https://github.com/pynickle/semantic-release-minecraft/commit/87acefd71ef6e3b3ad7b5d5654894615c49a7980))

### 🔧 其他更改

* **package:** add missing dependency for semantic release ([046846b](https://github.com/pynickle/semantic-release-minecraft/commit/046846b6c4380d75c2f2cfeea74c0960a6758315))
* **workflow:** add github action ([7b0f475](https://github.com/pynickle/semantic-release-minecraft/commit/7b0f475e8aba46deeb366034259a363910ff652e))
