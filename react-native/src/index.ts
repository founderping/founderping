import * as ReactNative from "react-native";
import type { Spec } from "./NativeFounderPing";

export interface NotifyIfLiveOptions {
  /** Short context note shown to whoever answers. */
  note?: string | null;
  /** Cooldown in milliseconds; omit to use the project's configured default. */
  quietMs?: number | null;
}

const MAX_QUIET_MS = 2_147_483_647;
let warnedMissingNative = false;

function getNativeModule(): Spec | null {
  const os = ReactNative.Platform?.OS;
  if (os && os !== "ios" && os !== "android") {
    return null;
  }
  const turbo = ReactNative.TurboModuleRegistry?.get?.<Spec>(
    "FounderPingReactNative",
  );
  if (turbo) {
    return turbo;
  }
  const legacy = (
    ReactNative.NativeModules as Record<string, unknown> | undefined
  )?.FounderPingReactNative as Spec | undefined;
  return legacy ?? null;
}

function requireNativeModule(): Spec | null {
  const mod = getNativeModule();
  if (!mod && !warnedMissingNative && ReactNative.Platform?.OS !== "web") {
    warnedMissingNative = true;
    console.warn(
      "[FounderPing] Native module not found. Ensure you rebuilt your iOS/Android Development Build (Expo Go does not include custom native modules).",
    );
  }
  return mod;
}

/**
 * Returns whether the native FounderPing module is linked in this runtime.
 */
export function isAvailable(): boolean {
  return getNativeModule() !== null;
}

/**
 * Present the FounderPing feedback prompt for a named touchpoint.
 */
export function mount(touchpoint: string): void {
  requireNativeModule()?.mount(touchpoint);
}

/**
 * Identify the signed-in user for feedback sessions, or clear with null/undefined.
 */
export function setUser(identifier?: string | null): void {
  requireNativeModule()?.setUser(identifier ?? null);
}

/**
 * Clear stored FounderPing user and conversation data on this device.
 */
export function deleteData(): void {
  requireNativeModule()?.deleteData();
}

/**
 * Make the current user reachable for live pop-up prompts on upcoming events.
 */
export function goLive(): void {
  requireNativeModule()?.goLive();
}

/**
 * Notify the live FounderPing session of an app event and show a prompt if appropriate.
 */
export function notifyIfLive(
  event: string,
  options?: NotifyIfLiveOptions,
): void {
  const note = options?.note ?? null;
  const rawQuietMs = options?.quietMs;
  const hasQuietMs =
    typeof rawQuietMs === "number" &&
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
export function hide(): void {
  requireNativeModule()?.hide();
}

/**
 * Point the native widget to a custom hosted origin (for staging/dev testing).
 */
export function useHostedPageForTesting(url: string): void {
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
