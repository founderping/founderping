# FounderPing for Android

[![Maven Central](https://img.shields.io/maven-central/v/app.founderping/widget)](https://central.sonatype.com/artifact/app.founderping/widget)

The FounderPing feedback widget inside your Android app: the same widget that
runs on the web, in a transparent WebView over each of your activities. It
depends on nothing but the Android framework and the Kotlin standard library.

Adding it to your app, every call, and what to check when something goes wrong
are in the [Android integration guide](../skill/doc/android.md), also published
at <https://founderping.app/doc/android.md>. The short version, with `VERSION`
the latest release, shown in the badge above:

```kotlin
// app/build.gradle.kts
implementation("app.founderping:widget:VERSION")
```

That fetches it prebuilt from Maven Central. To compile it from this
repository's source along with your app instead, see
[§4.4 of the guide](../skill/doc/android.md#44-building-from-source).

```xml
<!-- AndroidManifest.xml, inside <application>: the library starts itself from this -->
<meta-data android:name="app.founderping.PROJECT_KEY" android:value="pk_…" />
```

```kotlin
// Then, wherever the moment happens:
FounderPing.mount("post_checkout")
```

How each part works, and why, is written up in the source, file by file.

## Building

```
./gradlew :founderping:assembleRelease :founderping:test
./gradlew :founderping:publishToMavenLocal   # as 0.0.0-dev, to consume it from another build
```

Needs JDK 17 and an Android SDK with API 34.

On an arm64 Linux host, add `-Pandroid.aapt2FromMavenOverride=/usr/bin/aapt2`
(from Debian/Ubuntu's `aapt` package). Google publishes `aapt2` for x86-64 only,
so without this every resource task fails with an exec format error.

## Publishing

`./publish.sh` tests, builds and signs the library, then uploads it to Maven
Central as `app.founderping:widget`, at the version of the release tag HEAD is
on: `vX.Y.Z` publishes `X.Y.Z`. That tag is the iOS, CLI, and React Native
release as well (see [Releases](../README.md#releases)), so tag and push first;
the script refuses a commit with no tag, a tree with uncommitted changes, and a
tag not yet on GitHub.

- **Local interactive mode (`./publish.sh`)**: reads `publish.env` and
  `signing-key.asc` (both gitignored) and asks before publishing in Central Portal.
- **CI mode (`./publish.sh --yes`)**: triggered automatically by
  `.github/workflows/release.yml` using GitHub Environment Secrets
  (`MAVEN_CENTRAL_USERNAME`, `MAVEN_CENTRAL_PASSWORD`, `SIGNING_KEY`,
  `SIGNING_KEY_PASSWORD`), skips the prompt, skips upload if the POM is already
  on `repo1.maven.org`, and waits until Maven Central CDN serves the new POM.
