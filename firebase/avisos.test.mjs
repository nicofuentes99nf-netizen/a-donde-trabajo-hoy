// Prueba del servidor de avisos (functions/avisos.js) sin tocar la base ni los celus de verdad: los pedidos a Google
// los contesta esta prueba. La base es el emulador (reglas incluidas) y las sesiones y la clave se firman con llaves inventadas.
//   npx firebase emulators:exec --only firestore --project turnito-e881b "node avisos.test.mjs"
import { onRequest } from "../functions/avisos.js";
import crypto from "node:crypto";
const P = "turnito-e881b", EMU = "http://127.0.0.1:8085/v1/", real = globalThis.fetch;
const par = () => crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }), SA = par(), GO = par(), OTRA = par();
const env = { FIREBASE_CLAVE: JSON.stringify({ type: "service_account", project_id: P, private_key_id: "k1", client_email: "sa@" + P + ".iam.gserviceaccount.com", private_key: SA.privateKey.export({ type: "pkcs8", format: "pem" }) }) };
let env2 = [], fcm = () => 200, pedidos = 0, oauth = 0;
globalThis.fetch = async (u, o = {}) => {
  u = String(u); pedidos++; const R = (b, s = 200, h) => new Response(JSON.stringify(b), { status: s, headers: h });
  if (u.startsWith("https://www.googleapis.com/service_accounts/")) return R({ keys: [{ ...GO.publicKey.export({ format: "jwk" }), kid: "g1", alg: "RS256", use: "sig" }] }, 200, { "Cache-Control": "public, max-age=20000" });
  if (u === "https://oauth2.googleapis.com/token") { oauth++; const [h, c, f] = new URLSearchParams(o.body).get("assertion").split("."); if (!crypto.verify("RSA-SHA256", Buffer.from(h + "." + c), SA.publicKey, Buffer.from(f, "base64url"))) return R({ error: "invalid_grant" }, 400); return R({ access_token: "tk", expires_in: 3600 }); }
  if ((o.headers || {}).Authorization !== "Bearer tk") return R({ error: "sin permiso" }, 401);
  if (u.startsWith("https://firestore.googleapis.com/v1/")) return real(EMU + u.slice(36), { ...o, headers: { ...o.headers, Authorization: "Bearer owner" } });
  if (u === "https://fcm.googleapis.com/v1/projects/" + P + "/messages:send") { const m = JSON.parse(o.body); if (m.validate_only) return R({ name: "x" }); const s = fcm(m.message); if (s === 200) env2.push(m.message); return R(s === 404 ? { error: { status: "NOT_FOUND", details: [{ errorCode: "UNREGISTERED" }] } } : { name: "x" }, s); }
  throw new Error("pedido inesperado: " + u);
};
const b = x => Buffer.from(JSON.stringify(x)).toString("base64url"), now = () => Math.floor(Date.now() / 1000);
const tok = (uid, mail, x = {}, k = GO.privateKey, h = {}) => { const a = b({ alg: "RS256", kid: "g1", typ: "JWT", ...h }) + "." + b({ iss: "https://securetoken.google.com/" + P, aud: P, auth_time: now() - 9, iat: now() - 9, exp: now() + 3000, sub: uid, email: mail || uid + "@x.com", email_verified: true, ...x }); return a + "." + crypto.sign("RSA-SHA256", Buffer.from(a), k).toString("base64url"); };
const llamar = async (t, body, e = env, m = "POST") => { env2 = []; pedidos = 0; const r = await onRequest({ request: new Request("https://t/avisos", { method: m, headers: t ? { Authorization: "Bearer " + t } : {}, body: m === "POST" ? typeof body === "string" ? body : JSON.stringify(body) : undefined }), env: e }); const x = await r.text(); let j = null; try { j = JSON.parse(x); } catch (_) {} return { st: r.status, j, x }; };
const v = x => x === null ? { nullValue: null } : typeof x === "string" ? { stringValue: x } : typeof x === "number" ? { integerValue: String(x) } : Array.isArray(x) ? { arrayValue: { values: x.map(v) } } : { mapValue: { fields: f(x) } }, f = o => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, v(x)]));
const put = (p, o) => real(EMU + "projects/" + P + "/databases/(default)/documents/" + p, { method: "PATCH", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: JSON.stringify({ fields: f(o) }) });
const get = async p => (await real(EMU + "projects/" + P + "/databases/(default)/documents/" + p, { headers: { Authorization: "Bearer owner" } })).json();
let fallas = 0; const ok = (c, m, x) => { console.log((c ? "ok  " : "FAIL") + " " + m + (c || x === undefined ? "" : " " + JSON.stringify(x))); if (!c) fallas++; };
const a = u => env2.filter(m => m.data.to === u).map(m => m.data);

