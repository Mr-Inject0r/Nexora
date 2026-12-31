<p align="center"><img src="assets/branding/mark.png" alt="" width="108"></p>
<h1 align="center">Nexora Matrix Messenger</h1>
<p align="center">Keep your Matrix groups and chat in Persian or English, even if your friends use a different Matrix app.</p>
<p align="center"><strong><a href="https://mr-inject0r.github.io/Nexora/">Open Nexora Web</a> · <a href="https://github.com/Mr-Inject0r/Nexora/releases/download/v0.1.0-beta.1/Nexora-Setup.exe">Windows Setup</a></strong> · <a href="https://mr-inject0r.github.io/Nexora/en/">About Nexora</a> · <a href="README.fa.md">راهنمای فارسی</a> · <a href="#downloads">Downloads</a> · <a href="docs/BUILD.md">Build from source</a> · <a href="https://github.com/Mr-Inject0r/Nexora/issues">Report a bug</a></p>

<p align="center">
  <img src="assets/screens/android.png" width="27%" alt="Android login">
  <img src="assets/screens/chat.png" width="28%" alt="Persian chat">
  <img src="assets/screens/menu.png" width="30%" alt="Reactions">
</p>

**Your group can keep using the app they like.** Matrix is a network that connects compatible messaging apps and servers. If your study group uses Element, a Matrix app, you can sign in to Nexora with the same account and share your notes in the existing group. Your classmates can read and reply in Element.

Nexora builds on [Element Web](https://github.com/element-hq/element-web) with a layout inspired by Telegram Web. Select Persian for right-to-left navigation and the built-in Vazir font. You can also open Nexora directly in a browser without installing anything.

## Downloads

**[0.1.0 Beta 1](https://github.com/Mr-Inject0r/Nexora/releases/tag/v0.1.0-beta.1)** is a preview for testing. The Android build uses a debug signature and the Windows executables are unsigned. Use a test account.

| Platform | Download | Requirements |
| --- | --- | --- |
| Android | [Universal APK](https://github.com/Mr-Inject0r/Nexora/releases/download/v0.1.0-beta.1/Nexora-android-universal.apk) | Android 8+ with a current WebView, ARM or x86 |
| Browser | [Launch Nexora](https://mr-inject0r.github.io/Nexora/) | Choose **Install app** in a supported browser or **Add to Home Screen** on iOS |
| Windows Setup | [Universal installer](https://github.com/Mr-Inject0r/Nexora/releases/download/v0.1.0-beta.1/Nexora-Setup.exe) · [SHA-256](Nexora-Setup.exe.sha256) | English and Persian, automatic x64 / ARM64 / x86 selection, WebView2 and .NET Framework 4.8.1 |
| Windows portable | [x64](https://github.com/Mr-Inject0r/Nexora/releases/download/v0.1.0-beta.1/Nexora-win-x64.zip) · [ARM64](https://github.com/Mr-Inject0r/Nexora/releases/download/v0.1.0-beta.1/Nexora-win-arm64.zip) · [x86](https://github.com/Mr-Inject0r/Nexora/releases/download/v0.1.0-beta.1/Nexora-win-x86.zip) | .NET Framework 4.8.1 and WebView2 Runtime |
| Web and PWA | [Self-hosted web ZIP](https://github.com/Mr-Inject0r/Nexora/releases/download/v0.1.0-beta.1/Nexora-web.zip) | HTTPS origin and a modern browser |

For Setup use the separate checksum above. Compare the other downloads with [SHA256SUMS.txt](SHA256SUMS.txt) using `Get-FileHash` or `sha256sum`. The desktop and Android apps bundle the web UI. Background notifications and external sign-in redirects can differ from a browser.

The GitHub Pages demo shares its browser origin with other projects under mr-inject0r.github.io. Use a dedicated origin for sensitive accounts.

## First conversation

1. [Open Nexora in your browser](https://mr-inject0r.github.io/Nexora/) or run `Nexora-Setup.exe` on Windows. For the portable edition, extract the entire archive and run `Nexora.exe`. On Android, install the APK. To self-host, serve the extracted files from a dedicated HTTPS origin, then select **Install app** or **Add to Home Screen** where supported.
2. Choose a language. Leave **matrix.org** selected or press **Edit** to enter your homeserver. Sign in or create an account if the server allows registration.
3. Open an existing group or ask a friend for a Matrix room invitation. Telegram accounts and chats do not transfer to Nexora.

<details>
<summary>Windows sign-in screen</summary>

![Nexora in WebView2](assets/screens/windows.png)

</details>

Chat previews use sample conversations. A Matrix homeserver handles authentication, sync and registration. No Telegram account is involved. See [the bundled configuration](clients/config.json) for integration services. Never include access tokens, recovery keys or private messages in bug reports.

## Development and attribution

[Build instructions](docs/BUILD.md) reconstruct the web source from [a pinned Element revision](https://github.com/element-hq/element-web/tree/a54100448e47af8fac256523e7b0b3d76e5a68f5), [the patch](element-web.patch) and [additional files](overlay). [Android and Windows clients](clients) ship in this repository. Include the platform, version, language and steps to reproduce when [opening an issue](https://github.com/Mr-Inject0r/Nexora/issues/new).

Nexora is an independent distribution. Original copyright notices and file-specific licenses apply. See [AGPL v3](LICENSE-AGPL-3.0), [GPL v3](LICENSE-GPL-3.0), [Telegram Web Z credits](docs/WEB-Z.md) and [Vazir's OFL](docs/Vazir-OFL.txt). Windows archives also include the WebView2 SDK license.
