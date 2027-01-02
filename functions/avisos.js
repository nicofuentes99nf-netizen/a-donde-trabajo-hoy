/* Servidor de avisos de Turnito: manda notificaciones a los celus aunque tengan la app cerrada.

   Es una función de Cloudflare Pages: se publica sola con la web y queda en https://turnito-ck2.pages.dev/avisos
   Necesita un solo secreto en Cloudflare, FIREBASE_CLAVE: el archivo .json de la cuenta de servicio de Firebase, entero.
   Esa clave abre toda la base: nunca va en el repositorio ni en la app.

   GET  /avisos   dice si está listo o qué falta (para mirarlo desde el navegador).
   POST /avisos   lo llama la app, con la sesión de Firebase del usuario (Authorization: Bearer ...) y un JSON:
     {t:"tu", us:{uid:{k,n,x}}}    horarios: k = new | mod | del | fijo, n = cuántos, x = {d,k,s,e} si es uno solo. Solo admins.
     {t:"fl", us:{uid:{k,x}}}      rutas de flete: k = new | mod | del, x = {d,h}. Solo admins.
     {t:"cx", id}                  cambio de turno: a quién y qué se avisa sale de cómo está el pedido en la base.
     {t:"em", id} {t:"emok", id}   botón de emergencia y "ya pasó, estoy bien": a todos los admins.
     {t:"ag"}                      no avisa nada: borra los días viejos de la agenda. Lo pide cada celu una vez por día.
   Responde {n: avisos mandados, sig: [uids que faltan]}. Si hay "sig", la app vuelve a pedir solo con esos.

   Los textos se arman acá, así nadie puede mandar el mensaje que quiera. El plan gratis deja 50 pedidos a otros
   servicios por llamada: por eso se mandan de a MAX celus. */

const MAX = 40, POR_PERSONA = 5;
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Max-Age": "86400" };
const JWKS = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
const SCOPE = "https://www.googleapis.com/auth/firebase.messaging https://www.googleapis.com/auth/datastore";

class Falla extends Error { constructor(st, e) { super(e); this.st = st; this.e = e; } }
const json = (o, st) => new Response(JSON.stringify(o), { status: st || 200, headers: { ...CORS, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });

export async function onRequest({ request, env }) {
  try {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    if (request.method === "GET") return await estado(env);
    if (request.method !== "POST") throw new Falla(405, "metodo");
    const sesion = (request.headers.get("Authorization") || "").replace(/^Bearer /, "");
    if (!sesion) throw new Falla(401, "sesion");
    const K = clave(env), yo = await verificar(sesion, K.project_id);
    const txt = await request.text();
    if (txt.length > 200000) throw new Falla(413, "largo");
    let b; try { b = JSON.parse(txt); } catch (e) { throw new Falla(400, "json"); }
    return json(await avisar(K, yo, b || {}));
  } catch (e) {
    if (e instanceof Falla) return json({ e: e.e }, e.st);
    console.error(e && e.stack || e);
    return json({ e: "error" }, 500);
  }
}

/* ---- qué avisar y a quién ---- */
async function avisar(K, yo, b) {
  const base = new Base(K);
  if (b.t === "tu" || b.t === "fl") {
    if (!b.us || typeof b.us !== "object" || Array.isArray(b.us)) throw new Falla(400, "datos");
    if (!await base.esAdmin(yo)) throw new Falla(403, "admin");
    const M = {};
    for (const u of Object.keys(b.us).slice(0, 2000)) if (uidOk(u) && u !== yo.sub) { const m = (b.t === "tu" ? horario : flete)(b.us[u] || {}); if (m) M[u] = m; }
    return mandar(K, base, M);
  }
  if (b.t === "ag") return limpiar(base);
  if (!idOk(b.id)) throw new Falla(400, "datos");
  if (b.t === "cx") return mandar(K, base, await cambio(base, yo, b.id), b.sig);
  if (b.t === "em" || b.t === "emok") return mandar(K, base, await emergencia(base, yo, b.id, b.t === "emok"), b.sig);
  throw new Falla(400, "tipo");
}

const uidOk = u => /^[A-Za-z0-9_-]{6,128}$/.test(u), idOk = s => typeof s === "string" && /^[A-Za-z0-9_-]{4,64}$/.test(s);
const fechaOk = s => typeof s === "string" && /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(new Date(s + "T00:00:00Z")), horaOk = s => typeof s === "string" && /^\d\d:\d\d$/.test(s);
const corto = (s, n) => String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, n);
const nom = s => corto(s, 40).split(" ")[0] || "Un compañero";
const nomL = (s, l) => nom(s) + (corto(l, 10) ? " (" + corto(l, 10) + ")" : "");
const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"], MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const dia = s => { const d = new Date(s + "T00:00:00Z"); return DIAS[d.getUTCDay()] + " " + d.getUTCDate() + " de " + MESES[d.getUTCMonth()]; };
const hs = t => { const [h, m] = t.split(":"); return m === "00" ? String(+h) : +h + ":" + m; };
const turno = t => t ? corto(t.k, 60) + " de " + hs(t.s) + " a " + hs(t.e) : "Franco";
const turnoOk = x => !!x && fechaOk(x.d) && horaOk(x.s) && horaOk(x.e) && !!corto(x.k, 60);

