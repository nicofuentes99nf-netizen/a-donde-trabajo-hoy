#!/bin/sh
# Arma el APK con Gradle (desde la 3.0; antes se armaba sin Gradle con aapt2 + dx).
# Requiere: Android SDK (platforms;android-35, build-tools;35.0.0) y Gradle 8.13 o más nuevo.
# Uso: KS=ruta/a/firma.jks KSPASS=... VCODE=22 VNAME=3.0 ./build.sh
# Sale en android/build/outputs/apk/release/Turnito-release.apk
set -e
cd android
gradle --no-daemon assembleRelease
