import * as ReactNative from "react-native";
const MAX_QUIET_MS = 2147483647;
let warnedMissingNative = false;
function getNativeModule() {
    const os = ReactNative.Platform?.OS;
    if (os && os !== "ios" && os !== "android") {
        return null;
    }
    const turbo = ReactNative.TurboModuleRegistry?.get?.("FounderPingReactNative");
    if (turbo) {
        return turbo;
    }
    const legacy = ReactNative.NativeModules?.FounderPingReactNative;
    return legacy ?? null;
}
function requireNativeModule() {
    const mod = getNativeModule();
    if (!mod && !warnedMissingNative && ReactNative.Platform?.OS !== "web") {
        warnedMissingNative = true;
        console.warn("[FounderPing] Native module not found. Ensure you rebuilt your iOS/Android Development Build (Expo Go does not include custom native modules).");
    }
    return mod;
}
/**
 * Returns whether the native FounderPing module is linked in this runtime.
 */
export function isAvailable() {
    return getNativeModule() !== null;
}
/**
 * Present the FounderPing feedback prompt for a named touchpoint.
 */
export function mount(touchpoint) {
    requireNativeModule()?.mount(touchpoint);
}
/**
 * Identify the signed-in user for feedback sessions, or clear with null/undefined.
 */
export function setUser(identifier) {
    requireNativeModule()?.setUser(identifier ?? null);
}
/**
 * Clear stored FounderPing user and conversation data on this device.
 */
export function deleteData() {
    requireNativeModule()?.deleteData();
}
/**
 * Make the current user reachable for live pop-up prompts on upcoming events.
 */
export function goLive() {
    requireNativeModule()?.goLive();
}
/**
 * Notify the live FounderPing session of an app event and show a prompt if appropriate.
 */
export function notifyIfLive(event, options) {
    const note = options?.note ?? null;
    const rawQuietMs = options?.quietMs;
    const hasQuietMs = typeof rawQuietMs === "number" &&
        Number.isFinite(rawQuietMs) &&
        rawQuietMs >= 0;
    const quietMs = hasQuietMs
        ? Math.min(Math.trunc(rawQuietMs), MAX_QUIET_MS)
        : 0;
    requireNativeModule()?.notifyIfLive(event, note, hasQuietMs, quietMs);
}
/**
 * Dismiss any currently visible FounderPing widget overlay.
 */
export function hide() {
    requireNativeModule()?.hide();
}
/**
 * Point the native widget to a custom hosted origin (for staging/dev testing).
 */
export function useHostedPageForTesting(url) {
    requireNativeModule()?.useHostedPageForTesting(url);
}
const FounderPing = {
    isAvailable,
    mount,
    setUser,
    deleteData,
    goLive,
    notifyIfLive,
    hide,
    useHostedPageForTesting,
};
export default FounderPing;
