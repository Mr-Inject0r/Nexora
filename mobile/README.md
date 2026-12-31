# Nexora for Android

[فارسی](README.fa.md)

The main screens use React Native 0.87.1 with Hermes. Sign-in, account creation, encryption, sync, attachments, calls and advanced tools still use the bundled Element client in an Android WebView. The local message channel passes room summaries, recent message content and user actions between the two interfaces. Use the menu or the chat title for the full client, including older history. The native list shows up to 150 recent messages from the loaded timeline. Read markers are handled in the full client.

This is a preview signed with the Android development key. Keep a recovery key before changing installations. Do not uninstall an existing client just to resolve a signing conflict.

## Build

Use Node 22.22+ or 24, npm, Python 3 with fonttools and brotli, JDK 17, Gradle 9.4.1, Android SDK 36, CMake 3.22.1 and NDK 28.2.13676358. Set ANDROID_HOME and JAVA_HOME. Place [Nexora-web.zip](https://github.com/Mr-Inject0r/Nexora/releases/download/v0.1.0-beta.1/Nexora-web.zip) in the repository root. From this directory run each command in order.

```sh
npm ci --ignore-scripts
npm test
python prepare.py
npm run bundle
cd android
gradle :app:assembleRelease
```

Find the preview under `android/app/build/outputs/apk/release/`. The Gradle release variant currently selects the local debug signing configuration. For distribution use your own protected release signing configuration. Generated assets are ignored by Git. Repeat preparation and bundling after changing the corresponding sources.