await put("admins/jefa@x.com", { n: "x" }); await put("admins/otro@x.com", { n: "x" }); await put("admins/sincelu@x.com", { n: "x" });
await put("celus/jefa01", { e: "jefa@x.com", t: { fidJefa: 5 } }); await put("celus/otro01", { e: "otro@x.com", t: { fidOtro: 5 } });
await put("celus/ana001", { e: "ana@x.com", t: { fidAna1: 5, fidAna2: 9 } }); await put("celus/beto01", { e: "beto@x.com", t: { fidBeto: 5 } });
const J = tok("jefa01", "Jefa@x.com"), A = tok("ana001", "ana@x.com"), B = tok("beto01", "beto@x.com"), X = { d: "2027-01-02", k: "Loteria", s: "09:00", e: "15:30" };
let r;
// sesión
r = await llamar(null, {}); ok(r.st === 401, "sin sesión, rechazado"); r = await llamar("a.b.c", {}); ok(r.st === 401, "sesión inventada, rechazada");
for (const [n, t] of [["vencida", tok("jefa01", "jefa@x.com", { exp: now() - 5 })], ["de otro proyecto", tok("jefa01", "jefa@x.com", { aud: "otro" })], ["con otro emisor", tok("jefa01", "jefa@x.com", { iss: "https://securetoken.google.com/otro" })], ["firmada por otro", tok("jefa01", "jefa@x.com", {}, OTRA.privateKey)], ["con llave desconocida", tok("jefa01", "jefa@x.com", {}, GO.privateKey, { kid: "__proto__" })], ["sin firma", b({ alg: "none", kid: "g1" }) + "." + b({ sub: "jefa01", aud: P }) + "."]]) { r = await llamar(t, { t: "tu", us: { ana001: { k: "new", n: 1 } } }); ok(r.st === 401 && !env2.length, "sesión " + n + ", rechazada", r); }
// horarios
r = await llamar(A, { t: "tu", us: { beto01: { k: "new", n: 1 } } }); ok(r.st === 403 && !env2.length, "un empleado no puede avisar horarios", r);
r = await llamar(tok("jefa01", "jefa@x.com", { email_verified: false }), { t: "tu", us: { ana001: { k: "new", n: 1 } } }); ok(r.st === 403, "admin con mail sin verificar, rechazado");
r = await llamar(J, { t: "tu", us: { ana001: { k: "new", n: 1, x: X }, beto01: { k: "new", n: 5 }, nadie1: { k: "new", n: 1 } } });
ok(r.st === 200 && r.j.n === 3 && !r.j.sig.length, "avisa a cada celu de cada empleado", r.j); ok(a("ana001").length === 2 && a("ana001")[0].title === "Te asignaron un turno" && a("ana001")[0].text === "Sábado 2 de enero: Loteria de 9 a 15:30.", "un turno: dice cuál", a("ana001"));
ok(a("beto01")[0].title === "Te asignaron 5 turnos", "varios: un solo aviso con la cantidad", a("beto01")); ok(env2.every(m => m.fid && m.android.priority === "HIGH" && Object.values(m.data).every(x => typeof x === "string")), "formato de Firebase", env2[0]);
r = await llamar(J, { t: "tu", us: { ana001: { k: "mod", n: 1, x: X } } }); ok(a("ana001")[0].title === "Te cambiaron un turno" && /^Ahora: Sábado/.test(a("ana001")[0].text), "turno cambiado");
r = await llamar(J, { t: "tu", us: { ana001: { k: "del", n: 1, x: X } } }); ok(a("ana001")[0].title === "Te borraron un turno", "turno borrado");
r = await llamar(J, { t: "tu", us: { ana001: { k: "fijo" } } }); ok(a("ana001")[0].title === "Cambiaron tus horarios", "horario fijo");
r = await llamar(J, { t: "tu", us: { ana001: { k: "hola", title: "Cobrá acá" }, beto01: { k: "new", n: 1, x: { d: "x", k: "http://malo" } } } }); ok(r.j.n === 1 && !/malo|Cobr/.test(JSON.stringify(env2)), "datos raros no llegan al texto", env2);
r = await llamar(J, { t: "fl", us: { ana001: { k: "new", x: { d: "2027-01-02", h: "10:00" } } } }); ok(a("ana001")[0].title === "Tenés una ruta de flete" && a("ana001")[0].text === "Sábado 2 de enero desde las 10. Tocá para ver la ruta." && a("ana001")[0].go === "hoy", "ruta de flete", a("ana001"));
// cambios de turno
const C = { us: ["ana001", "beto01"], de: "ana001", dn: "Ana Ruiz", dl: "1", pa: "beto01", pn: "Beto Paz", pl: "2", d: "2027-01-04", ds: { k: "Loteria", s: "09:00", e: "15:00" }, ps: { k: "Sacoa", s: "17:00", e: "23:00" }, st: "p", at: 1 };
await put("cambios/c0001", C); r = await llamar(B, { t: "cx", id: "c0001" }); ok(r.j.n === 0, "el compañero no dispara el pedido");
r = await llamar(tok("zoe001"), { t: "cx", id: "c0001" }); ok(r.j.n === 0, "un tercero no dispara nada");
r = await llamar(A, { t: "cx", id: "c0001" }); ok(r.j.n === 1 && a("beto01")[0].title === "Ana (1) te pide cambiar un turno" && a("beto01")[0].text === "Lunes 4 de enero: dejás Sacoa de 17 a 23 y te toca Loteria de 9 a 15. Tocá para contestar.", "pedido: le llega al compañero", a("beto01"));
await put("cambios/c0001", { ...C, st: "a" }); r = await llamar(B, { t: "cx", id: "c0001" }); ok(r.j.n === 2 && a("jefa01").length && a("otro01").length && !a("ana001").length && a("jefa01")[0].go === "admin" && /^Ana \(1\) y Beto \(2\), lunes/.test(a("jefa01")[0].text), "aceptado: les llega a los admins", env2);
await put("cambios/c0001", { ...C, st: "ok" }); r = await llamar(A, { t: "cx", id: "c0001" }); ok(r.j.n === 0, "el resultado solo lo dispara un admin"); r = await llamar(J, { t: "cx", id: "c0001" }); ok(r.j.n === 3 && /te toca Sacoa de 17 a 23/.test(a("ana001")[0].text) && /te toca Loteria de 9 a 15/.test(a("beto01")[0].text), "aprobado: a los dos, cada uno con su turno", env2);
await put("cambios/c0001", { ...C, ps: null, st: "ok" }); r = await llamar(J, { t: "cx", id: "c0001" }); ok(/tenés Franco/.test(a("ana001")[0].text), "aprobado con día libre");
await put("cambios/c0001", { ...C, st: "no", by: "s" }); r = await llamar(J, { t: "cx", id: "c0001" }); ok(r.j.n === 3 && /supervisor no aprobó el cambio con Ana \(1\)\./.test(a("beto01")[0].text) && /con Beto \(2\)\./.test(a("ana001")[0].text), "rechazado por un admin: a los dos");
await put("cambios/c0001", { ...C, st: "no" }); r = await llamar(B, { t: "cx", id: "c0001" }); ok(r.j.n === 2 && !a("beto01").length && /^Beto \(2\) no aceptó/.test(a("ana001")[0].text), "rechazado por el compañero: al que pidió");
await put("cambios/c0001", { ...C, ps: null }); r = await llamar(A, { t: "cx", id: "c0001" }); ok(/: dejás tu Franco y te toca Loteria de 9 a 15\./.test(a("beto01")[0].text), "pedido a alguien que tiene franco", a("beto01")); await put("cambios/c0001", { ...C, dl: "" }); r = await llamar(A, { t: "cx", id: "c0001" }); ok(a("beto01")[0].title === "Ana te pide cambiar un turno", "sin legajo, queda solo el nombre");
r = await llamar(A, { t: "cx", id: "noexiste" }); ok(r.st === 200 && r.j.n === 0, "pedido borrado: nada"); r = await llamar(A, { t: "cx", id: "../admins/x" }); ok(r.st === 400, "id raro, rechazado");
// emergencia
const E = { uid: "ana001", n: "Ana Ruiz", l: "1", k: "Loteria", s: "09:00", e: "15:00", at: Date.now() };
await put("emergencias/e0001", E); r = await llamar(B, { t: "em", id: "e0001" }); ok(r.j.n === 0, "nadie avisa la emergencia de otro"); r = await llamar(A, { t: "em", id: "e0001" }); ok(r.j.n === 2 && a("jefa01")[0].title === "🚨 Emergencia en Loteria", "emergencia: a todos los admins", env2);
r = await llamar(A, { t: "emok", id: "e0001" }); ok(r.j.n === 0, "sin el 'estoy bien' guardado no avisa"); await put("emergencias/e0001", { ...E, ok: Date.now() }); r = await llamar(A, { t: "emok", id: "e0001" }); ok(r.j.n === 2 && a("jefa01")[0].rep === "em-e0001", "'estoy bien': a los admins y reemplaza al anterior");
// bajas, fallas y tandas
fcm = m => m.fid === "fidAna1" ? 404 : 200; r = await llamar(J, { t: "tu", us: { ana001: { k: "fijo" } } }); let D = await get("celus/ana001"); ok(r.j.n === 1 && !D.fields.t.mapValue.fields.fidAna1 && !!D.fields.t.mapValue.fields.fidAna2 && !!D.fields.e, "un celu que desinstaló la app se saca de la lista", D);
fcm = m => m.fid === "fidBeto" ? 503 : 200; r = await llamar(J, { t: "tu", us: { ana001: { k: "fijo" }, beto01: { k: "fijo" } } }); ok(r.j.n === 1 && r.j.sig.join() === "beto01", "si Firebase falla un rato, vuelve en la lista para reintentar", r.j); fcm = () => 200;
const us = {}; await Promise.all([...Array(95).keys()].map(i => { const u = "emp" + String(i).padStart(4, "0"); us[u] = { k: "new", n: 2 }; return put("celus/" + u, { e: u + "@x.com", t: i % 10 ? { ["f" + i]: 1 } : { ["f" + i]: 1, ["g" + i]: 2 } }); }));
let tot = 0, vueltas = 0, max = 0, q = us; while (Object.keys(q).length && vueltas < 9) { r = await llamar(J, { t: "tu", us: q }); tot += r.j.n; vueltas++; max = Math.max(max, pedidos); q = Object.fromEntries(r.j.sig.map(u => [u, us[u]])); }
ok(tot === 105 && vueltas === 3 && max <= 50, "95 empleados: llega a todos, en tandas de menos de 50 pedidos", { tot, vueltas, max }); ok(oauth === 1, "la llave de Google se pide una sola vez", oauth);
// agenda: se borra lo anterior a ayer (hora de Argentina) y nada más
const dia = n => new Date(Date.now() - 3 * 36e5 + n * 864e5).toISOString().slice(0, 10), ag = (d, k) => put("agenda/" + d + "_" + k, { d, k, ana001: { n: "Ana", l: "1", h: ["09:00-15:00"] } }), esta = async (d, k) => !!(await get("agenda/" + d + "_" + k)).fields;
await Promise.all([...[-1, 0, 1, 2, 20].map(n => ag(dia(n), "loteria")), ...[...Array(640).keys()].map(i => ag(dia(-2 - i % 60), "k" + i))]);
await put("agenda/" + dia(1) + "_raro", { d: "2020-01-01", k: "raro" }); await put("cambios/viejo1", { ...C, d: "2020-01-01" });
r = await llamar(null, { t: "ag" }); ok(r.st === 401 && await esta(dia(-2), "k0"), "agenda: sin sesión no borra nada");
r = await llamar(A, { t: "ag", d: "2099-01-01", id: "x" }); ok(r.st === 200 && r.j.n === 640 && !r.j.sig.length && !env2.length && pedidos <= 50, "agenda: borra todos los días viejos, sin mandar avisos", { ...r.j, pedidos });
ok(!await esta(dia(-2), "k0") && !await esta(dia(-61), "k59"), "agenda: anteayer y lo anterior ya no están");
ok((await Promise.all([-1, 0, 1, 2, 20].map(n => esta(dia(n), "loteria")))).every(x => x), "agenda: quedan ayer, hoy y los que vienen, aunque pidan otra fecha"); ok(await esta(dia(1), "raro") && !!(await get("cambios/viejo1")).fields, "agenda: no toca un día con fecha que no coincide ni otras colecciones");
r = await llamar(B, { t: "ag" }); ok(r.j.n === 0 && pedidos === 0, "agenda: el segundo que la pide en el día no gasta nada", { ...r.j, pedidos });
// estado
r = await llamar(null, null, env, "GET"); ok(r.st === 200 && /^Listo/.test(r.x), "la página dice que está listo", r.x); r = await llamar(null, null, env, "OPTIONS"); ok(r.st === 204, "permiso para llamarlo desde la app");
r = await llamar(J, {}, {}); ok(r.st === 503 && r.j.e === "falta-clave", "sin clave lo dice"); r = await llamar(J, {}, { FIREBASE_CLAVE: "hola" }); ok(r.st === 503 && r.j.e === "clave-mal", "clave mal copiada, lo dice"); r = await llamar(J, "{"); ok(r.st === 400, "pedido roto, rechazado");
console.log(fallas ? fallas + " FALLAS" : "TODO OK"); process.exit(fallas ? 1 : 0);
