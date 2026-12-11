# FounderPing for React Native & Expo — integration guide

## 1. Quick start

### 1.1 Install the package

`@founderping/react-native` wraps the native iOS (Swift) and Android (Kotlin)
widget SDKs for React Native (`>= 0.74`, New Architecture and Legacy) and Expo
(SDK `52+`). It supports iOS `15.0+` (renders on iOS `17+`; safe no-op below)
and Android `minSdk 24+` (renders on Android 8.0 / API `26+`; safe no-op below).

```sh
npm install @founderping/react-native
```

> **Expo requires a Development Build or EAS Build.** Expo Go cannot load custom
> native modules, so opening your app in Expo Go makes `FounderPing.isAvailable()`
> return `false` and turns all widget calls into safe no-ops. Build a custom dev
> client (`npx expo run:ios` / `npx expo run:android`, or `eas build --profile
> development`) after configuring the plugin.

#### Option A: Expo (managed / prebuild workflow)

Add `@founderping/react-native` to `plugins` in `app.json` or `app.config.js`:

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

Then regenerate and run your native app:

```sh
npx expo prebuild
npx expo run:ios
# or
npx expo run:android
```

The config plugin automatically writes `FounderPingProjectKey` (and microphone
permission copy) to `Info.plist`, and writes `app.founderping.PROJECT_KEY` (and
`RECORD_AUDIO` permission) to `AndroidManifest.xml`.

#### Option B: Bare React Native

1. Install iOS pods:

```sh
cd ios && pod install
```

2. Add your project key natively on both platforms:
   - **iOS** (`ios/<YourApp>/Info.plist`):
     ```xml
     <key>FounderPingProjectKey</key>
     <string>pk_your_project_key</string>
     ```
   - **Android** (`android/app/src/main/AndroidManifest.xml`, inside `<application>`):
     ```xml
     <meta-data
         android:name="app.founderping.PROJECT_KEY"
         android:value="pk_your_project_key" />
     ```

You do **not** need to edit `AppDelegate` or `MainApplication` on either workflow:
the native modules initialize automatically at launch, lay the overlay above your
navigation stack, and put users on Live (showing the sticky button once **Default
Touchpoint** is turned on under Dashboard → **Stand-in**).

> **Add your iOS bundle ID and Android package name before you test.**
> FounderPing rejects native requests until your identifiers appear under
> **Settings → Project → Allowed iOS Apps** and **Allowed Android Apps**, and an
> empty list is the usual reason a fresh install never appears. Details in §4.

### 1.2 Live — be there in person

**Live** shows you who is in your product right now so you can talk to them
yourself. Visitors appear on their own after about ten seconds of real
attention, or as soon as they write to your Stand-in, and you are told about
both; `goLive()` is that same step on your say-so, and `notifyIfLive()` is
what tells you about it.

```ts
import FounderPing from "@founderping/react-native";

// Reachable for the whole session — goLive() sticks across navigations.
FounderPing.goLive();
```

Going live is silent, and by design: it means you *can* reach someone, not that
you have been told about them. Pair the two calls at the moments that matter:

```ts
// A checkout that just broke is worth being around for.
if (payment.status === "failed") {
  FounderPing.goLive();
  FounderPing.notifyIfLive("checkout_failed", { note: "3rd attempt" });
}
```

You get a card on the Dashboard, plus Slack or Discord if the project connected
either. The event name is the unit of quiet: the same name rings again only
once it has gone 15 minutes without coming up, so a visitor bouncing back and
forth costs you one notification rather than twenty, however long they keep at
it. Anything your code can notice can reach you —
`pricing_viewed`, `trial_expiring`, `export_failed` — so pick the two or
three where showing up in person changes the outcome.

On the Live page, a React Native user's location shows the underlying native
host controller (`MainActivity` on Android, `UIViewController` on iOS). Moves
inside React Navigation or Expo Router stay inside that single native screen, so
pair transitions with `notifyIfLive()` where screen context helps.

If you'd rather choose *everyone* who becomes reachable, turn **Automatic
go-live** and **Go live when they write** off under **Live → Live settings**;
then `goLive()` is the only way anyone appears.

### 1.3 Stand-in — let the AI ask

**Stand-in** is the other half: your AI holds the conversation when you can't.
You mark the moments; the Dashboard decides what gets asked there.

