# `@founderping/react-native`

Official React Native and Expo (Development Build / EAS Build) wrapper around the native FounderPing iOS (Swift) and Android (Kotlin) SDKs.

## Compatibility

- React Native `>= 0.74` (supports both New Architecture / TurboModules and Legacy NativeModules)
- iOS deployment target `15.0+` (widget UI renders on iOS 17+; safe no-op on iOS 15–16)
- Android `minSdk 24+` (widget UI renders on Android 8.0 / API 26+; safe no-op on API 24–25)
- Expo SDK `52+` via the bundled config plugin (`expo prebuild` / `eas build` — Expo Go is not supported because it cannot bundle custom native code)

## Installation

```sh
npm install @founderping/react-native
```

### Expo

Add `@founderping/react-native` to your `app.json` or `app.config.js`:

```json
{
  "expo": {
    "plugins": [
      [
        "@founderping/react-native",
        {
          "projectKey": "pk_your_project_key"
        }
      ]
    ]
  }
}
```

Optional plugin options:

- `microphonePermission`: custom iOS `NSMicrophoneUsageDescription` copy, or `false` to omit microphone permission entries (`NSMicrophoneUsageDescription` on iOS and `RECORD_AUDIO` on Android).

Then generate native projects or build with EAS / Expo dev client:

```sh
npx expo prebuild
npx expo run:ios
# or
npx expo run:android
```

### Bare React Native

1. Install pods on iOS:

```sh
cd ios && pod install
```

2. Add your FounderPing project key natively:
   - **iOS (`Info.plist`)**: add `FounderPingProjectKey` (`String` = `pk_...`) and optionally `NSMicrophoneUsageDescription` for voice feedback.
   - **Android (`AndroidManifest.xml`)**: add `<meta-data android:name="app.founderping.PROJECT_KEY" android:value="pk_..." />` inside `<application>`, and `<uses-permission android:name="android.permission.RECORD_AUDIO" />` if voice feedback is desired.

`FounderPing.start()` runs automatically on iOS app launch via CocoaPods module initialization, and Android initializes automatically via a bundled `ContentProvider`, so neither requires changes to `AppDelegate` or `MainApplication`.

## Usage

```ts
import FounderPing from "@founderping/react-native";

// Check whether the native module is linked (false in Expo Go)
if (FounderPing.isAvailable()) {
  FounderPing.setUser("user_123");
  FounderPing.goLive();
}

// Notify on meaningful moments when live
FounderPing.notifyIfLive("checkout_abandoned", {
  note: "Stopped on shipping step",
  quietMs: 60000,
});

// Ask directly at a named touchpoint
FounderPing.mount("onboarding_v2");

// Hide the active overlay without starting a quiet period
FounderPing.hide();

// On sign-out, drop back to an anonymous session
FounderPing.setUser(null);

// In your account-deletion flow only (erases server + device data)
FounderPing.deleteData();
```

For dev/staging testing, `FounderPing.useHostedPageForTesting(url)` points the SDK at a non-production hosted page and reloads active overlays in place on both iOS and Android (leave uncalled in production).

## Publishing

`@founderping/react-native` is released automatically in lockstep with iOS and Android whenever a `vX.Y.Z` tag is pushed to the `founderping` repository (`.github/workflows/release.yml`): CI verifies `package.json` matches `X.Y.Z`, waits until `app.founderping:widget:X.Y.Z` is live on Maven Central, and then runs `npm publish --provenance --access public`.

To run a manual release check or publish fallback locally:

```sh
npm run sync:ios && npm run build && npm test
npm pack --dry-run
npm publish --access public
```
