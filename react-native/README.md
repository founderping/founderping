# `@founderping/react-native`

Official React Native and Expo (Development Build / EAS Build) wrapper around the native FounderPing iOS (Swift) and Android (Kotlin) SDKs.

## Compatibility

- React Native `>= 0.73` (supports both New Architecture / TurboModules and Legacy NativeModules)
- iOS deployment target `15.1+` (widget UI renders on iOS 17+; safe no-op on iOS 15–16)
- Android `minSdk 24+`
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

`FounderPing.start()` runs automatically on iOS app launch via CocoaPods module initialization, and Android initializes automatically via AndroidX Startup, so neither requires changes to `AppDelegate` or `MainApplication`.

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

// Hide active overlay or clear device data on sign-out
FounderPing.hide();
FounderPing.deleteData();
```
