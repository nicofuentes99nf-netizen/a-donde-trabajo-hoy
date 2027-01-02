# Firebase de Turnito

- `firestore.rules`: reglas de la base. Se publican a mano en Firebase → Firestore Database → Reglas.
- `rules.test.mjs`: pruebas de las reglas con el emulador.
- `app.e2e.js`: prueba de punta a punta de la app (entrar, legajo, subir datos, sincronizar, sin internet, cerrar sesión) contra los emuladores de Auth y Firestore.
- `admin.e2e.js`: prueba con dos cuentas (empleado y admin): turno compartido, pestaña Admin, asignar uno, varios días y por Excel, editar y borrar turnos desde Admin, cartel de asignados y ranking.
- `rutas.e2e.js`: prueba con dos cuentas de las rutas de flete asignadas: el admin asigna, edita y cancela; el empleado ve el aviso, la ruta se ordena en su celu, marca paradas y el admin ve el avance; las de días pasados se borran solas. Con `VIDEO=carpeta` graba los dos celus.
- `emergencias.e2e.js`: prueba con un empleado y dos admins del aviso de emergencia a los supervisores. Esa parte está apagada en la app (`EM_SUP`); la prueba usa una copia con `EM_SUP` prendido.
- `fijos.e2e.js`: prueba de los kioscos fijos con un admin y un empleado: horarios de todas las semanas, huecos, francos y quién cubre, avisos de horarios superpuestos, cambios desde la ficha y dos admins a la vez. Con `SHOTS=carpeta` guarda capturas y con `DARK=1` las hace en oscuro.
- `abierto.e2e.js`: prueba de las etiquetas y los filtros Abierto / Cerrado / 24H de Kioscos: los horarios salen de los turnos de los empleados fijos y un empleado los ve. También acepta `SHOTS` y `DARK`.
- `horario-kiosco.test.mjs`: prueba las reglas del horario de cada kiosco (del primero que entra al último que sale, 24 horas si no hay huecos). Corre sola, sin emulador: `node firebase/horario-kiosco.test.mjs`.
- `cambios.e2e.js`: prueba de los cambios de turno con dos empleados y un admin: pedir, aceptar, rechazar, cancelar, aprobar, un turno que cambió en el medio y un día de un kiosco fijo. También acepta `SHOTS` y `DARK`.
- `avisos.test.mjs`: prueba del servidor de avisos con la app cerrada (`functions/avisos.js`): sesiones, permisos, textos, tandas y fallas.
- `avisos.e2e.js`: la app y el servidor juntos: horarios, rutas, cambios de turno y emergencia, qué le llega a cada celu. Usa una copia con `EM_SUP` y `CX_ON` prendidos.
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
npx firebase emulators:exec --only firestore,auth --project turnito-e881b "node fijos.e2e.js"
npx firebase emulators:exec --only firestore,auth --project turnito-e881b "node cambios.e2e.js"
npx firebase emulators:exec --only firestore,auth --project turnito-e881b "node abierto.e2e.js"
npx firebase emulators:exec --only firestore --project turnito-e881b "node avisos.test.mjs"
npx firebase emulators:exec --only firestore,auth --project turnito-e881b "node avisos.e2e.js"
```

## Servidor de avisos

`functions/avisos.js` es una función de Cloudflare Pages: se publica sola junto con la web y queda en `https://turnito-ck2.pages.dev/avisos`
(abierta en el navegador dice si está lista o qué le falta). Necesita el secreto `FIREBASE_CLAVE` en Cloudflare → Workers y Pages → `turnito` →
Settings → Variables and Secrets: el `.json` entero de la cuenta de servicio (Firebase → Configuración del proyecto → Cuentas de servicio).
Un secreto nuevo empieza a andar con la publicación siguiente. Esa clave abre toda la base: nunca va en el repositorio.
