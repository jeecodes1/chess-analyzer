# Android app (APK)

A tiny Android app that opens the live site full-screen in Chrome
(a "Trusted Web Activity"). Every change pushed to the site shows up in the app
automatically, so you only rebuild the APK to change its name, icon or address.

The built app is `public/blunder-away.apk`, served at
https://jeecodes1.github.io/chess-analyzer/blunder-away.apk

Rebuild (needs the Android SDK):

    KEYSTORE=/path/release.keystore KEYSTORE_PASS=... gradle assembleRelease

Always sign with the same key (kept privately, never in this repo), and raise
`versionCode` in app/build.gradle, otherwise phones refuse to update the app.
