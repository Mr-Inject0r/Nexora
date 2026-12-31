const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const base = "android/app/src/main/java/app/matrixchat/mobile/";
test("Android boots without a web client or web message port", () => {
  const source = fs
    .readdirSync(base)
    .map((f) => fs.readFileSync(base + f, "utf8"))
    .join("\n");
  assert.equal(/WebView|WebMessagePort|postWebMessage|android\.webkit/.test(source), false);
  assert.doesNotMatch(source, /127\.0\.0\.1|localhost|R\.raw\.fixture|addRootCertificates/);
  assert.match(source, /initPlatform\(/);
  assert.match(source, /ClientBuilder\(/);
  assert.doesNotMatch(fs.readFileSync("prepare.py", "utf8"), /extractall|Nexora-web/);
});
test("server selection requires a host and rejects credentials, paths and insecure origins", () => {
  const { server } = require("../model");
  for (const host of [
    "http://insecure.org",
    "https://user:pass@example.org",
    "a/b",
    "a?x",
    "a#x",
    "evil\\net",
    "",
    "a..b",
    "foo:99999",
  ])
    assert.equal(server(host), null);
  assert.equal(server(" matrix.org "), "matrix.org");
  assert.equal(server("https://chat.example.org:8448/"), "https://chat.example.org:8448");
});
test("chat groups respect time, sender and date boundaries", () => {
  const { group } = require("../model");
  const a = { sender: "a", ts: Date.UTC(2024, 1, 1, 8) };
  assert.ok(group(a, { ...a, ts: a.ts + 5000 }));
  assert.ok(!group(a, { ...a, sender: "b" }));
  assert.ok(!group(a, { ...a, ts: a.ts + 301000 }));
  assert.ok(!group(a, null));
});
