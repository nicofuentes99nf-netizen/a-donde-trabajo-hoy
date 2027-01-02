# Firebase de Turnito

- `firestore.rules`: reglas de la base. Se publican a mano en Firebase → Firestore Database → Reglas.
- `rules.test.mjs`: pruebas de las reglas con el emulador.
- `app.e2e.js`: prueba de punta a punta de la app (entrar, legajo, subir datos, sincronizar, sin internet, cerrar sesión) contra los emuladores de Auth y Firestore.
- `admin.e2e.js`: prueba con dos cuentas (empleado y admin): turno compartido, pestaña Admin, asignar uno, varios días y por Excel, editar y borrar turnos desde Admin, cartel de asignados y ranking.
- `rutas.e2e.js`: prueba con dos cuentas de las rutas de flete asignadas: el admin asigna, edita y cancela; el empleado ve el aviso, la ruta se ordena en su celu, marca paradas y el admin ve el avance; las de días pasados se borran solas. Con `VIDEO=carpeta` graba los dos celus.
- `emergencias.e2e.js`: prueba con un empleado y dos admins del aviso de emergencia a los supervisores. Esa parte está apagada en la app (`EM_SUP`); la prueba usa una copia con `EM_SUP` prendido.
- `avisos.test.mjs`: prueba del servidor de avisos con la app cerrada (`functions/avisos.js`): sesiones, permisos, textos, tandas y fallas.
- Las pruebas usan la app de Android; con `URL=http://...` prueban la versión web (por ejemplo `sitio/` servido con `python3 -m http.server`).
- Los admins se marcan en la consola: colección `admins`, ID del documento = mail en minúsculas.

Las pruebas de la app necesitan un `fbtest.js` armado desde `tools/firebase/entry.js` más `connectAuthEmulator` y `connectFirestoreEmulator`.

```sh
npm install firebase-tools @firebase/rules-unit-testing firebase
npx firebase emulators:exec --only firestore --project turnito-test "node rules.test.mjs"
npx firebase emulators:exec --only firestore,auth --project turnito-e881b "node app.e2e.js"
npx firebase emulators:exec --only firestore,auth --project turnito-e881b "node admin.e2e.js"
npx firebase emulators:exec --only firestore,auth --project turnito-e881b "node rutas.e2e.js"
npx firebase emulators:exec --only firestore,auth --project turnito-e881b "node emergencias.e2e.js"
npx firebase emulators:exec --only firestore --project turnito-e881b "node avisos.test.mjs"
```

## Servidor de avisos

`functions/avisos.js` es una función de Cloudflare Pages: se publica sola junto con la web y queda en `https://turnito-ck2.pages.dev/avisos`
(abierta en el navegador dice si está lista o qué le falta). Necesita el secreto `FIREBASE_CLAVE` en Cloudflare → Workers y Pages → `turnito` →
Settings → Variables and Secrets: el `.json` entero de la cuenta de servicio (Firebase → Configuración del proyecto → Cuentas de servicio).
Un secreto nuevo empieza a andar con la publicación siguiente. Esa clave abre toda la base: nunca va en el repositorio.
