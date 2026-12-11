import type * as ConfigPluginsTypes from "@expo/config-plugins";

type ConfigPluginsModule = typeof import("@expo/config-plugins");

function loadConfigPlugins(): ConfigPluginsModule {
  try {
    return require("expo/config-plugins") as ConfigPluginsModule;
  } catch {
    return require("@expo/config-plugins") as ConfigPluginsModule;
  }
}

const {
  AndroidConfig,
  createRunOncePlugin,
  withAndroidManifest,
  withInfoPlist,
} = loadConfigPlugins();

const pkg = require("../../package.json") as { name: string; version: string };

const PROJECT_KEY_IOS = "FounderPingProjectKey";
const MICROPHONE_USAGE_IOS = "NSMicrophoneUsageDescription";
const PROJECT_KEY_ANDROID = "app.founderping.PROJECT_KEY";
const RECORD_AUDIO_ANDROID = "android.permission.RECORD_AUDIO";

const DEFAULT_MICROPHONE_PERMISSION =
  "Allow microphone access so you can send voice feedback in FounderPing.";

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

function validateProps(
  props: FounderPingPluginProps | undefined,
): FounderPingPluginProps {
  const projectKey = props?.projectKey?.trim() ?? "";
  if (!projectKey) {
    throw new Error(
      `[@founderping/react-native] Missing required "projectKey" option in app config plugin.`,
    );
  }
  return {
    projectKey,
    microphonePermission: props?.microphonePermission,
  };
}

export function applyInfoPlist(
  infoPlist: ConfigPluginsTypes.InfoPlist,
  rawProps: FounderPingPluginProps,
): ConfigPluginsTypes.InfoPlist {
  const props = validateProps(rawProps);
  const next: ConfigPluginsTypes.InfoPlist = {
    ...infoPlist,
    [PROJECT_KEY_IOS]: props.projectKey,
  };

  if (typeof props.microphonePermission === "string") {
    next[MICROPHONE_USAGE_IOS] = props.microphonePermission;
  } else if (
    props.microphonePermission !== false &&
    typeof next[MICROPHONE_USAGE_IOS] !== "string"
  ) {
    next[MICROPHONE_USAGE_IOS] = DEFAULT_MICROPHONE_PERMISSION;
  }

  return next;
}

export function applyAndroidManifest(
  androidManifest: ConfigPluginsTypes.ExportedConfigWithProps<
    ConfigPluginsTypes.AndroidConfig.Manifest.AndroidManifest
  >["modResults"],
  rawProps: FounderPingPluginProps,
): ConfigPluginsTypes.AndroidConfig.Manifest.AndroidManifest {
  const props = validateProps(rawProps);
  const mainApplication =
    AndroidConfig.Manifest.getMainApplicationOrThrow(androidManifest);

  AndroidConfig.Manifest.addMetaDataItemToMainApplication(
    mainApplication,
    PROJECT_KEY_ANDROID,
    props.projectKey,
  );

  if (props.microphonePermission !== false) {
    AndroidConfig.Permissions.ensurePermission(
      androidManifest,
      RECORD_AUDIO_ANDROID,
    );
  }

  return androidManifest;
}

export const withFounderPing: ConfigPluginsTypes.ConfigPlugin<
  FounderPingPluginProps
> = (config, rawProps) => {
  const props = validateProps(rawProps);

  let next = withInfoPlist(config, (mod) => {
    mod.modResults = applyInfoPlist(mod.modResults, props);
    return mod;
  });

  next = withAndroidManifest(next, (mod) => {
    mod.modResults = applyAndroidManifest(mod.modResults, props);
    return mod;
  });

  return next;
};

export default createRunOncePlugin(withFounderPing, pkg.name, pkg.version);
