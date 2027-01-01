const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const base = "android/app/src/main/";
const src = () =>
  fs
    .readdirSync(base + "java/app/matrixchat/mobile")
    .map((f) => fs.readFileSync(base + "java/app/matrixchat/mobile/" + f, "utf8"))
    .join("\n");
test("audio, video and notifications require Android permissions", () => {
  const manifest = fs.readFileSync(base + "AndroidManifest.xml", "utf8");
  for (const p of ["CAMERA", "RECORD_AUDIO", "POST_NOTIFICATIONS"])
    assert.ok(manifest.includes("android.permission." + p), p);
});
test("recorded notes and SAS are sent through the Matrix SDK", () => {
  for (const method of [
    ".sendVoiceMessage(",
    ".startSasVerification(",
    ".declineVerification(",
    ".approveVerification(",
    ".registerNotificationHandler(",
  ])
    assert.ok(src().includes(method), method);
});
test("lock protects Android snapshots and is checked on resume", () => {
  const activity = fs.readFileSync(base + "java/app/matrixchat/mobile/MainActivity.java", "utf8");
  assert.ok(activity.includes("FLAG_SECURE"));
  assert.match(activity.slice(activity.indexOf("void onResume")), /gate\.resume/);
});
test("call stack is native with no browser media bridge", () => {
  assert.ok(src().includes("ElementCallStack.Builder"));
  assert.ok(!src().includes("android.webkit"));
});
test("initialize the Android TLS context before starting the SDK", () => {
  const entry = fs.readFileSync(base + "java/app/matrixchat/mobile/Nexora.kt", "utf8");
  const load = entry.indexOf('System.loadLibrary("matrix_sdk_ffi")');
  const context = entry.indexOf("org.matrix.rustsdk.Android.init(");
  assert.ok(load >= 0 && context > load && entry.indexOf("initPlatform(") > context);
});
