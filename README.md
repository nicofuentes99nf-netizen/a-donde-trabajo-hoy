# Turnito

(Antes “¿A dónde trabajo hoy?”.) Hecho por Nico Fuentes y Claude “Claudito” · 2026.

App para ver en qué kiosco trabajás hoy, tus horarios, tus horas del mes y cómo llegar a cada kiosco.

## Instalar en Android
Descargá el APK de la última versión en la carpeta [`apk/`](apk/) e instalalo. Cada versión nueva se instala encima de la anterior sin perder datos.

## Contenido
- `android/`: la app de Android (WebView + avisos, alarma, widget).
- `web/`: la versión web.
- `sitio/`: la versión web lista para publicar en Cloudflare Pages (adondetrabajo.pages.dev), instalable en iPhone con "Agregar a inicio".
  `web/` y `sitio/` se arman desde la app de Android con `python3 tools/armar-web.py` (también copia `firebase.js`).
- `firebase/`: reglas de la base de datos y pruebas (ver `firebase/README.md`).
- `apk/`: los APK de cada versión. `apk/A-donde-trabajo-hoy.apk` (y su copia en `sitio/`) es siempre la última, para el botón "Instalar la app de Android" de la web.
- `version.json`: la última versión publicada. La app lo consulta para avisar cuando hay una actualización.
  Desde la 1.8, si el `code` de la app instalada es menor que `min` (o que `code` si no hay `min`), la app se bloquea con una pantalla que solo deja Actualizar. Para que una versión nueva no sea obligatoria, poné `min` con un código anterior. Sin internet la app abre normal.

La clave de firma no está en este repositorio.