function horario(a) {
  const n = Math.max(1, Math.min(999, Math.floor(+a.n) || 1)), x = n === 1 && turnoOk(a.x) ? a.x : null, det = x ? dia(x.d) + ": " + turno(x) + "." : "";
  const T = { new: n > 1 ? "Te asignaron " + n + " turnos" : "Te asignaron un turno", mod: n > 1 ? "Te cambiaron " + n + " turnos" : "Te cambiaron un turno", del: n > 1 ? "Te borraron " + n + " turnos" : "Te borraron un turno", fijo: "Cambiaron tus horarios" }[a.k];
  if (!T) return null;
  return { title: T, text: a.k === "mod" && det ? "Ahora: " + det : det || "Tocá para ver tus horarios.", ch: "horarios", go: "horarios" };
}
function flete(a) {
  const T = { new: "Tenés una ruta de flete", mod: "Cambiaron tu ruta de flete", del: "Cancelaron tu ruta de flete" }[a.k];
  if (!T) return null;
  const x = a.x && fechaOk(a.x.d) && horaOk(a.x.h) ? a.x : null, c = x ? dia(x.d) + " desde las " + hs(x.h) + "." : "";
  return { title: T, text: (c + (a.k === "del" ? "" : " Tocá para ver la ruta.")).trim() || "Tocá para ver el día.", ch: "horarios", go: "hoy" };
}
async function cambio(base, yo, id) {
  const c = await base.doc("cambios/" + id), M = {};
  if (!c) return M;
  const tag = "cx-" + id + "-" + c.st, d = fechaOk(c.d) ? dia(c.d) : "", ok = { ch: "cambios", go: "horarios", tag };
  if (c.st === "p" && yo.sub === c.de) M[c.pa] = { ...ok, title: nomL(c.dn, c.dl) + " te pide cambiar un turno", text: d + ": dejás " + (c.ps ? "" : "tu ") + turno(c.ps) + " y te toca " + turno(c.ds) + ". Tocá para contestar." };
  else if (c.st === "a" && yo.sub === c.pa) for (const u of await base.admins()) { if (!c.us.includes(u)) M[u] = { ...ok, go: "admin", title: "Cambio de turno para aprobar", text: nomL(c.dn, c.dl) + " y " + nomL(c.pn, c.pl) + ", " + d.toLowerCase() + ". Los dos aceptaron." }; }
  else if (c.st === "no" && !c.by && yo.sub === c.pa) M[c.de] = { ...ok, title: "Cambio rechazado", text: nomL(c.pn, c.pl) + " no aceptó el cambio. " + d + " seguís con tu turno." };
  else if ((c.st === "ok" || (c.st === "no" && c.by)) && !c.us.includes(yo.sub) && await base.esAdmin(yo)) {
    for (const [u, ahora, otro] of [[c.de, c.ps, nomL(c.pn, c.pl)], [c.pa, c.ds, nomL(c.dn, c.dl)]])
      M[u] = c.st === "ok" ? { ...ok, title: "¡Cambio aprobado!", text: d + ": ahora " + (ahora ? "te toca " + turno(ahora) : "tenés Franco") + "." } : { ...ok, title: "Cambio rechazado", text: "Un supervisor no aprobó el cambio con " + otro + ". " + d + " sigue igual." };
  }
  return M;
}
async function emergencia(base, yo, id, fin) {
  const x = await base.doc("emergencias/" + id), M = {};
  if (!x || x.uid !== yo.sub || fin !== !!x.ok || Date.now() - x.at > 36e5 * (fin ? 24 : 2)) return M;
  const h = new Date(x.at - 3 * 36e5).toISOString().slice(11, 16), n = corto(x.n, 40), m = { ch: "emergencia", go: "admin", tag: "em-" + id + (fin ? "-ok" : ""), urg: 1 };
  for (const u of await base.admins()) if (u !== yo.sub) M[u] = fin ? { ...m, title: n + " está bien", text: "Avisó que ya pasó la emergencia" + (x.k ? " en " + corto(x.k, 60) : "") + ".", ch: "emergencia-fin", rep: "em-" + id }
    : { ...m, title: "🚨 Emergencia" + (x.k ? " en " + corto(x.k, 60) : ""), text: n + " apretó el botón de emergencia a las " + h + ". Tocá para ver qué hacer." };
  return M;
}

