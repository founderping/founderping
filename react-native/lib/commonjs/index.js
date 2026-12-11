"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.isAvailable = isAvailable;
exports.mount = mount;
exports.setUser = setUser;
exports.deleteData = deleteData;
exports.goLive = goLive;
exports.notifyIfLive = notifyIfLive;
exports.hide = hide;
exports.useHostedPageForTesting = useHostedPageForTesting;
const ReactNative = __importStar(require("react-native"));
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
    const quietMs = hasQuietMs
        ? Math.min(Math.trunc(rawQuietMs), MAX_QUIET_MS)
        : 0;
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