```tsx
import { useEffect } from "react";
import { Pressable, Text } from "react-native";
import FounderPing from "@founderping/react-native";

export function HomeScreen() {
  useEffect(() => {
    FounderPing.mount("home_landing");
  }, []);

  return (
    <Pressable onPress={() => FounderPing.mount("feedback_button")}>
      <Text>Share feedback</Text>
    </Pressable>
  );
}
```

`mount()` says *"this moment happened"*, not *"open a dialog"* — see §2. A name
that isn't a switched-on Touchpoint in the Dashboard does nothing but say so in
the page's console, so you can place hooks before configuring anything.

Worth doing once, early: walk your product and `mount()` every moment you might
ever want feedback from — checkout complete, onboarding milestones, error
states, feature discovery. You don't have to bind a Topic to each one on day
one. What you get is a stable map of moments that anyone can wire up from the
Dashboard afterwards, without a release.

### 1.4 Identify your users

Optional, and worth it. Without this every visit is a separate anonymous
session; with it, someone's visits and devices collapse into one **User**.

```ts
FounderPing.setUser(currentUser.id); // after login
FounderPing.setUser(null);           // on logout
```

---

## 2. How the widget works

The widget runs the native iOS (Swift) and Android (Kotlin) SDKs underneath,
laying a transparent pass-through WebView over your React Native root view.
Touches the widget isn't using pass straight through, so your lists, buttons,
and gestures stay responsive while the panel is open, and any links inside it
open in the device's system browser.

Because it sits above navigation stacks on iOS and Android:

- On **iOS**, native modals/alerts may open behind the widget; call `FounderPing.hide()`
  first if a custom modal should appear on top.
- On **Android**, the system back button navigates your React Navigation stack
  while leaving an open overlay up.