/* ---- agenda: quedan ayer (turnos de noche y "quién trabaja"), hoy y los días que vienen; lo anterior se borra ----
   La fecha sale del reloj del servidor, en hora de Argentina: el que llama no elige qué se borra. */
let LIMPIO = "";
async function limpiar(base) {
  const ayer = new Date(Date.now() - 27 * 36e5).toISOString().slice(0, 10); let n = 0;
  if (LIMPIO === ayer) return { n, sig: [] };
  for (let i = 0; i < 5; i++) {
    const L = await base.agendaVieja(ayer, 300), B = L.filter(p => { const d = p.split("/").pop().split("_")[0]; return fechaOk(d) && d < ayer; });
    if (B.length) { await base.borrar(B); n += B.length; }
    if (L.length < 300) { LIMPIO = ayer; break; }
    if (!B.length) break;
  }
  return { n, sig: [] };
}

/* ---- mandar: de a MAX celus; los que no entran (o fallan por un rato) vuelven en "sig" ---- */
async function mandar(K, base, M, solo) {
  let U = Object.keys(M).filter(u => uidOk(u) && (!Array.isArray(solo) || solo.includes(u)));
  const sig = U.slice(MAX); U = U.slice(0, MAX);
  if (!U.length) return { n: 0, sig };
  const C = await base.celus(U), L = [], baja = [];
  for (const u of U) {
    const F = Object.entries(C[u] || {}).sort((a, b) => b[1] - a[1]).slice(0, POR_PERSONA).map(x => x[0]);
    if (!F.length) continue;
    if (L.length + F.length > MAX) { sig.push(u); continue; }
    for (const f of F) L.push({ u, f });
  }
  const tk = await llave(K), vez = "h-" + Date.now().toString(36); let n = 0;
  await Promise.all(L.map(async ({ u, f }) => {
    const m = M[u], data = { to: u, title: m.title, text: m.text, ch: m.ch, go: m.go, tag: m.tag || vez };
    if (m.rep) data.rep = m.rep;
    let st = 0, err = "";
    try {
      const r = await fetch("https://fcm.googleapis.com/v1/projects/" + K.project_id + "/messages:send", { method: "POST", headers: { Authorization: "Bearer " + tk, "Content-Type": "application/json" },
        body: JSON.stringify({ message: { fid: f, data, android: { priority: "HIGH", ttl: m.urg ? "7200s" : "172800s" } } }) });
      st = r.status; err = await r.text();
    } catch (e) { err = String(e); }
    if (st === 200) n++;
    else if (st === 404 && /UNREGISTERED/.test(err)) baja.push({ u, f });
    else { console.warn("FCM", st, err.slice(0, 300)); if (!st || st === 429 || st >= 500) { if (!sig.includes(u)) sig.push(u); } else if (st === 401 || st === 403) throw new Falla(503, "permiso"); }
  }));
  if (baja.length) try { await base.borrarCelus(baja); } catch (e) { console.warn(e); }
  return { n, sig };
}

/* ---- base de datos (Firestore por REST, con la cuenta de servicio) ---- */
const val = v => v == null ? null : "stringValue" in v ? v.stringValue : "integerValue" in v ? +v.integerValue : "doubleValue" in v ? v.doubleValue : "booleanValue" in v ? v.booleanValue
  : "mapValue" in v ? obj(v.mapValue.fields) : "arrayValue" in v ? (v.arrayValue.values || []).map(val) : "timestampValue" in v ? Date.parse(v.timestampValue) : null;
