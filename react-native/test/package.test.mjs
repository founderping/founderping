import assert from "node:assert/strict";
import fs from "node:fs";
import Module, { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const pkgRoot = path.resolve(here, "..");
const require = createRequire(import.meta.url);

function loadSdkWithMockReactNative(mockReactNative) {
  const indexPath = path.join(pkgRoot, "lib", "commonjs", "index.js");
  const nativeSpecPath = path.join(pkgRoot, "lib", "commonjs", "NativeFounderPing.js");
  delete require.cache[indexPath];
  delete require.cache[nativeSpecPath];

  const origLoad = Module._load;
  Module._load = function patchedLoad(request, parent, isMain) {
    if (request === "react-native") {
      return mockReactNative;
    }
    return origLoad.call(this, request, parent, isMain);
  };

  try {
    return require(indexPath);
  } finally {
    Module._load = origLoad;
  }
}

test("JS API handles missing native module safely and warns once", () => {
  const warnings = [];
  const origWarn = console.warn;
  console.warn = (...args) => warnings.push(args.join(" "));

  try {
    const sdk = loadSdkWithMockReactNative({
      TurboModuleRegistry: { get: () => null },
      NativeModules: {},
    });

    assert.equal(sdk.isAvailable(), false);
    sdk.mount("tp_missing");
    sdk.goLive();
    sdk.notifyIfLive("event_a");

    assert.equal(warnings.length, 1);
    assert.match(warnings[0], /Native module not found/);
  } finally {
    console.warn = origWarn;
  }
});

test("JS API imports and no-ops safely on react-native-web without warning", () => {
  const warnings = [];
  const origWarn = console.warn;
  console.warn = (...args) => warnings.push(args.join(" "));

  try {
    const sdk = loadSdkWithMockReactNative({
      Platform: { OS: "web" },
    });

    assert.equal(sdk.isAvailable(), false);
    sdk.mount("tp_web");
    sdk.goLive();

    assert.equal(warnings.length, 0);
  } finally {
    console.warn = origWarn;
  }
});

test("JS API forwards all methods and normalizes optional parameters", () => {
  const calls = [];
  const nativeStub = {
    mount: (tp) => calls.push(["mount", tp]),
    setUser: (id) => calls.push(["setUser", id]),
    deleteData: () => calls.push(["deleteData"]),
    goLive: () => calls.push(["goLive"]),
    notifyIfLive: (event, note, hasQuietMs, quietMs) =>
      calls.push(["notifyIfLive", event, note, hasQuietMs, quietMs]),
    hide: () => calls.push(["hide"]),
    useHostedPageForTesting: (url) => calls.push(["useHostedPageForTesting", url]),
  };

  const sdk = loadSdkWithMockReactNative({
    TurboModuleRegistry: { get: (name) => (name === "FounderPingReactNative" ? nativeStub : null) },
    NativeModules: {},
  });

  assert.equal(sdk.isAvailable(), true);
  sdk.mount("upgrade_prompt");
  sdk.setUser("user_42");
  sdk.setUser(undefined);
  sdk.setUser(null);
  sdk.goLive();
  sdk.notifyIfLive("task_done");
  sdk.notifyIfLive("task_done", { note: "Quick note", quietMs: 12000.8 });
  sdk.notifyIfLive("task_done", { quietMs: 0 });
  sdk.notifyIfLive("task_done", { note: null, quietMs: -5 });
  sdk.notifyIfLive("task_done", { quietMs: Number.MAX_VALUE });
  sdk.hide();
  sdk.deleteData();
  sdk.useHostedPageForTesting("https://staging.founderping.app/native");

  assert.deepEqual(calls, [
    ["mount", "upgrade_prompt"],
    ["setUser", "user_42"],
    ["setUser", null],
    ["setUser", null],
    ["goLive"],
    ["notifyIfLive", "task_done", null, false, 0],
    ["notifyIfLive", "task_done", "Quick note", true, 12000],
    ["notifyIfLive", "task_done", null, true, 0],
    ["notifyIfLive", "task_done", null, false, 0],
    ["notifyIfLive", "task_done", null, true, 2147483647],
    ["hide"],
    ["deleteData"],
    ["useHostedPageForTesting", "https://staging.founderping.app/native"],
  ]);
});

test("Expo plugin applyInfoPlist injects key and respects microphonePermission options", () => {
  const plugin = require(path.join(pkgRoot, "app.plugin.js"));

  const withDefault = plugin.applyInfoPlist({}, { projectKey: "pk_abc" });
  assert.equal(withDefault.FounderPingProjectKey, "pk_abc");
  assert.equal(typeof withDefault.NSMicrophoneUsageDescription, "string");

  const preserved = plugin.applyInfoPlist(
    { NSMicrophoneUsageDescription: "Custom app mic copy" },
    { projectKey: "pk_abc" },
  );
  assert.equal(preserved.NSMicrophoneUsageDescription, "Custom app mic copy");

  const overridden = plugin.applyInfoPlist(
    { NSMicrophoneUsageDescription: "Old copy" },
    { projectKey: "pk_abc", microphonePermission: "Override copy" },
  );
  assert.equal(overridden.NSMicrophoneUsageDescription, "Override copy");

  const disabled = plugin.applyInfoPlist({}, { projectKey: "pk_abc", microphonePermission: false });
  assert.equal(disabled.FounderPingProjectKey, "pk_abc");
  assert.equal("NSMicrophoneUsageDescription" in disabled, false);

  assert.throws(
    () => plugin.applyInfoPlist({}, { projectKey: "   " }),
    /Missing required "projectKey"/,
  );
});

test("Expo plugin applyAndroidManifest adds meta-data and RECORD_AUDIO idempotently", () => {
  const plugin = require(path.join(pkgRoot, "app.plugin.js"));

  const makeManifest = () => ({
    manifest: {
      $: { "xmlns:android": "http://schemas.android.com/apk/res/android" },
      application: [{ $: { "android:name": ".MainApplication" } }],
      "uses-permission": [],
    },
  });

  const m1 = makeManifest();
  plugin.applyAndroidManifest(m1, { projectKey: "pk_first" });
  plugin.applyAndroidManifest(m1, { projectKey: "pk_second" });

  const meta = m1.manifest.application[0]["meta-data"];
  assert.equal(meta.length, 1);
  assert.equal(meta[0].$["android:name"], "app.founderping.PROJECT_KEY");
  assert.equal(meta[0].$["android:value"], "pk_second");

  const perms = m1.manifest["uses-permission"];
  assert.equal(perms.length, 1);
  assert.equal(perms[0].$["android:name"], "android.permission.RECORD_AUDIO");

  const mDisabled = makeManifest();
  plugin.applyAndroidManifest(mDisabled, { projectKey: "pk_no_mic", microphonePermission: false });
  assert.equal(mDisabled.manifest["uses-permission"].length, 0);
});

test("Expo config plugin wraps config without throwing", () => {
  const plugin = require(path.join(pkgRoot, "app.plugin.js"));
  assert.equal(typeof plugin, "function");

  const baseConfig = { name: "Tasky", slug: "tasky" };
  const updated = plugin(baseConfig, { projectKey: "pk_test_123" });
  assert.ok(updated.mods?.ios?.infoPlist);
  assert.ok(updated.mods?.android?.manifest);
});

test("ios/Core contains synced Swift sources and PrivacyInfo.xcprivacy", () => {
  const coreDir = path.join(pkgRoot, "ios", "Core");
  const founderPingSwift = fs.readFileSync(path.join(coreDir, "FounderPing.swift"), "utf8");
  assert.match(
    founderPingSwift,
    /^\/\/ Auto-generated from devkit\/ios\/Sources\/FounderPing\/FounderPing\.swift\. Do not edit\./,
  );
  assert.equal(fs.existsSync(path.join(coreDir, "PrivacyInfo.xcprivacy")), true);
});

test("android/build.gradle reads version from package.json and peerDependencies target RN >=0.74", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(pkgRoot, "package.json"), "utf8"));
  assert.equal(pkg.peerDependencies["react-native"], ">=0.74.0");

  const gradle = fs.readFileSync(path.join(pkgRoot, "android", "build.gradle"), "utf8");
  assert.doesNotMatch(gradle, /FOUNDERPING_ANDROID_VERSION\s*=\s*"0\.4\.1"/);
  assert.match(gradle, /package\.json/);
  assert.match(gradle, /founderPingAndroidVersion/);
});
