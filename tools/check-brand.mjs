import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
const read = path => readFileSync(resolve(process.argv[2] || ".", path));
const web = "apps/web/";
const manifest = JSON.parse(read(web+"res/manifest.json"));
assert.equal(manifest.name,"Nexora");
assert.equal(manifest.short_name,"Nexora");
for(const {src,sizes} of manifest.icons) {
    const data=read(web+"res/"+src);
    assert.equal(data.readUInt32BE(16)+"x"+data.readUInt32BE(20), sizes);
}
assert.match(read(web+"src/vector/index.html").toString(),/<title>Nexora<\/title>/);
assert.match(read(web+"src/SdkConfig.ts").toString(),/brand: "Nexora"/);
assert.equal(JSON.parse(read(web+"config.sample.json")).brand,"Nexora");
for(const p of ["res/themes/element/img/logos/element-logo.svg","res/img/element-desktop-logo.svg","src/vector/mobile_guide/assets/element-logo.svg"]) assert.match(read(web+p).toString(),/Nexora/);
assert.doesNotMatch(read(web+"res/css/structures/auth/_MessengerAuth.pcss").toString(),/hue-rotate/);
assert.deepEqual(read(web+"res/vector-icons/1024.png"),read("apps/desktop/build/icon.png"));
console.log("Web, PWA, auth, desktop and "+manifest.icons.length+" icon sizes passed");
