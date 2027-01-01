# Nexora for Android

[فارسی](README.fa.md)

This preview uses React Native 0.87.1 with Hermes, Kotlin and the [Matrix Rust SDK](https://github.com/matrix-org/matrix-rust-sdk) via the Android bindings (26.12.17). The app has no embedded browser. The SDK talks to the homeserver directly using Matrix sync v2. The app stores the session and database password using Android Keystore. OAuth and SSO use the system browser, with the result passed to the SDK.

## Nexora Android 0.5 Beta 1

The microphone beside the composer records voice notes. The phone and camera buttons open native MatrixRTC calls. In the menu, you can verify a device, set a six-digit app PIN and turn on background message alerts.

**Preview limitations.** Calls require a compatible MatrixRTC service and run on ARM and x86_64. The APK also supports 32-bit x86 for messaging. Background sync shows a persistent notification and stops if Android kills the process. Use a test account and keep your recovery key. This development-signed APK updates native 0.4.

- **Calls** use [Element Call Android 0.2.0](https://github.com/element-hq/element-call-android/tree/v0.2.0) and MatrixRTC 0.6.1. The Android hook in `org/matrix/rustsdk/Android.kt` and the Matrix adapter under `android/app/src/main/java/io/element/android/call/sample/matrix` come from that release (Element Creations Ltd., AGPL-3.0-only, see [license](../LICENSE-AGPL-3.0)), adapted for SDK 26.12.17. Your server needs MatrixRTC discovery and a compatible LiveKit deployment.
- **Voice** records AAC up to 10 minutes. Send before the limit. Discarding, leaving the chat or switching away stops recording and discards the unsent note.
- **Background alerts** use foreground sync without FCM. Opening Nexora again resumes listening after a process stop. The notice omits names and message text.
- **Device verification** uses Matrix SAS. Compare all the emoji or numbers in the same order on a trusted device before confirming. Reject any mismatch.
- **PIN** locks the interface after leaving the app. It is independent of your Matrix password and recovery key. There is no PIN recovery. Preserve your recovery key before enabling the lock.

On an x86_64 emulator and simulated homeserver, we checked receipt of a voice upload, playback start, a background message alert and PIN locking. The call lobby and camera and microphone controls worked. The test server had no LiveKit transport, so the call could not connect. The verification request returned an error on the test account. Both flows still need end-to-end testing with a compatible homeserver and a second device. On matrix.org we tested login and registration discovery only. This preview does not cover all Element features.

## Rooms, Spaces and People

Use **Rooms** to create a private room or explore your server’s public directory. **Spaces** groups related rooms together. In **People**, search by name or full Matrix ID and pick up an existing conversation.

Tap a room title to see members, invite someone or edit the topic if permitted. Inside a space, use the top menu to link a room or subspace. Unlinking keeps the room intact. Private chat rooms created here use end-to-end encryption. Space metadata is separate.

People searches existing direct conversations locally. Choosing server search or submitting on the keyboard sends the term to your homeserver. The app does not import your phone contacts.

The separate package mentioned below is version 0.2.

## Before installing

The package name is `app.matrixchat.nexora`. It installs beside the previous `app.matrixchat.mobile` package. **Keep the old client and your recovery key.** There is no automatic transfer of sessions, drafts or room keys. The release variant uses a development signature. Use a test account.

Choose your server (matrix.org by default), then use an available sign-in method. Account creation is available for OAuth servers advertising the create prompt. The menu offers history recovery with your Matrix recovery key. Tap the pencil for a direct conversation or to join a room by alias. Swipe left to reply and hold for message actions. Attachments are limited to 16 MiB. Read receipts use the private Matrix receipt type.

The layout follows the classic two-line [Telegram Android dialog list](https://github.com/TelegramMessenger/Telegram-Android/blob/6121048fa20114a8a44534ffad0758a5587be63d/TMessagesProj/src/main/java/org/telegram/ui/Cells/DialogCell.java). It uses Nexora artwork and [Lucide icons](LICENSE-Lucide.txt). The [Android certificate verifier](https://github.com/element-hq/element-x-android/blob/develop/libraries/matrix/impl/src/main/kotlin/org/rustls/platformverifier/CertificateVerifier.kt) retains its MIT notice.

## Build

Use Node 22.22+ or 24, npm, Python 3 with fonttools and brotli, JDK 17, Gradle 9.4.1, Android SDK 37, CMake 3.22.1 and NDK 28.2.13676358. Set ANDROID_HOME and JAVA_HOME. Run from this directory in a fresh checkout.

```sh
npm ci --ignore-scripts
npm test
python prepare.py
npm run bundle
cd android
gradle :app:assembleRelease
```

Find the universal APK under `android/app/build/outputs/apk/release/`. The native sources, icons and bundled JS are independent of the web distribution. Repeat preparation and bundling after changing resources or JavaScript. Replace the development signing configuration for production distribution.
