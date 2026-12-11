"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.withFounderPing = void 0;
exports.applyInfoPlist = applyInfoPlist;
exports.applyAndroidManifest = applyAndroidManifest;
function loadConfigPlugins() {
    try {
        return require("expo/config-plugins");
    }
    catch {
        return require("@expo/config-plugins");
    }
}
const { AndroidConfig, createRunOncePlugin, withAndroidManifest, withInfoPlist, } = loadConfigPlugins();
const pkg = require("../../package.json");
const PROJECT_KEY_IOS = "FounderPingProjectKey";
const MICROPHONE_USAGE_IOS = "NSMicrophoneUsageDescription";
const PROJECT_KEY_ANDROID = "app.founderping.PROJECT_KEY";
const RECORD_AUDIO_ANDROID = "android.permission.RECORD_AUDIO";
const DEFAULT_MICROPHONE_PERMISSION = "Allow microphone access so you can send voice feedback in FounderPing.";
function validateProps(props) {
    const projectKey = props?.projectKey?.trim() ?? "";
    if (!projectKey) {
        throw new Error(`[@founderping/react-native] Missing required "projectKey" option in app config plugin.`);
    }
    return {
        projectKey,
        microphonePermission: props?.microphonePermission,
    };
}
function applyInfoPlist(infoPlist, rawProps) {
    const props = validateProps(rawProps);
    const next = {
        ...infoPlist,
        [PROJECT_KEY_IOS]: props.projectKey,
    };
    if (typeof props.microphonePermission === "string") {
        next[MICROPHONE_USAGE_IOS] = props.microphonePermission;
    }
    else if (props.microphonePermission !== false &&
        typeof next[MICROPHONE_USAGE_IOS] !== "string") {
        next[MICROPHONE_USAGE_IOS] = DEFAULT_MICROPHONE_PERMISSION;
    }
    return next;
}
function applyAndroidManifest(androidManifest, rawProps) {
    const props = validateProps(rawProps);
    const mainApplication = AndroidConfig.Manifest.getMainApplicationOrThrow(androidManifest);
    AndroidConfig.Manifest.addMetaDataItemToMainApplication(mainApplication, PROJECT_KEY_ANDROID, props.projectKey);
    if (props.microphonePermission !== false) {
        AndroidConfig.Permissions.ensurePermission(androidManifest, RECORD_AUDIO_ANDROID);
    }
    return androidManifest;
}
const withFounderPing = (config, rawProps) => {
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
exports.withFounderPing = withFounderPing;
exports.default = createRunOncePlugin(exports.withFounderPing, pkg.name, pkg.version);
