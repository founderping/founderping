import type { TurboModule } from "react-native";
import { TurboModuleRegistry } from "react-native";

export interface Spec extends TurboModule {
  mount(touchpoint: string): void;
  setUser(identifier: string | null): void;
  deleteData(): void;
  goLive(): void;
  notifyIfLive(
    event: string,
    note: string | null,
    hasQuietMs: boolean,
    quietMs: number,
  ): void;
  hide(): void;
  useHostedPageForTesting(url: string): void;
}

export default TurboModuleRegistry.get<Spec>("FounderPingReactNative");
