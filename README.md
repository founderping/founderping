# FounderPing Devkit

One-click **FounderPing** integration for AI coding agents. FounderPing lets you talk
with your users right inside your product — yourself when you're online, through an
AI stand-in when you're not — and turns those conversations into structured product
insight. This repo builds the two release artifacts an agent uses to wire FounderPing
into *your* project:

- a **skill** tarball (`skill.tar.gz`) — the agent playbook plus the product guide
  and API reference, fully self-contained, and
- the **`founderping` CLI** — a single static binary that holds your access key and
  forwards authenticated calls to the FounderPing API.

Website: **https://founderping.app**

## Install (paste this to your coding agent)

You don't clone this repo. In your own project, paste the prompt below into Claude
Code / Codex / Cursor:

> Add FounderPing to this project. Download its skill bundle
> — `https://github.com/founderping/founderping/releases/latest/download/skill.tar.gz` —
> unpack it into a folder here (e.g. `founderping-skill/`), then open `SKILL.md` inside and
> follow it.

That's the whole bootstrap. `SKILL.md` drives the rest — CLI download, sign-in,
project setup, widget install, topic design, and reading feedback back.

## What's in this repo

- [`skill/`](skill/) — source of the published skill: `SKILL.md` (authored) plus
  `doc/`, the product guide, web, Android and iOS integration guides and API
  reference (synced from the main product docs). Shipped as `skill.tar.gz`.
- [`cli/`](cli/) — the `founderping` CLI (Go). Shipped as per-platform binaries. See
  [`cli/README.md`](cli/README.md).
- [`android/`](android/) — the Android library, published to Maven Central as
  `app.founderping:widget`. See [`android/README.md`](android/README.md).
- [`ios/`](ios/) — the iOS Swift package, `FounderPing`, which Swift Package Manager
  fetches straight from this repository; `Package.swift` sits at the root because
  that is the only place it looks. See [`ios/README.md`](ios/README.md).
- [`react-native/`](react-native/) — the `@founderping/react-native` npm package
  wrapping the native Android and iOS SDKs for Bare React Native and Expo Dev
  Builds / EAS Build (via an Expo config plugin). See
  [`react-native/README.md`](react-native/README.md).

## Releases

All FounderPing SDKs share one unified SemVer tag (`vX.Y.Z`):

1. From the main repository, run `fp release_devkit X.Y.Z` (or bump
   `react-native/package.json` to `X.Y.Z`, run `fp sync_assets`, commit, tag
   `vX.Y.Z`, and push).
2. Pushing `vX.Y.Z` triggers [`.github/workflows/release.yml`](.github/workflows/release.yml):
   - **`verify`** — checks `react-native/package.json` matches `X.Y.Z`, verifies
     `react-native/ios/Core` has no drift, builds & tests React Native, and runs
     Android unit tests and lint.
   - **`github-release`** — runs `make dist` and attaches the CLI binaries,
     tarballs, and `skill.tar.gz` to the GitHub Release; Swift Package Manager
     also resolves iOS directly from this git tag.
   - **`publish-android`** — runs `android/publish.sh --yes` inside the `release`
     GitHub Environment to build, GPG-sign, upload, and wait until
     `app.founderping:widget:X.Y.Z` is live on `repo1.maven.org`.
   - **`publish-npm`** (`needs: [publish-android]`) — publishes
     `@founderping/react-native@X.Y.Z` to npm with `--provenance` once the
     matching Android artifact is live on Maven Central.

Required GitHub `release` Environment secrets for automation:
`MAVEN_CENTRAL_USERNAME`, `MAVEN_CENTRAL_PASSWORD`, `SIGNING_KEY`,
`SIGNING_KEY_PASSWORD`, and either npm Trusted Publishing (OIDC) or `NPM_TOKEN`.
Adding a required reviewer to the `release` Environment adds a one-click manual
approval gate before Maven Central and npm publish.

## License

[MIT](LICENSE)
