const Metro = require("metro");
const { getDefaultConfig } = require("@react-native/metro-config");
const path = require("path");
const root = __dirname;
const config = getDefaultConfig(root);
config.maxWorkers = 2;
config.watchFolders = [root];
config.resolver.blockList = /[\\/]android[\\/](?:app[\\/](?:build|src)|build|\.gradle)[\\/]/;
Metro.runBuild(config, {
  entry: "index.js",
  platform: "android",
  dev: false,
  minify: true,
  bundleOut: path.join(root, "android/app/src/native/assets/index.android.bundle"),
}).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
