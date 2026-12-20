# Semantic Release Minecraft

[![NPM version](https://img.shields.io/npm/v/semantic-release-minecraft?logo=npm)](https://www.npmjs.com/package/semantic-release-minecraft)
[![NPM Downloads](https://img.shields.io/npm/dm/semantic-release-minecraft.svg)](https://www.npmjs.com/package/semantic-release-minecraft)
[![Build Status](https://img.shields.io/github/actions/workflow/status/pynickle/semantic-release-minecraft/release.yml.svg?logo=github)](https://github.com/pynickle/semantic-release-minecraft/actions/workflows/release.yml)

Automate your Minecraft project release process with deep integration into Semantic Release!

## ✨ Features

- Comprehensive configuration options with strategy-level overrides (e.g., per-loader dependencies for Architectury / multi-loader projects).
- Fail-fast preflight validation during `verifyConditions` and `verifyRelease` (works in `--dry-run` before builds, commits, or Git tags).
- Dual-platform support for CurseForge and Modrinth with automatic retry on transient errors and platform-level error isolation.
- Safe property-path templating without evaluating auto-generated release notes as templates.

## 🚀 Getting Started

Install the package via npm or bun:

```shell
npm install --save-dev semantic-release-minecraft
```

## ⚙️ Configuration

The plugin configuration is passed via semantic-release's config (e.g., `.releaserc.json`). Below is a detailed explanation of the configuration options, grouped by scope.

If you don't want to read through the full reference, jump directly to [Configuration Reference](#-configuration-reference).

---

### 🛠️ CI Secret Configuration

Configure API tokens via environment variables in your CI (e.g., GitHub Actions):

```yaml
CURSEFORGE_API_KEY: ${{ secrets.CURSEFORGE_API_KEY }}
CURSEFORGE_TOKEN: ${{ secrets.CURSEFORGE_TOKEN }}
MODRINTH_TOKEN: ${{ secrets.MODRINTH_TOKEN }}
```

CurseForge needs both secrets:

- [`CURSEFORGE_API_KEY`](https://console.curseforge.com/?#/api-keys) verifies the project and looks up game versions.
- [`CURSEFORGE_TOKEN`](https://www.curseforge.com/account/api-tokens) uploads files.

[`MODRINTH_TOKEN`](https://modrinth.com/settings/pats) is shown only once. Save it when you create it. Required scopes:

- `USER_READ` (*Read user data*): verifies that `MODRINTH_TOKEN` is valid and not expired during `verifyConditions` (before builds and Git tags).
- `VERSION_CREATE` (*Create versions*): uploads new versions during `publish`.
- `PROJECT_READ` (*Read projects*, optional): only needed if your Modrinth project is private or draft.

By default, if a platform has a configured `project_id` in `.releaserc.json` but its CI secret(s) are missing, `verifyConditions` will fail fast instead of silently skipping publishing. Set `"skip_missing_token": true` if you intentionally want missing tokens to skip that platform.

### 🌍 Global Configuration

| Field                     | Type                               | Description                                                                                 | Default                                                                                       | Example                                              |
| ------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `release_type`            | `'alpha' \| 'beta' \| 'release'`   | Release type                                                                                | `'release'`                                                                                   | `'beta'`                                             |
| `game_versions`           | `string \| string[]`               | Minecraft game versions                                                                     | `[]`                                                                                          | `['1.20.1', '1.21.1']`                               |
| `mod_loaders`             | `string \| string[]`               | Mod loaders                                                                                 | `[]`                                                                                          | `['fabric', 'forge']`                                |
| `display_name`            | `string`                           | Mod display name                                                                            | `nextRelease.name`                                                                            | `'[NeoForge 1.21.1] 1.0.0'`                          |
| `strategies`              | `Strategy[]`                       | Non-empty array of strategy objects (supports per-strategy `dependencies` & overrides).     | `[{}]`                                                                                        | `[{ 'loader': 'fabric' }, { 'loader': 'neoforge' }]` |
| `glob`                    | `string \| string[]`               | Glob patterns matching all files to upload                                                  | `['build/libs/!(*-@(dev\|sources\|javadoc)).jar', 'build/libs/*-@(dev\|sources\|javadoc).jar']` | -                                                    |
| `primary_file_glob`       | `string \| string[]`               | Glob pattern matching the primary file (required when `glob` matches multiple files)        | -                                                                                             | -                                                    |
| `dependencies`            | `DependencyConfig[]`               | Global dependency relations applied to all strategies. See sub-table below.                 | `[]`                                                                                          | -                                                    |
| `skip_missing_token`      | `boolean`                          | Skip a configured platform instead of failing if its CI token env vars are absent.          | `false`                                                                                       | `true`                                               |
| `verify_files_in_prepare` | `boolean`                          | Validate matched files during `prepare` (place plugin after build and before `@semantic-release/git`). | `false`                                                                              | `true`                                               |

#### 🕸️ Global Dependencies Sub-Configuration

| Field                   | Type                                                       | Description                            | Default | Example  |
| ----------------------- | ---------------------------------------------------------- | -------------------------------------- | ------- | -------- |
| `slug`                  | `string`                                                   | Project slug of dependency (required). | -       | `'yacl'` |
| `curseforge_project_id` | `string`                                                   | CurseForge Project ID of dependency.   | -       | -        |
| `modrinth_project_id`   | `string`                                                   | Modrinth Project ID of dependency.     | -       | -        |
| `type`                  | `'required' \| 'optional' \| 'incompatible' \| 'embedded'` | Dependency type (required).            | -       | `'embedded'` |

### ⚙️ Strategy & Safe Template Configuration

When using `strategies`, each strategy is validated and published once. Both `${ path }` and `<%= path %>` property-path interpolations are supported across string/string-array configuration fields (using values from your strategy merged over the semantic-release [context](https://github.com/semantic-release/semantic-release/blob/master/docs/developer-guide/plugin.md#context)):

```json
{
  "loader": "fabric",
  "name": "Fabric",
  "dependencies": [
    {
      "slug": "fabric-api",
      "type": "required"
    }
  ]
}
```

For example, `display_name: '[${ name } 1.21.1] ${ nextRelease.version }'` renders to `[Fabric 1.21.1] 1.0.0`.

- Strategy-level `dependencies` are **appended** to global `dependencies`.
- Strategy-level `curseforge` / `modrinth` objects override the corresponding platform fields for that strategy.
- Auto-generated `nextRelease.notes` is sent **verbatim** (never evaluated as a template), so commit messages containing `${...}` will never break releases.

### 🔨 CurseForge Configuration

Configure under the `curseforge` object. Requires `project_id` to enable.

| Field                          | Type                             | Description                                                 | Default             | Example                           |
| ------------------------------ | -------------------------------- | ----------------------------------------------------------- | ------------------- | --------------------------------- |
| `project_id`                   | `string`                         | CurseForge project ID (required). Get from project website. | -                   | `'1250626'`                       |
| `game_versions`                | `string \| string[]`             | CurseForge-specific game versions (supports templates).     | Global              | `['1.21.9', '1.21.10']`           |
| `java_versions`                | `number \| number[]`             | Supported Java versions (positive integers).                | `[]`                | `21`                              |
| `environments`                 | `string \| string[]`             | Release environments (e.g., `client`, `server`).            | `[]`                | `'client'`                        |
| `game_versions_for_plugins`    | `string \| string[]`             | Game versions primarily used for Bukkit plugins.            | `[]`                | `'1.20'`                          |
| `game_versions_for_addon`      | `string \| string[]`             | Game versions for add-ons.                                  | `[]`                | `'1.21'`                          |
| `mod_loaders`                  | `string \| string[]`             | CurseForge-specific loaders.                                | Global              | `'fabric'`                        |
| `changelog`                    | `string`                         | Custom changelog template.                                  | `nextRelease.notes` | `'Custom changes for v1.0.0'`     |
| `changelog_type`               | `'text' \| 'html' \| 'markdown'` | Changelog format.                                           | `'markdown'`        | `'html'`                          |
| `display_name`                 | `string`                         | CurseForge-specific display name.                           | Global              | `'Iris 1.9.6 for Fabric 1.21.10'` |
| `is_marked_for_manual_release` | `boolean`                        | Mark release as manual so you can choose when to release.   | `false`             | `true`                            |
| `relations`                    | `CurseForgeRelationConfig[]`     | Dependency relations (overrides global `dependencies`).     | Global              | -                                 |
| `glob`                         | `string \| string[]`             | CurseForge-specific file glob.                              | Global              | -                                 |
| `primary_file_glob`            | `string \| string[]`             | CurseForge-specific primary file glob.                      | Global              | -                                 |

#### 🧩 CurseForge Relations Sub-Configuration

| Field        | Type                                                                                            | Description                    | Default | Example                |
| ------------ | ----------------------------------------------------------------------------------------------- | ------------------------------ | ------- | ---------------------- |
| `slug`       | `string`                                                                                        | Slug of dependency (required). | -       | `'architectury-api'`   |
| `project_id` | `string`                                                                                        | Project ID of dependency.      | -       | `'419699'`             |
| `type`       | `'embeddedLibrary' \| 'incompatible' \| 'optionalDependency' \| 'requiredDependency' \| 'tool'` | Dependency type (required).    | -       | `'requiredDependency'` |

### ⚡ Modrinth Configuration

Configure under the `modrinth` object. Requires `project_id` to enable.

| Field               | Type                                                                          | Description                                                | Default               | Example                  |
| ------------------- | ----------------------------------------------------------------------------- | ---------------------------------------------------------- | --------------------- | ------------------------ |
| `project_id`        | `string`                                                                      | Modrinth project ID (required). Copy from project website. | -                     | `'uWsLN21d'`             |
| `version_number`    | `string`                                                                      | Custom version number.                                     | `nextRelease.version` | `'1.0.0+fabric'`         |
| `display_name`      | `string`                                                                      | Modrinth-specific display name.                            | Global                | `'3.14.1_Fabric_1.21.1'` |
| `game_versions`     | `string \| string[]`                                                          | Modrinth-specific game versions.                           | Global                | `'1.21.4'`               |
| `mod_loaders`       | `string \| string[]`                                                          | Modrinth-specific loaders.                                 | Global                | `'quilt'`                |
| `environment`       | `ModrinthEnvironment`                                                         | Supported environment for this version.                    | -                     | `'client_and_server'`    |
| `changelog`         | `string`                                                                      | Custom changelog template.                                 | `nextRelease.notes`   | `'See full changelog'`   |
| `dependencies`      | `ModrinthDependencyConfig[]`                                                  | Dependency relations (overrides global `dependencies`).    | Global                | -                        |
| `featured`          | `boolean`                                                                     | Mark as featured version.                                  | `false`               | `true`                   |
| `status`            | `'listed' \| 'archived' \| 'draft' \| 'unlisted' \| 'scheduled' \| 'unknown'` | Version visibility status.                                 | `'listed'`            | `'draft'`                |
| `requested_status`  | `'listed' \| 'archived' \| 'draft' \| 'unlisted'`                             | Requested status (for moderation).                         | `'listed'`            | `'unlisted'`             |
| `glob`              | `string \| string[]`                                                          | Modrinth-specific file glob.                               | Global                | -                        |
| `primary_file_glob` | `string \| string[]`                                                          | Modrinth-specific primary file glob.                       | Global                | -                        |

See [Modrinth's environment documentation](https://modrinth.com/news/article/new-environments/#new-system)
for supported `ModrinthEnvironment` values.

#### 🔗 Modrinth Dependencies Sub-Configuration

| Field             | Type                                                       | Description                                                                           | Default | Example      |
| ----------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------- | ------------ |
| `version_id`      | `string`                                                   | Specific version ID of dependency.                                                    | -       | `'e0mxOOIE'` |
| `project_id`      | `string`                                                   | Project ID of dependency.                                                             | -       | `'mOgUt4GM'` |
| `file_name`       | `string`                                                   | File name of the dependency, mainly for displaying external dependencies in modpacks. | -       | -            |
| `dependency_type` | `'required' \| 'optional' \| 'incompatible' \| 'embedded'` | Dependency type (required).                                                           | -       | `'optional'` |

## 🛡️ Recommended Plugin Ordering & Error Handling

In `semantic-release`, `@semantic-release/git` commits and pushes during `prepare`, and `semantic-release` pushes the Git tag **before** running `publish`. To fail as early as possible and avoid pushing commits/tags when artifacts are missing:

1. Place `@semantic-release/exec` (your Gradle build) **before** `semantic-release-minecraft`.
2. Enable `"verify_files_in_prepare": true` on `semantic-release-minecraft`.
3. Place `@semantic-release/changelog` and `@semantic-release/git` **after** `semantic-release-minecraft`.

With this order:
- `verifyConditions` and `verifyRelease` validate config, tokens, projects, templates, dependency slugs, and game versions/loaders **before** Gradle builds (and in `--dry-run`).
- `prepare` builds the jars, verifies all strategy files exist, and only then commits/pushes `CHANGELOG.md` and tags the release.
- `publish` isolates CurseForge and Modrinth errors so a failure on one platform never blocks the other, and logs a full recovery summary on partial failure.

## 🗂️ Configuration Reference

The following is an example configuration for an Architectury multi-loader project (also see [Better Client](https://github.com/pynickle/Better-Client)):

```json
{
  "plugins": [
    "@semantic-release/commit-analyzer",
    "@semantic-release/release-notes-generator",
    [
      "@semantic-release/exec",
      {
        "prepareCmd": "./gradlew :fabric:build :neoforge:build -Pmod_version=${nextRelease.version}"
      }
    ],
    [
      "semantic-release-minecraft",
      {
        "game_versions": "1.21.1",
        "mod_loaders": "${ loader }",
        "display_name": "[${ name } 1.21.1] ${ nextRelease.version }",
        "glob": "${ loader }/build/libs/better_client-${ nextRelease.version }.jar",
        "verify_files_in_prepare": true,
        "dependencies": [
          {
            "slug": "yacl",
            "type": "optional"
          }
        ],
        "strategies": [
          {
            "loader": "fabric",
            "name": "Fabric",
            "dependencies": [
              {
                "slug": "fabric-api",
                "type": "required"
              }
            ]
          },
          {
            "loader": "neoforge",
            "name": "NeoForge"
          }
        ],
        "curseforge": {
          "project_id": "1250626",
          "java_versions": 21,
          "environments": "client"
        },
        "modrinth": {
          "project_id": "uWsLN21d",
          "environment": "client_only",
          "version_number": "${ nextRelease.version }+${ loader }"
        }
      }
    ],
    "@semantic-release/changelog",
    [
      "@semantic-release/git",
      {
        "assets": ["CHANGELOG.md"],
        "message": "chore(release): ${nextRelease.version} [skip ci]\n\n${nextRelease.notes}"
      }
    ]
  ]
}
```
