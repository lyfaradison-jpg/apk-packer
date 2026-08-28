# APK Packer

This repository contains an Android app template (Kotlin) and a Node.js CLI packer that packages a local HTML folder or ZIP into an Android APK (debug build). The resulting APK uses a WebView to host the local site and can request runtime permissions from the web UI via a JS bridge.

IMPORTANT SECURITY & PERMISSION NOTES
- Dangerous permissions (camera, location, microphone, contacts, etc.) still require user consent at runtime. This tool adds the requested <uses-permission> entries to AndroidManifest.xml, but Android will still prompt the user on-device.
- System/signature-only permissions cannot be granted by packaging alone.
- Do not use this tool for malicious purposes.

Prerequisites (local machine)
- Java JDK 11+
- Android SDK platforms & build-tools for API 33
- Android SDK Platform-Tools (adb)
- Gradle (or use the Gradle wrapper if you add it)
- Node.js (for the packer script)

Quick example
1. Prepare your site as a folder (index.html at root) or as site.zip.
2. Copy or use this repo's android-template as the template.
3. Install Node deps: npm install fs-extra unzipper minimist
4. Run the packer:

   node packer.js --template ./android-template --input ./site.zip --out ./work --package com.lyfaradison.packed --appName "Packed App" --permissions CAMERA,RECORD_AUDIO

5. Build (if the packer didn’t run the build for you): cd android-template && ./gradlew assembleDebug
6. Install the debug APK: adb install -r app/build/outputs/apk/debug/app-debug.apk

What this repo contains
- android-template/: Minimal Android app module (Kotlin) that loads assets/www/index.html in a WebView and exposes a JS bridge to request permissions.
- packer.js: Node.js CLI to copy/unpack your site into the template, inject permissions into the manifest, update applicationId/app label, and run Gradle assembleDebug.
- example web site at android-template/app/src/main/assets/www/index.html

If you want I can add a Gradle wrapper into the template (so builds are consistent across machines).