const obj = f => { const o = {}; for (const k in f || {}) o[k] = val(f[k]); return o; };
class Base {
  constructor(K) { this.K = K; this.raiz = "projects/" + K.project_id + "/databases/(default)/documents"; }
  async pedir(ruta, body) {
    const r = await fetch("https://firestore.googleapis.com/v1/" + this.raiz + ruta, { method: body ? "POST" : "GET", headers: { Authorization: "Bearer " + await llave(this.K), "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    const t = await r.text();
    if (r.status === 404) return null;
    if (!r.ok) { console.warn("Firestore", r.status, t.slice(0, 300)); throw new Falla(503, r.status === 403 ? "permiso" : "base"); }
    return JSON.parse(t);
  }
  async doc(p) { const d = await this.pedir("/" + p); return d ? obj(d.fields) : null; }
  async esAdmin(yo) { return !!yo.email && yo.email_verified === true && !!await this.pedir("/admins/" + encodeURIComponent(yo.email.toLowerCase()) + "?mask.fieldPaths=x"); }
  /* uids de los admins que tienen celu anotado: la lista de admins es por mail */
  async admins() {
    const d = await this.pedir("/admins?pageSize=90&mask.fieldPaths=x"), mails = ((d && d.documents) || []).map(x => x.name.split("/").pop()), out = [];
    for (let i = 0; i < mails.length; i += 30) {
      const r = await this.pedir(":runQuery", { structuredQuery: { from: [{ collectionId: "celus" }], select: { fields: [{ fieldPath: "__name__" }] }, where: { fieldFilter: { field: { fieldPath: "e" }, op: "IN", value: { arrayValue: { values: mails.slice(i, i + 30).map(m => ({ stringValue: m })) } } } } } });
      for (const x of r || []) if (x.document) out.push(x.document.name.split("/").pop());
    }
    return out;
  }
  async celus(U) {
    const r = await this.pedir(":batchGet", { documents: U.map(u => this.raiz + "/celus/" + u) }), o = {};
    for (const x of r || []) if (x.found) o[x.found.name.split("/").pop()] = obj(x.found.fields).t || {};
    return o;
  }
  async agendaVieja(antes, max) {
    const r = await this.pedir(":runQuery", { structuredQuery: { from: [{ collectionId: "agenda" }], select: { fields: [{ fieldPath: "__name__" }] }, where: { fieldFilter: { field: { fieldPath: "d" }, op: "LESS_THAN", value: { stringValue: antes } } }, limit: max } });
    return (r || []).filter(x => x.document).map(x => x.document.name);
  }
  borrar(L) { return this.pedir(":commit", { writes: L.map(p => ({ delete: p })) }); }
  /* instalaciones que ya no existen (desinstalaron la app): se sacan de la lista */
  borrarCelus(L) {
    const P = {}; for (const { u, f } of L) (P[u] = P[u] || []).push("t.`" + f + "`");
    return this.pedir(":commit", { writes: Object.keys(P).map(u => ({ update: { name: this.raiz + "/celus/" + u, fields: {} }, updateMask: { fieldPaths: P[u] }, currentDocument: { exists: true } })) });
  }
}

/* ---- llaves ---- */
const b64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const utf = s => new TextEncoder().encode(s), RSA = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
function clave(env) {
  if (!env.FIREBASE_CLAVE) throw new Falla(503, "falta-clave");
  let K; try { K = JSON.parse(env.FIREBASE_CLAVE); } catch (e) { throw new Falla(503, "clave-mal"); }
  if (!K || !K.project_id || !K.client_email || !K.private_key) throw new Falla(503, "clave-mal");
  return K;
}
/* permiso de Google para la cuenta de servicio: dura una hora y se reutiliza mientras el servidor siga prendido */
let LL = null;
async function llave(K) {
  const now = Math.floor(Date.now() / 1000);
  if (LL && LL.id === K.private_key_id && LL.exp > now + 120) return LL.p;
  const mia = LL = { id: K.private_key_id, exp: now + 3600, p: pedirLlave(K, now) };
  mia.p.catch(() => { if (LL === mia) LL = null; });
  return mia.p;
}
async function pedirLlave(K, now) {
  let k; try { k = await crypto.subtle.importKey("pkcs8", b64(K.private_key.replace(/-----[^-]+-----|\s/g, "")), RSA, false, ["sign"]); } catch (e) { throw new Falla(503, "clave-mal"); }
  const a = b64u(utf(JSON.stringify({ alg: "RS256", typ: "JWT", kid: K.private_key_id }))) + "." + b64u(utf(JSON.stringify({ iss: K.client_email, scope: SCOPE, aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 })));
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "grant_type=" + encodeURIComponent("urn:ietf:params:oauth:grant-type:jwt-bearer") + "&assertion=" + a + "." + b64u(await crypto.subtle.sign(RSA.name, k, utf(a))) });
  const t = await r.text();
  if (!r.ok) { console.warn("OAuth", r.status, t.slice(0, 300)); throw new Falla(503, r.status < 500 ? "clave-mal" : "google"); }
  return JSON.parse(t).access_token;
}
/* la sesión del usuario: un token de Firebase firmado por Google para este proyecto */
let GK = null;
async function llavesGoogle(kid) {
  if (GK && GK.exp > Date.now() && (GK.k[kid] || Date.now() - GK.at < 6e4)) return GK.k;
  const r = await fetch(JWKS), t = await r.text();
  if (!r.ok) throw new Falla(503, "google");
  const m = /max-age=(\d+)/.exec(r.headers.get("Cache-Control") || ""), k = {};
  for (const x of JSON.parse(t).keys) k[x.kid] = x;
  GK = { k, at: Date.now(), exp: Date.now() + (m ? +m[1] : 3600) * 1000 };
  return k;
}
async function verificar(tok, proy) {
  const no = () => new Falla(401, "sesion"), P = tok.split(".");
  let h, c, f; if (P.length !== 3) throw no();
  try { const d = s => JSON.parse(new TextDecoder().decode(b64(s))); h = d(P[0]); c = d(P[1]); f = b64(P[2]); } catch (e) { throw no(); }
  if (!h || !c || h.alg !== "RS256" || typeof h.kid !== "string") throw no();
  const G = await llavesGoogle(h.kid), j = Object.prototype.hasOwnProperty.call(G, h.kid) ? G[h.kid] : null, now = Date.now() / 1000;
  if (!j) throw no();
  const k = await crypto.subtle.importKey("jwk", { kty: j.kty, n: j.n, e: j.e, alg: "RS256", ext: true }, RSA, false, ["verify"]);
  if (!await crypto.subtle.verify(RSA.name, k, f, utf(P[0] + "." + P[1]))) throw no();
  if (c.aud !== proy || c.iss !== "https://securetoken.google.com/" + proy || !(c.exp > now) || !(c.iat <= now + 300) || !(c.auth_time <= now + 300) || typeof c.sub !== "string" || !c.sub) throw no();
  return c;
}

/* ---- página para ver si está listo ---- */
let ES = null;
async function estado(env) {
  let e = "";
  if (ES && Date.now() - ES.at < 6e4) e = ES.e;
  else {
    try {
      const K = clave(env), tk = await llave(K);
      await new Base(K).pedir("/admins?pageSize=1&mask.fieldPaths=x");
      /* validate_only: Google revisa el permiso y no manda nada */
      const r = await fetch("https://fcm.googleapis.com/v1/projects/" + K.project_id + "/messages:send", { method: "POST", headers: { Authorization: "Bearer " + tk, "Content-Type": "application/json" }, body: JSON.stringify({ validate_only: true, message: { topic: "prueba", data: { a: "1" } } }) });
      if (!r.ok) { console.warn("FCM", r.status, (await r.text()).slice(0, 300)); e = r.status === 401 || r.status === 403 ? "permiso" : "google"; } else await r.text();
    } catch (x) { e = x instanceof Falla ? x.e : "error"; }
    ES = { at: Date.now(), e };
  }
  const T = { "": "Listo: el servidor de avisos está andando.", "falta-clave": "Falta cargar la clave FIREBASE_CLAVE en Cloudflare (y después volver a publicar).", "clave-mal": "La clave FIREBASE_CLAVE está mal: copiá de nuevo el archivo .json entero.", permiso: "La clave es de Firebase, pero Google no la deja mandar avisos. Revisá que la API de Firebase Cloud Messaging esté habilitada." }[e] || "Google no contestó. Probá de nuevo en un rato.";
  return new Response(T + "\n", { status: e ? 503 : 200, headers: { ...CORS, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
