# firebase.js de Turnito

`android/assets/firebase.js` es Firebase (Auth + Firestore) armado en un solo archivo, para que la app no dependa de internet para cargarlo.

Para regenerarlo (Firebase 13.5.1):

```sh
mkdir /tmp/fb && cd /tmp/fb && npm init -y && npm install firebase@13.5.1 esbuild
NODE_PATH=/tmp/fb/node_modules ./node_modules/.bin/esbuild RUTA/tools/firebase/entry.js --bundle --minify \
  --format=iife --global-name=TurnitoFB --target=es2019 --legal-comments=none --outfile=RUTA/android/assets/firebase.js
```
