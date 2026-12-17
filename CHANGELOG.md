# Changelog

## [1.9.1](https://github.com/immich-app/restic-wrapper-ts/compare/restic-wrapper-v1.9.0...restic-wrapper-v1.9.1) (2026-12-17)


### Bug Fixes

* **backup:** accept restic 0.20's excluded_item and skip unknown messages ([#75](https://github.com/immich-app/restic-wrapper-ts/issues/75)) ([e67bbb5](https://github.com/immich-app/restic-wrapper-ts/commit/e67bbb5d444ed7dfbc9d20181ff379803ca3427d))

## [1.9.0](https://github.com/immich-app/restic-wrapper-ts/compare/restic-wrapper-v1.8.0...restic-wrapper-v1.9.0) (2026-11-16)


### Features

* typed obj arg for --iexclude-scoped-glob ([#58](https://github.com/immich-app/restic-wrapper-ts/issues/58)) ([6941aa7](https://github.com/immich-app/restic-wrapper-ts/commit/6941aa7a84a018d5fd51f9e427f00949f844928f))

## [1.8.0](https://github.com/immich-app/restic-wrapper-ts/compare/restic-wrapper-v1.7.0...restic-wrapper-v1.8.0) (2026-11-16)


### Features

* futo-org/restic feature helper ([#51](https://github.com/immich-app/restic-wrapper-ts/issues/51)) ([53734f3](https://github.com/immich-app/restic-wrapper-ts/commit/53734f388d8c9f2ca7279b131a135a648cd12c9b))


### Bug Fixes

* accept inodes above Number.MAX_SAFE_INTEGER in ls and find ([#56](https://github.com/immich-app/restic-wrapper-ts/issues/56)) ([0487309](https://github.com/immich-app/restic-wrapper-ts/commit/0487309697dcd9578610053c4b1e7c6380045159)), closes [#49](https://github.com/immich-app/restic-wrapper-ts/issues/49)
* reject the command when a jsonlines line fails validation ([#53](https://github.com/immich-app/restic-wrapper-ts/issues/53)) ([a23fc46](https://github.com/immich-app/restic-wrapper-ts/commit/a23fc46062b44f3c6b66da062f49fe3664f64418)), closes [#50](https://github.com/immich-app/restic-wrapper-ts/issues/50)

## [1.7.0](https://github.com/immich-app/restic-wrapper-ts/compare/restic-wrapper-v1.6.0...restic-wrapper-v1.7.0) (2026-10-27)


### Features

* accept --walk-concurrency for backup ([#46](https://github.com/immich-app/restic-wrapper-ts/issues/46)) ([7e89110](https://github.com/immich-app/restic-wrapper-ts/commit/7e89110aad362f8f91e7924e91ba5c203cd22078))

## [1.6.0](https://github.com/immich-app/restic-wrapper-ts/compare/restic-wrapper-v1.5.0...restic-wrapper-v1.6.0) (2026-10-27)


### Features

* accept a verbosity level for --verbose ([#43](https://github.com/immich-app/restic-wrapper-ts/issues/43)) ([209761b](https://github.com/immich-app/restic-wrapper-ts/commit/209761b49f6087a462a5a241d2b8c61a30a62c8a))

## [1.5.0](https://github.com/immich-app/restic-wrapper-ts/compare/restic-wrapper-v1.4.2...restic-wrapper-v1.5.0) (2026-10-19)


### Features

* export message types ([#40](https://github.com/immich-app/restic-wrapper-ts/issues/40)) ([d002d27](https://github.com/immich-app/restic-wrapper-ts/commit/d002d27d575df7046384e480ba0f0265d3ceb99e))

## [1.4.2](https://github.com/immich-app/restic-wrapper-ts/compare/restic-wrapper-v1.4.1...restic-wrapper-v1.4.2) (2026-09-14)


### Bug Fixes

* exported file names for ESM ([#36](https://github.com/immich-app/restic-wrapper-ts/issues/36)) ([afa7488](https://github.com/immich-app/restic-wrapper-ts/commit/afa7488b17b452709cdbc9725fcfd05f083c79e8))
* update mise & tools ([#39](https://github.com/immich-app/restic-wrapper-ts/issues/39)) ([a47624b](https://github.com/immich-app/restic-wrapper-ts/commit/a47624b08dc084db464b1273bfc88c7739a5f6ad))

## [1.4.1](https://github.com/immich-app/restic-wrapper-ts/compare/restic-wrapper-v1.4.0...restic-wrapper-v1.4.1) (2026-09-10)


### Bug Fixes

* zod 4.4.3 - explicit defaults for coerce.boolean ([#34](https://github.com/immich-app/restic-wrapper-ts/issues/34)) ([b20a5e3](https://github.com/immich-app/restic-wrapper-ts/commit/b20a5e3aa4ea982fbd805a855f921a8fd87da565))

## [1.4.0](https://github.com/immich-app/restic-wrapper-ts/compare/restic-wrapper-v1.3.1...restic-wrapper-v1.4.0) (2026-08-13)


### Features

* restic 0.19.1 support ([#32](https://github.com/immich-app/restic-wrapper-ts/issues/32)) ([9c31967](https://github.com/immich-app/restic-wrapper-ts/commit/9c319671a5dd0865c1a02729eead4936776ef54d))

## [1.3.1](https://github.com/immich-app/restic-wrapper-ts/compare/restic-wrapper-v1.3.0...restic-wrapper-v1.3.1) (2026-07-27)


### Bug Fixes

* include positional argument for snapshots command ([#28](https://github.com/immich-app/restic-wrapper-ts/issues/28)) ([e2f98b7](https://github.com/immich-app/restic-wrapper-ts/commit/e2f98b769613afa9325eb38dff9f74edf2eabbf8))

## [1.3.0](https://github.com/immich-app/restic-wrapper-ts/compare/restic-wrapper-v1.2.1...restic-wrapper-v1.3.0) (2026-06-15)


### Features

* restic 0.19.0 support ([#26](https://github.com/immich-app/restic-wrapper-ts/issues/26)) ([5723523](https://github.com/immich-app/restic-wrapper-ts/commit/5723523148c7e91d16caabe5963ac7224cb5b86a))


### Bug Fixes

* don't mask real errors with JSON parse error ([#25](https://github.com/immich-app/restic-wrapper-ts/issues/25)) ([24d4714](https://github.com/immich-app/restic-wrapper-ts/commit/24d4714be7ca3967dae3aad4b4bf1f4707f615f2))
* various things (typing for `unlock`, prune output in forget) ([#20](https://github.com/immich-app/restic-wrapper-ts/issues/20)) ([9341d6e](https://github.com/immich-app/restic-wrapper-ts/commit/9341d6ee3bc0e2d24d45cfcc575643256bbc6682))

## [1.2.1](https://github.com/immich-app/restic-wrapper-ts/compare/restic-wrapper-v1.2.0...restic-wrapper-v1.2.1) (2026-05-12)


### Bug Fixes

* missing nullable on  `forgetMessage` fields ([#18](https://github.com/immich-app/restic-wrapper-ts/issues/18)) ([4be4fff](https://github.com/immich-app/restic-wrapper-ts/commit/4be4fffe368cd42f1bca1d0f402e21a5c4857757))

## [1.2.0](https://github.com/immich-app/restic-wrapper-ts/compare/restic-wrapper-v1.1.2...restic-wrapper-v1.2.0) (2026-04-20)


### Features

* abort signals ([#16](https://github.com/immich-app/restic-wrapper-ts/issues/16)) ([3bdb4de](https://github.com/immich-app/restic-wrapper-ts/commit/3bdb4de96070d735835e9b38bef974e8dfe9de6e))

## [1.1.2](https://github.com/immich-app/restic-wrapper-ts/compare/restic-wrapper-v1.1.1...restic-wrapper-v1.1.2) (2026-04-02)


### Bug Fixes

* more optional schema fields ([#14](https://github.com/immich-app/restic-wrapper-ts/issues/14)) ([c19f5cd](https://github.com/immich-app/restic-wrapper-ts/commit/c19f5cdc107014726fd37d0f28060c9eaaf1504a))

## [1.1.1](https://github.com/immich-app/restic-wrapper-ts/compare/restic-wrapper-v1.1.0...restic-wrapper-v1.1.1) (2026-02-12)


### Bug Fixes

* provide commonjs build ([#8](https://github.com/immich-app/restic-wrapper-ts/issues/8)) ([85188b4](https://github.com/immich-app/restic-wrapper-ts/commit/85188b4955d27ae3c3dd4859003a5658738ec67d))

## [1.1.0](https://github.com/immich-app/restic-wrapper-ts/compare/restic-wrapper-v1.0.0...restic-wrapper-v1.1.0) (2026-01-21)


### Features

* add support for remaining 14 commands ([#5](https://github.com/immich-app/restic-wrapper-ts/issues/5)) ([15d81d0](https://github.com/immich-app/restic-wrapper-ts/commit/15d81d0a4cd1f5f4584273a71e97c0058e8eaab6))

## 1.0.0 (2026-01-19)


### Features

* initial commit ([#1](https://github.com/immich-app/restic-wrapper-ts/issues/1)) ([ee78103](https://github.com/immich-app/restic-wrapper-ts/commit/ee781038d9486d3d46c0cf9680c33e8ad802d0f8))
