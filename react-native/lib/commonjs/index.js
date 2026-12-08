"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.isAvailable = isAvailable;
exports.mount = mount;
exports.setUser = setUser;
exports.deleteData = deleteData;
exports.goLive = goLive;
exports.notifyIfLive = notifyIfLive;
exports.hide = hide;
exports.useHostedPageForTesting = useHostedPageForTesting;
const react_native_1 = require("react-native");
const NativeFounderPing_1 = __importDefault(require("./NativeFounderPing"));
let warnedMissingNative = false;
function getNativeModule() {
    if (NativeFounderPing_1.default) {
        return NativeFounderPing_1.default;
    }
    const legacy = react_native_1.NativeModules
        ?.FounderPingReactNative;
    return legacy ?? null;
}
function requireNativeModule() {
    const mod = getNativeModule();
    if (!mod && !warnedMissingNative) {
        warnedMissingNative = true;
        console.warn("[FounderPing] Native module not found. Ensure you rebuilt your iOS/Android Development Build (Expo Go does not include custom native modules).");
    }
    return mod;
}
/**
 * Returns whether the native FounderPing module is linked in this runtime.
 */
function isAvailable() {
    return getNativeModule() !== null;
}
/**
 * Present the FounderPing feedback prompt for a named touchpoint.
 */
function mount(touchpoint) {
    requireNativeModule()?.mount(touchpoint);
}
/**
 * Identify the signed-in user for feedback sessions, or clear with null/undefined.
 */
function setUser(identifier) {
    requireNativeModule()?.setUser(identifier ?? null);
}
/**
 * Clear stored FounderPing user and conversation data on this device.
 */
function deleteData() {
    requireNativeModule()?.deleteData();
}
/**
 * Make the current user reachable for live pop-up prompts on upcoming events.
 */
function goLive() {
    requireNativeModule()?.goLive();
}
/**
 * Notify the live FounderPing session of an app event and show a prompt if appropriate.
 */
function notifyIfLive(event, options) {
    const note = options?.note ?? null;
    const rawQuietMs = options?.quietMs;
    const hasQuietMs = typeof rawQuietMs === "number" &&
        Number.isFinite(rawQuietMs) &&
        rawQuietMs >= 0;
    const quietMs = hasQuietMs ? Math.trunc(rawQuietMs) : 0;
    requireNativeModule()?.notifyIfLive(event, note, hasQuietMs, quietMs);
}
/**
 * Dismiss any currently visible FounderPing widget overlay.
 */
function hide() {
    requireNativeModule()?.hide();
}
/**
 * Point the native widget to a custom hosted origin (for staging/dev testing).
 */
function useHostedPageForTesting(url) {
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
exports.default = FounderPing;
