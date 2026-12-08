import type { TurboModule } from "react-native";
export interface Spec extends TurboModule {
    mount(touchpoint: string): void;
    setUser(identifier: string | null): void;
    deleteData(): void;
    goLive(): void;
    notifyIfLive(event: string, note: string | null, hasQuietMs: boolean, quietMs: number): void;
    hide(): void;
    useHostedPageForTesting(url: string): void;
}
declare const _default: Spec | null;
export default _default;
//# sourceMappingURL=NativeFounderPing.d.ts.map