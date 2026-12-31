# Build Nexora

Use a short checkout path, Git, Python 3.11+, Node 22.18+ and pnpm 12.30.1. Run commands from the repository root. The preparation step creates a new upstream directory and refuses to overwrite an existing checkout.

```sh
python tools/prepare.py
node tools/check-brand.mjs upstream
cd upstream
pnpm install --frozen-lockfile
pnpm exec nx run element-web:test:unit:prepare
cd apps/web
pnpm exec webpack-cli --mode production --devtool false --output-path ../../../web-out
cd ../../..
python tools/package-web.py web-out
```

Always start with an empty web-out directory. The packager uses clients/config.json and omits upstream app association files. Serve the extracted Nexora-web.zip from a dedicated HTTPS origin. Preserve the directory structure. Review homeserver, integration and call settings before hosting. See [Element deployment guidance](https://github.com/element-hq/element-web/tree/a54100448e47af8fac256523e7b0b3d76e5a68f5/docs).

## Platform packages on Windows

Use a fresh clients/build directory for each build. The two targets share the same web ZIP.

* Android requires JDK 17, Android SDK platform 36, Build Tools 36.0.0 and ANDROID_HOME or the default SDK path. The test signer expects the standard local Android debug keystore under your home directory. Keep signing keys outside the repository. This build is for development only.
* Windows requires Python Pillow, .NET SDK 9.0.300 and .NET Framework 4.8.1 reference assemblies in their default locations. Install the WebView2 Runtime to run the app. The build checks the SDK package hash.

```powershell
curl.exe -fL https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.3179.45/microsoft.web.webview2.1.0.3179.45.nupkg -o clients/webview2.nupkg
python clients/build.py android windows
python clients/verify.py android windows
```

Omit either target to build only the other. The verifier compares all web files inside each package, checks the Windows executable and loader architectures and confirms that the APK contains DEX with no native libraries. Build outputs appear under clients/dist. The QA executable in clients/build is excluded from release archives.

The earlier MatrixChat Android identifier and Windows profile path remain unchanged for local upgrades. Back up your Matrix recovery key before switching builds. The desktop app uses a local WebView2 origin. The Android app uses WebView asset interception.

## Windows installer

Use the three portable archives from the same release in clients/dist and matching SHA256SUMS.txt. Install Inno Setup 6.7.3 and Pillow. The Persian translation comes from Peyman Mohammadi in the Inno Setup repository. The build verifies its pinned hash and compares all shared files before packaging.

```powershell
New-Item -ItemType Directory -Force clients/build
curl.exe -fL https://raw.githubusercontent.com/jrsoftware/issrc/is-6_7_3/Files/Languages/Unofficial/Farsi.isl -o clients/build/Farsi.isl
python clients/setup.py "C:\Program Files (x86)\Inno Setup 6\ISCC.exe"
Get-FileHash clients/dist/Nexora-Setup.exe
```

Adjust the compiler path for a per-user installation. Run the installer on a clean test machine and compare the installed tree using `python clients/verify-setup.py "path-to-installation" x64` with the appropriate CPU name. The installer runs per user, includes an uninstaller and leaves Matrix profile data outside its installation directory.

## GitHub Pages

Run `python tools/pages.py clients/build/site` with the release ZIP at the repository root. Publish the resulting directory alone to the root of the gh-pages branch. The manifest, asset URLs and service worker use relative paths. Confirm the active scope is /Nexora/ and check installability in a regular browser window.

The Pages build generates public product guides at en/ and fa/ along with sitemap.xml. Run `python tools/check_seo.py clients/build/site` before publishing. If the deployment address changes, update the public origin, hostname config and release URLs in the Pages tools and both READMEs.

## Bilingual copy

Edit both languages together in `tools/introduction.py` and run `python tools/introduction.py` to refresh both README files. The public pages use the same text. Keep the commands in the two self-hosting guides identical. The Pages check verifies the README sections and guide commands.
