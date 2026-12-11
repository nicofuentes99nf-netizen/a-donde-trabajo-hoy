#!/bin/sh
# Arma el APK sin Android SDK. Requiere: aapt2, android-34.jar, dx.jar, uber-apk-signer.
# Uso: KS=ruta/a/firma.jks KSPASS=... VCODE=7 VNAME=1.5 ./build.sh
set -e
cd android; rm -rf build; mkdir -p build/classes build/gen build/out
aapt2 compile --dir res -o build/res.zip
aapt2 link -I android-34.jar --manifest AndroidManifest.xml --min-sdk-version 24 --target-sdk-version 34 \
  --version-code "$VCODE" --version-name "$VNAME" -A assets -0 woff2 -0 webp --java build/gen -o build/unsigned.apk build/res.zip
javac -source 8 -target 8 -bootclasspath android-34.jar -d build/classes $(find src build/gen -name '*.java')
java -cp dx.jar com.android.dx.command.Main --dex --output=build/classes.dex build/classes
(cd build && zip -q unsigned.apk classes.dex)
java -jar uber-apk-signer.jar -a build/unsigned.apk -o build/out --ks "$KS" --ksAlias adondetrabajo --ksPass "$KSPASS" --ksKeyPass "$KSPASS"
