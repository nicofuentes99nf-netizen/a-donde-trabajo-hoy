# Firebase de Turnito

- `firestore.rules`: reglas de la base. Se publican a mano en Firebase → Firestore Database → Reglas.
- `rules.test.mjs`: pruebas de las reglas con el emulador.
- `app.e2e.js`: prueba de punta a punta de la app (entrar, legajo, subir datos, sincronizar, sin internet, cerrar sesión) contra los emuladores de Auth y Firestore.
- `admin.e2e.js`: prueba con dos cuentas (empleado y admin): turno compartido, pestaña Admin, asignar uno, varios días y por Excel, editar y borrar turnos desde Admin, cartel de asignados y ranking.
- Las dos pruebas usan la app de Android; con `URL=http://...` prueban la versión web (por ejemplo `sitio/` servido con `python3 -m http.server`).
- Los admins se marcan en la consola: colección `admins`, ID del documento = mail en minúsculas.

Las pruebas de la app necesitan un `fbtest.js` armado desde `tools/firebase/entry.js` más `connectAuthEmulator` y `connectFirestoreEmulator`.

```sh
npm install firebase-tools @firebase/rules-unit-testing firebase
npx firebase emulators:exec --only firestore --project turnito-test "node rules.test.mjs"
npx firebase emulators:exec --only firestore,auth --project turnito-e881b "node app.e2e.js"
npx firebase emulators:exec --only firestore,auth --project turnito-e881b "node admin.e2e.js"
```