- In **Expo Go** (where custom native modules aren't linked), `FounderPing.isAvailable()`
  returns `false` and all calls are safe no-ops with a single console warning.

On load it fetches your project's Topics and Touchpoint bindings once and caches
them, so every decision afterwards is instant and needs no server round-trip.
The cache refreshes on its own, which is why Dashboard edits roll out without a
release.

**Your code names moments; the Dashboard decides what happens at them.** That
split is the whole design. `mount("post_checkout")` raises a *candidate* — which
Topic fires there, under which conditions, and whether anything appears at all
is configuration, not code. So you place the calls once and retarget questions
forever after without touching your code.

Which means a `mount()` may open its Topic, open something else that fired at
the same instant, or show nothing. Between the call and the screen sit a
coalescing window, two attention guards, per-binding conditions, and a
project-wide pace — all of it in §5. The one guarantee: the user ends up with
**at most one** widget, at a sensible time.

Two things outrank all of that. A Touchpoint **you** mount onto a **Reactive**
Topic — your own "talk to founder" button — skips every gate, because the user
asked for it. And an unseen **Direct Chat** message from you takes the slot
ahead of any automatic Topic.

---

## 3. API reference

Every call is safe from anywhere in your JS/TS code once native initialization
has run automatically at app launch. Calls require a native build (Bare React
Native or an Expo Development Build); in Expo Go, calls log a single warning
and no-op cleanly.

| Method | What it does |
| --- | --- |
| [`isAvailable()`](#isavailable) | Checks whether the native module is linked (false in Expo Go). |
| [`mount(touchpoint)`](#mount) | Declares that a named Touchpoint moment just happened. |
| [`setUser(identifier)`](#setuser) | Binds the session to one of your users, or clears it. |
| [`deleteData()`](#deletedata) | Erases this visitor's conversations. |
| [`goLive()`](#golive) | Makes this user reachable in person, right now. |
| [`notifyIfLive(event, options?)`](#notifyiflive) | Tells you something happened to a reachable user. |
| [`hide()`](#hide) | Puts the widget away without counting as a dismissal. |

### isAvailable

```ts
FounderPing.isAvailable(): boolean
```

Returns `true` when the native iOS or Android module is linked, and `false` in
environments without native bindings (such as Expo Go or server/web renders).

### mount

```ts
FounderPing.mount(touchpoint: string): void
```

The argument is your identifier for the moment (`post_checkout`,
`home_landing`), as registered in the Dashboard. Safe to call repeatedly. Calls
landing within about half a second of each other resolve together, so a burst
can't produce a stack of dialogs.

The widget outlives your screens, so mounting as a route unmounts shows over the
screen the user lands on.

### setUser

```ts
FounderPing.setUser(identifier?: string | null): void
```

The widget keeps one session per install and mirrors whatever you pass, live.
Takes effect immediately and survives restarts.

`identifier` is your stable id for the end user. Trimmed; empty or `null` /
`undefined` resets to anonymous, which is what you want on logout.

### deleteData

Call it from your account-deletion flow. It erases the conversations of the
session on this device and, when that session was bound with `setUser`, every
other session in the project bound to the same id. An anonymous session erases
only itself. The copy on the device goes with it. A failure leaves both in
place and logs a warning, so call it again.

```ts
FounderPing.deleteData(): void
```

### goLive

```ts
FounderPing.goLive(): void
```

Sticks as the user moves through your app, lapsing about an hour later.
Changes nothing on the visitor's screen — pair it with `notifyIfLive` to be
told. Requires Pro (safe no-op otherwise).

### notifyIfLive

```ts
FounderPing.notifyIfLive(
  event: string,
  options?: { note?: string | null; quietMs?: number | null },
): void
```

**Only fires for a visitor who is live.** Requires Pro (safe no-op otherwise).
Called before `goLive()` has
connected, it waits, keeping only the latest call for each name; if the visitor
never becomes reachable it is dropped, since an alert you can't act on in
person is worse than none.

| Parameter | Default | Description |
| --- | --- | --- |
| `event` | *required* | A slug for what happened, up to 32 characters matching `^[a-z0-9][a-z0-9_.-]*$`. Lowercased first, so `Pricing_Viewed` shares one quiet window with `pricing_viewed`. |
| `quietMs` | `900000` | How long this name has to go without being called before it notifies again, in ms. Every call starts that wait over, notified or not, so a moment that keeps recurring stays one notification. `0` for something you always want to hear. |
| `note` | none | One short line of your own to trail the notification. Cut at 120 characters. Never becomes the subject — who the alert is about is resolved server-side, because this string is untrusted. |

### hide

```ts
FounderPing.hide(): void
```

For getting out of the way of your own UI — a modal opening, a full-screen view.
Unlike the user *closing* the widget this starts no quiet period, so automatic
pop-ups resume normally.

---

## 4. Setup reference

### 4.1 Project key

The **project key** (`pk_…`) ties your app to your project. It is
*publishable* — meant to ship inside your iOS and Android binaries — so there is
nothing secret to leak: abuse is held off by the Allowed iOS Apps and Allowed
Android Apps lists below plus your credit balance. Every project starts with
one; add or remove named keys (one per app or environment, say) under
**Settings → Project**.

### 4.2 Allowed iOS & Android Apps

FounderPing only answers requests from native apps you allowlist:

- **iOS:** list your bundle identifier (and any `.debug` / preview variant) under
  **Settings → Project → Allowed iOS Apps**.
- **Android:** list your Android package name / `applicationId` under
  **Settings → Project → Allowed Android Apps**.

**An empty list rejects every request from that platform** — the most common
reason a fresh install never appears.

### 4.3 Voice input

Voice input is opt-in per platform:

- With the **Expo config plugin**, microphone permissions are added by default:
  `NSMicrophoneUsageDescription` on iOS and `android.permission.RECORD_AUDIO` on
  Android. Pass `microphonePermission` with custom copy, or pass `false` to disable
  both permissions:
  ```json
  ["@founderping/react-native", { "projectKey": "pk_...", "microphonePermission": false }]
  ```
- In **Bare React Native**, add `<key>NSMicrophoneUsageDescription</key>` to
  `ios/<YourApp>/Info.plist` and `<uses-permission android:name="android.permission.RECORD_AUDIO" />`
  to `android/app/src/main/AndroidManifest.xml`. Omit them if you don't want the
  microphone button.

### 4.4 Expo Go vs Development Build

Expo Go only contains Expo's fixed binary native modules and cannot run third-party
native code like FounderPing's iOS Swift and Android Kotlin SDKs. Use a local
**Development Build** (`npx expo prebuild` + `npx expo run:ios` / `npx expo run:android`)
or **EAS Build** (`eas build --profile development`).

Whenever you install `@founderping/react-native` or change its plugin options
(`projectKey`, `microphonePermission`), rebuild the native binary — Fast Refresh
alone cannot apply native manifest or Info.plist changes.

### 4.5 Store privacy disclosures

- **App Store Connect (iOS):** `@founderping/react-native` bundles the native iOS
  `PrivacyInfo.xcprivacy` manifest declaring Customer Support, User ID (when
  calling `setUser`), Product Interaction, and Coarse Location — all **linked to
  the user** and **not used for tracking**.
- **Google Play Console (Android):** Declare App activity (User ID when calling
  `setUser`, in-app feedback interactions) and Approximate location (derived from
  truncated IP), plus third-party AI processing in your privacy policy.

Call `FounderPing.deleteData()` from your in-app account deletion flow to erase
stored widget conversations for the current device and bound user.

---

## 5. Runtime reference

The mechanics behind §2. You need this when something didn't appear and you want
to know why.

### 5.1 The arbitration pipeline

```
mount("…")  →  coalesce  →  guards  →  conditions  →  pick one Topic  →  at most one widget
```

**Coalesce.** `mount()` calls landing close together — including the sticky
button's own auto-mount and the restore when the widget loads — are collected
into one window (`COALESCE_WINDOW_MS`) and resolved together. A **Proactive**
Touchpoint can also be set to fire only a fraction of the time (`probability`);
that dice roll happens here.

**Guards**, checked before any content is chosen:

- **Focus Guard** — while the user is actively engaged with a conversation
  (recently typed, recorded, scrolled history), a new auto-mount won't pull them
  out of it. Once idle past `FOCUS_GUARD_MS`, mounts can take over again.
- **Quiet Guard** — if the user explicitly *closes* the widget, nothing
  auto-opens for `QUIET_GUARD_MS`. Opening a **Reactive** touchpoint
  explicitly (e.g. tapping a "Report a bug" or "Talk to us" button) lifts the
  Quiet Guard so the user can reach you again.

While a Guard holds, the widget only restores whatever the user already had.

**Conditions & pacing**, both evaluated in the end user's local context:

- **Per-binding Conditions.** A **Proactive** binding may carry time-of-day,
  weekday, and a per-user **cooldown**; *all* of them must pass. Reactive
  bindings carry none — the user opened that chat, so there is nothing to pace.
  (Exact semantics: `doc/guide.md` Appendix A.)
- **Proactive pacing.** One project-wide setting, **"Minimum time between
  proactive pop-ups"** (Dashboard → **Stand-in**), throttles every proactive
  Topic together, so a project with many Touchpoints can't gang up on one user.
  Off by default, capped at 7 days, measured from the last proactive pop-up
  wherever it appeared. It paces proactive pop-ups only; chats
  the user opens themselves and Direct Chat have their own rules.

**Picking one**, when several candidates survive:

- A moment you mounted beats the sticky button, which is reachable anyway.
- If the user is already in one of the surviving Topics, they stay there.
- Otherwise weighted-random, biased by the **weight** you set per binding.

**Waiting**, if you asked for it. A Proactive Touchpoint can hold its pop-up
back for a few seconds after winning (`delay_seconds`). Anything that reaches
the widget in the meantime — another pop-up, the user opening or closing it,
your own `hide()` — drops it, so a single-page app that wants it tied to one
page calls `hide()` on the way out.

### 5.2 Why the user-initiated paths are exempt

Every gate above exists to pace *interruptions*, so the two entry points the
user reaches for themselves are treated differently:

- **A Touchpoint you mount onto a Reactive Topic** clears every gate and has no
  Conditions to clear. It isn't sampled either — the Dashboard pins its
  `probability` at `1`, because "the button sometimes does nothing" is not a
  behaviour worth offering. It even swaps content in place if the widget is
  already open on something else.
- **The always-on sticky button** has no Conditions and is never sampled, and
  proactive pacing never applies. The Guards still do: the widget mounts that
  one by itself rather than at a moment the user chose, so a user who *closed*
  the widget stays undisturbed — otherwise closing it would do nothing.

An unseen **Direct Chat** message respects the Quiet Guard too, and only
auto-opens the panel once per conversation; after that, further messages light up
the sticky button instead of taking the screen.

### 5.3 A conversation follows the user, not the screen

Move between screens in React Navigation or Expo Router and the conversation
stays untouched: the widget renders natively above your root view and is not
recreated when screens push or pop. It also comes back after your app closes and
reopens: open if it was open, parked on the sticky button if minimised.

The hand-off lasts as long as `FOCUS_GUARD_MS` from the last time that chat was
shown or touched, and deliberately can't renew itself — restoring a chat isn't
engagement, so the window keeps draining while the user moves around. When it
runs out the widget returns to the sticky button, and whatever comes next is
free to raise its own pop-up. That is also why a chat from yesterday never
re-opens by itself.

One caveat: on iOS the widget uses its own isolated WebView store, whereas on
Android it shares the app's WebView storage (so wiping `WebStorage` on logout
makes Android treat the next session as new). Reinstalling or deleting app data
clears storage on both platforms.

### 5.4 Timing constants

| Constant | Value | What it controls |
| --- | --- | --- |
| `COALESCE_WINDOW_MS` | **500 ms** | How long `mount` / restore calls are batched before the pipeline resolves them into one result. |
| `BOOTSTRAP_EXPIRES_MINUTES` | **60 minutes** | How long the cached project config is reused before the widget re-fetches it. Server-set; the client honors the bootstrap's `expire_at`. |
| `FOCUS_GUARD_MS` | **15 minutes** | How long an actively-used conversation is protected from a new `mount`. Resets on each qualifying interaction. |
| `QUIET_GUARD_MS` | **1 day** | How long the widget stays silent after the user closes it. |
| `LIVE_INITIAL_DWELL_MS` | **10 seconds** | How much *focused* time a visitor accumulates before automatic go-live lists them. Not counted with Automatic go-live off, nor when you call `goLive()` or the visitor writes to your Stand-in. |
| `NOTIFY_DEFAULT_QUIET_MS` | **15 minutes** | Default `quietMs`: how long one event name has to go without coming up before it notifies you again — including the automatic notifications about a visitor going live or writing to your Stand-in, so a conversation that keeps going is one notification. Kept for the whole browser or app rather than per page, so four open tabs still cost one notification. |
| `CONVERSATION_REUSE_WINDOW_MS` | **5 minutes** | Re-firing a Topic within this window of its last showing reopens the same conversation instead of starting a fresh one. |

### 5.5 When nothing appears

In rough order of likelihood:

- **Default Touchpoint is off**, as it is in a new project (Dashboard →
  **Stand-in**) — there is no sticky button, so nothing shows until a `mount`
  of yours fires.
- **You are testing in Expo Go** — `FounderPing.isAvailable()` is `false` because
  native modules are not bundled. Switch to a Development Build or EAS Build
  (§4.4).
- **You forgot to rebuild after adding the package or changing `projectKey`** —
  re-run `npx expo prebuild` / `pod install` and rebuild the iOS/Android binary.
- **Allowed iOS Apps / Allowed Android Apps** doesn't list your bundle ID or
  package name (§4.2).
- **The generated Info.plist or AndroidManifest has no project key** (§1.1).
- **A Guard is active** — the user recently closed the widget, or is still
  mid-conversation.
- **A per-binding Condition or cooldown** hasn't elapsed.
- **Proactive pacing** is still open from an earlier pop-up.
- **The Touchpoint's `probability`** rolled it out this time.

---

## 6. Troubleshooting

### 6.1 Your own UI stops responding

Touches the widget isn't using pass straight through to React Native views. To
verify, open the widget panel above a scrollable `FlatList` or interactive
buttons and confirm surrounding controls still tap and drag normally.

### 6.2 Nothing shows in Expo

Check `FounderPing.isAvailable()` in JS. If it is `false`:
1. Confirm you are running a custom Development Build (`npx expo run:ios` /
   `npx expo run:android`) rather than Expo Go.
2. Confirm you ran `npx expo prebuild` (or `cd ios && pod install` in Bare RN)
   after installing `@founderping/react-native`.

### 6.3 Seeing into the widget

Because the widget runs natively underneath React Native:

- **iOS:** inspect logs in Xcode Console / Console.app under subsystem
  `app.founderping`, and inspect DOM/network calls via Safari **Develop** menu →
  your device/simulator.
- **Android:** run `adb logcat -s FounderPing` and open `chrome://inspect` in
  desktop Chrome to inspect the WebView console and network requests.

Like the native iOS and Android SDKs, console relay and WebView inspection are
enabled in debug builds only.
