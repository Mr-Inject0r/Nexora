<p align="center"><img src="assets/branding/mark.png" alt="" width="108"></p>
<h1 align="center">Nexora Matrix Messenger</h1>
<p align="center">Choose who hosts your account and chat across the Matrix network in Persian or English.</p>
<p align="center"><strong><a href="https://mr-inject0r.github.io/Nexora/">Open Nexora Web</a> · <a href="https://github.com/Mr-Inject0r/Nexora/releases/download/v0.1.0-beta.1/Nexora-Setup.exe">Windows Setup</a> · <a href="docs/SELF-HOST.md">Self-host Matrix</a></strong> · <a href="https://mr-inject0r.github.io/Nexora/en/">About Nexora</a> · <a href="README.fa.md">راهنمای فارسی</a> · <a href="#downloads">Downloads</a> · <a href="docs/BUILD.md">Build from source</a> · <a href="https://github.com/Mr-Inject0r/Nexora/issues">Report a bug</a></p>

<p align="center">
  <img src="assets/screens/android.png" width="27%" alt="Android login">
  <img src="assets/screens/chat.png" width="28%" alt="Persian chat">
  <img src="assets/screens/menu.png" width="30%" alt="Reactions">
</p>

<!-- nexora-intro -->

## Why use Nexora?

You can switch to Nexora without asking your friends to switch with you. If you already use Element, sign in with the same Matrix account on the same server. Your groups are still there, and your friends can keep using Element.

Element is an open-source messaging app for the Matrix network. We built Nexora on its web version and adapted the layout for Persian readers. Choose Persian for right-to-left menus and chats in the Vazir font. The layout takes inspiration from Telegram, but Telegram accounts and messages do not transfer.

## Do I need my own server?

No. Choose a public server. Check who runs it and whether you need an invitation to sign up. Matrix is decentralized, which means independent providers can connect to one another, much like email services do.

For example, your team can host accounts on its own domain. A contractor can join a project discussion with an account from another server if both servers allow this connection, called federation.

## Can the server read my messages?

When end-to-end encryption is on, your device encrypts each message before sending it. The recipients’ devices decrypt it. Server administrators cannot read the encrypted text, but they may still see who belongs to the room and when people send messages.

When a group spans several servers, each may keep a copy of the messages. Encrypted messages stay encrypted on those servers. A recipient can still share what they read.

Before sharing anything sensitive, check that encryption is on and verify the other person’s device. Store your recovery key somewhere private.

## What if I want to run my own server?

With your own server, you decide who can create an account. You’re also responsible for backups and updates. The guide shows how to install Synapse with Docker Compose, set up HTTPS, create your first Matrix account and sign in to Nexora.

Synapse manages accounts and delivers messages. Nexora is the app you use to chat.

**[Set up your own Matrix server](docs/SELF-HOST.md)**

<!-- /nexora-intro -->

## Downloads

**[Android 0.5 preview · Native Matrix client](https://github.com/Mr-Inject0r/Nexora/releases/download/v0.5.0-beta.1/Nexora-Native-android.apk)** · [SHA-256](https://github.com/Mr-Inject0r/Nexora/releases/download/v0.5.0-beta.1/Nexora-Native-android.apk.sha256) · [Build and limitations](mobile/README.md)

<p align="center">
  <img src="assets/screens/native-rooms.png" width="29%" alt="Rooms">
  <img src="assets/screens/native-space.png" width="29%" alt="Inside a space">
  <img src="assets/screens/native-people.png" width="29%" alt="People search">
</p>

Android emulator screenshots from a test build with sample conversations.

Use **Rooms** to create a private room or explore your server’s public directory. **Spaces** groups related rooms together. In **People**, search by name or full Matrix ID and pick up an existing conversation.

Nexora now connects directly to Matrix through the native Rust SDK. No WebView is bundled. Some servers use the system browser for authorization.

The microphone beside the composer records voice notes. The phone and camera buttons open native MatrixRTC calls. In the menu, you can verify a device, set a six-digit app PIN and turn on background message alerts.

**Preview limitations.** Calls require a compatible MatrixRTC service and run on ARM and x86_64. The APK also supports 32-bit x86 for messaging. Background sync shows a persistent notification and stops if Android kills the process. Use a test account and keep your recovery key. This development-signed APK updates native 0.4.

[Previous Android 0.2 release](https://github.com/Mr-Inject0r/Nexora/releases/tag/v0.2.0-beta.1)

**[0.1.0 Beta 1](https://github.com/Mr-Inject0r/Nexora/releases/tag/v0.1.0-beta.1)** is a preview for testing. The Android build uses a debug signature and the Windows executables are unsigned. Use a test account.

| Platform | Download | Requirements |
| --- | --- | --- |
| Android | [Universal APK](https://github.com/Mr-Inject0r/Nexora/releases/download/v0.1.0-beta.1/Nexora-android-universal.apk) | Android 8+ with a current WebView, ARM or x86 |
| Browser | [Launch Nexora](https://mr-inject0r.github.io/Nexora/) | Choose **Install app** in a supported browser or **Add to Home Screen** on iOS |
| Windows Setup | [Universal installer](https://github.com/Mr-Inject0r/Nexora/releases/download/v0.1.0-beta.1/Nexora-Setup.exe) · [SHA-256](Nexora-Setup.exe.sha256) | English and Persian, automatic x64 / ARM64 / x86 selection, WebView2 and .NET Framework 4.8.1 |
| Windows portable | [x64](https://github.com/Mr-Inject0r/Nexora/releases/download/v0.1.0-beta.1/Nexora-win-x64.zip) · [ARM64](https://github.com/Mr-Inject0r/Nexora/releases/download/v0.1.0-beta.1/Nexora-win-arm64.zip) · [x86](https://github.com/Mr-Inject0r/Nexora/releases/download/v0.1.0-beta.1/Nexora-win-x86.zip) | .NET Framework 4.8.1 and WebView2 Runtime |
| Web and PWA | [Self-hosted web ZIP](https://github.com/Mr-Inject0r/Nexora/releases/download/v0.1.0-beta.1/Nexora-web.zip) | HTTPS origin and a modern browser |

Use the dedicated checksums above for Setup and the native Android preview. Compare the other downloads with [SHA256SUMS.txt](SHA256SUMS.txt) using `Get-FileHash` or `sha256sum`. The desktop and older Android packages bundle the web UI. Background notifications and external sign-in redirects can differ from a browser.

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
