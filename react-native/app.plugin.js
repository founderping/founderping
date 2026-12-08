const plugin = require("./plugin/build");

module.exports = plugin.default ?? plugin;
module.exports.applyInfoPlist = plugin.applyInfoPlist;
module.exports.applyAndroidManifest = plugin.applyAndroidManifest;
module.exports.withFounderPing = plugin.withFounderPing;
