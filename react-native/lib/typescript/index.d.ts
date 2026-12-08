export interface NotifyIfLiveOptions {
    /** Short context note shown to whoever answers. */
    note?: string | null;
    /** Cooldown in milliseconds; omit to use the project's configured default. */
    quietMs?: number | null;
}
/**
 * Returns whether the native FounderPing module is linked in this runtime.
 */
export declare function isAvailable(): boolean;
/**
 * Present the FounderPing feedback prompt for a named touchpoint.
 */
export declare function mount(touchpoint: string): void;
/**
 * Identify the signed-in user for feedback sessions, or clear with null/undefined.
 */
export declare function setUser(identifier?: string | null): void;
/**
 * Clear stored FounderPing user and conversation data on this device.
 */
export declare function deleteData(): void;
/**
 * Make the current user reachable for live pop-up prompts on upcoming events.
 */
export declare function goLive(): void;
/**
 * Notify the live FounderPing session of an app event and show a prompt if appropriate.
 */
export declare function notifyIfLive(event: string, options?: NotifyIfLiveOptions): void;
/**
 * Dismiss any currently visible FounderPing widget overlay.
 */
export declare function hide(): void;
/**
 * Point the native widget to a custom hosted origin (for staging/dev testing).
 */
export declare function useHostedPageForTesting(url: string): void;
declare const FounderPing: {
    isAvailable: typeof isAvailable;
    mount: typeof mount;
    setUser: typeof setUser;
    deleteData: typeof deleteData;
    goLive: typeof goLive;
    notifyIfLive: typeof notifyIfLive;
    hide: typeof hide;
    useHostedPageForTesting: typeof useHostedPageForTesting;
};
export default FounderPing;
//# sourceMappingURL=index.d.ts.map