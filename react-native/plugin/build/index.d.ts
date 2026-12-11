import type * as ConfigPluginsTypes from "@expo/config-plugins";
export interface FounderPingPluginProps {
    /**
     * FounderPing project key (`pk_...`). Required at prebuild time.
     */
    projectKey: string;
    /**
     * Optional voice-feedback permission setting:
     * - `string`: custom iOS `NSMicrophoneUsageDescription` copy + Android `RECORD_AUDIO`
     * - `false`: disable voice permission injection on both iOS and Android
     * - omitted: inject Android `RECORD_AUDIO` and set iOS `NSMicrophoneUsageDescription` if unset
     */
    microphonePermission?: string | false;
}
export declare function applyInfoPlist(infoPlist: ConfigPluginsTypes.InfoPlist, rawProps: FounderPingPluginProps): ConfigPluginsTypes.InfoPlist;
export declare function applyAndroidManifest(androidManifest: ConfigPluginsTypes.ExportedConfigWithProps<ConfigPluginsTypes.AndroidConfig.Manifest.AndroidManifest>["modResults"], rawProps: FounderPingPluginProps): ConfigPluginsTypes.AndroidConfig.Manifest.AndroidManifest;
export declare const withFounderPing: ConfigPluginsTypes.ConfigPlugin<FounderPingPluginProps>;
declare const _default: ConfigPluginsTypes.ConfigPlugin<FounderPingPluginProps>;
export default _default;
//# sourceMappingURL=index.d.ts.map