# Nexora for Android

[فارسی](README.fa.md)

This preview uses React Native 0.87.1 with Hermes, Kotlin and the [Matrix Rust SDK](https://github.com/matrix-org/matrix-rust-sdk) via the Android bindings (26.07.28). The app has no embedded browser. The SDK talks to the homeserver directly using Matrix sync v2. The app stores the session and database password using Android Keystore. OAuth and SSO use the system browser, with the result passed to the SDK.

## Version 0.4

Use **Rooms** to create a private room or explore your server’s public directory. **Spaces** groups related rooms together. In **People**, search by name or full Matrix ID and pick up an existing conversation.

Tap a room title to see members, invite someone or edit the topic if permitted. Inside a space, use the top menu to link a room or subspace. Unlinking keeps the room intact. Private chat rooms created here use end-to-end encryption. Space metadata is separate.

People searches existing direct conversations locally. Choosing server search or submitting on the keyboard sends the term to your homeserver. The app does not import your phone contacts.

This APK updates the native 0.3 package. The separate package mentioned below is version 0.2.

## Before installing

The package name is `app.matrixchat.nexora`. It installs beside the previous `app.matrixchat.mobile` package. **Keep the old client and your recovery key.** There is no automatic transfer of sessions, drafts or room keys. The release variant uses a development signature. Use a test account.

Choose your server (matrix.org by default), then use an available sign-in method. Account creation is available for OAuth servers advertising the create prompt. The menu offers history recovery with your Matrix recovery key. Tap the pencil for a direct conversation or to join a room by alias. Swipe left to reply and hold for message actions. Attachments are limited to 16 MiB. Read receipts use the private Matrix receipt type.

This is an Android preview. Calls, voice recording, background push notifications, interactive device verification, advanced moderation and full Element feature parity are not included. The layout follows the classic two-line [Telegram Android dialog list](https://github.com/TelegramMessenger/Telegram-Android/blob/6121048fa20114a8a44534ffad0758a5587be63d/TMessagesProj/src/main/java/org/telegram/ui/Cells/DialogCell.java). It uses Nexora artwork and [Lucide icons](LICENSE-Lucide.txt). The [Android certificate verifier](https://github.com/element-hq/element-x-android/blob/develop/libraries/matrix/impl/src/main/kotlin/org/rustls/platformverifier/CertificateVerifier.kt) retains its MIT notice.

## Build

Use Node 22.22+ or 24, npm, Python 3 with fonttools and brotli, JDK 17, Gradle 9.4.1, Android SDK 36, CMake 3.22.1 and NDK 28.2.13676358. Set ANDROID_HOME and JAVA_HOME. Run from this directory in a fresh checkout.

```sh
npm ci --ignore-scripts
npm test
python prepare.py
npm run bundle
cd android
gradle :app:assembleRelease
```

Find the universal APK under `android/app/build/outputs/apk/release/`. The native sources, icons and bundled JS are independent of the web distribution. Repeat preparation and bundling after changing resources or JavaScript. Replace the development signing configuration for production distribution.
