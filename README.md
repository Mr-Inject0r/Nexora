<p align="center"><img src="assets/branding/mark.png" alt="" width="108"></p>
<h1 align="center">Nexora</h1>
<p align="center">A mobile-first Matrix messenger with Persian and English side by side.</p>
<p align="center"><a href="README.fa.md">راهنمای فارسی</a> · <a href="#downloads">Downloads</a> · <a href="docs/BUILD.md">Build from source</a> · <a href="https://github.com/Mr-Inject0r/Nexora/issues">Report a bug</a></p>

<p align="center">
  <img src="assets/screens/android.png" width="27%" alt="Android login">
  <img src="assets/screens/chat.png" width="28%" alt="Persian chat">
  <img src="assets/screens/menu.png" width="30%" alt="Reactions">
</p>

Nexora brings a Telegram Web Z–inspired interface to [Element Web](https://github.com/element-hq/element-web). Keep your Matrix account, rooms and spaces. Choose a homeserver at sign-in and switch languages without installing a font. Persian uses local Vazir with right-to-left navigation.

## Downloads

**[0.1.0 Beta 1](https://github.com/Mr-Inject0r/Nexora/releases/tag/v0.1.0-beta.1)** is a preview for testing. The Android build uses a debug signature and the Windows executables are unsigned. Use a test account.

| Platform | Download | Requirements |
| --- | --- | --- |
| Android | [Universal APK](https://github.com/Mr-Inject0r/Nexora/releases/download/v0.1.0-beta.1/Nexora-android-universal.apk) | Android 8+ with a current WebView, ARM or x86 |
| Windows | [x64](https://github.com/Mr-Inject0r/Nexora/releases/download/v0.1.0-beta.1/Nexora-win-x64.zip) · [ARM64](https://github.com/Mr-Inject0r/Nexora/releases/download/v0.1.0-beta.1/Nexora-win-arm64.zip) · [x86](https://github.com/Mr-Inject0r/Nexora/releases/download/v0.1.0-beta.1/Nexora-win-x86.zip) | .NET Framework 4.8.1 and WebView2 Runtime |
| Web and PWA | [Self-hosted web ZIP](https://github.com/Mr-Inject0r/Nexora/releases/download/v0.1.0-beta.1/Nexora-web.zip) | HTTPS origin and a modern browser |

Compare the downloaded file with [SHA256SUMS.txt](SHA256SUMS.txt) using `Get-FileHash` or `sha256sum`. The desktop and Android apps bundle the web UI. Background notifications and external sign-in redirects can differ from a browser.

## First conversation

1. On Windows, extract the entire archive and run `Nexora.exe`. On Android, install the APK. For the web, serve the extracted files from a dedicated HTTPS origin, then select **Install app** or **Add to Home Screen** where supported.
2. Choose a language. Leave **matrix.org** selected or press **Edit** to enter your homeserver. Sign in or create an account if the server allows registration.
3. Open a room. Swipe a message to reply or hold it for reactions and actions. Tap the room header for details. Use the moon button on the sign-in screen to switch themes.

<details>
<summary>Windows sign-in screen</summary>

![Nexora in WebView2](assets/screens/windows.png)

</details>

Chat previews use sample conversations. A Matrix homeserver handles authentication, sync and registration. No Telegram account is involved. See [the bundled configuration](clients/config.json) for integration services. Never include access tokens, recovery keys or private messages in bug reports.

## Development and attribution

[Build instructions](docs/BUILD.md) reconstruct the web source from [a pinned Element revision](https://github.com/element-hq/element-web/tree/a54100448e47af8fac256523e7b0b3d76e5a68f5), [the patch](element-web.patch) and [additional files](overlay). [Android and Windows clients](clients) ship in this repository. Include the platform, version, language and steps to reproduce when [opening an issue](https://github.com/Mr-Inject0r/Nexora/issues/new).

Nexora is an independent distribution. Original copyright notices and file-specific licenses apply. See [AGPL v3](LICENSE-AGPL-3.0), [GPL v3](LICENSE-GPL-3.0), [Telegram Web Z credits](docs/WEB-Z.md) and [Vazir's OFL](docs/Vazir-OFL.txt). Windows archives also include the WebView2 SDK license.
