const {chromium}=require('playwright');const fs=require('fs');
const BUNDLE=fs.readFileSync('/tmp/rt/fbtest.js','utf8');
const URL=process.env.URL||'file:///home/user/a-donde-trabajo-hoy/android/assets/index.html';
const FS='http://127.0.0.1:8085/v1/projects/turnito-e881b/databases/(default)/documents/';
const H={Authorization:'Bearer owner','Content-Type':'application/json'};
const get=async p=>{const r=await fetch(FS+p,{headers:H});return r.json()};
const put=async(p,fields)=>{const r=await fetch(FS+p,{method:'PATCH',headers:H,body:JSON.stringify({fields})});return r.json()};
let fails=0;const check=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++};
const init=(user)=>BUNDLE+`;window.__TU=${JSON.stringify(user)};const R=TurnitoFB;window.TurnitoFB={...R,
 initializeAuth:(a,o)=>{const x=R.initializeAuth(a,o);R.connectAuthEmulator(x,"http://127.0.0.1:9099",{disableWarnings:true});return x},
 initializeFirestore:(a,o)=>{const d=R.initializeFirestore(a,{localCache:R.memoryLocalCache()});R.connectFirestoreEmulator(d,"127.0.0.1",8085);return d},
 signInWithPopup:(auth)=>R.signInWithCredential(auth,R.GoogleAuthProvider.credential(JSON.stringify({sub:__TU.sub,email:__TU.email,email_verified:true,name:__TU.name})))};`;
const art=new Date(Date.now()-3*36e5),pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate());
const today=ymd(art),plus=n=>ymd(new Date(art.getTime()+n*864e5)),hh=h=>pad(((art.getUTCHours()+h)%24+24)%24)+':00';
const flags=`localStorage.setItem("adt.disc","1");localStorage.setItem("adt.turnito","1");localStorage.setItem("adt.tour","1");localStorage.setItem("adt.emt","1");localStorage.setItem("adt.seenv","3.0 prueba");localStorage.setItem("adt.welcomed","1");`;
async function page(b,user,extra){const ctx=await b.newContext({viewport:{width:400,height:860},colorScheme:process.env.DARK?"dark":"light"});await ctx.addInitScript(init(user));
 await ctx.addInitScript(`(()=>{if(localStorage.getItem("seeded"))return;localStorage.setItem("seeded","1");${flags}${extra||""}})();`);
 await ctx.route(/cdnjs\.cloudflare\.com/,r=>r.fulfill({path:'/home/user/a-donde-trabajo-hoy/android/assets/'+(r.request().url().includes('xlsx')?'xlsx.full.min.js':'jspdf.umd.min.js'),contentType:'text/javascript'}));const p=await ctx.newPage();p.on('console',m=>{if(/error/.test(m.type()))console.log('CONSOLE',m.text().slice(0,400))});p.on('pageerror',e=>{console.log('PAGEERROR',e.message);fails++});return {ctx,p}}
async function login(p,n,l){await p.goto(URL);await p.waitForSelector('#gIn',{timeout:10000});await p.click('#gIn');await p.waitForSelector('#gL',{timeout:10000});
 await p.fill('#gN',n);await p.fill('#gL',l);await p.click('#gGo');await p.click('#gYes');
 await p.waitForFunction(()=>!document.getElementById('gate'),null,{timeout:15000});await p.waitForTimeout(1500);return JSON.parse(await p.evaluate(()=>localStorage.getItem('adt.me'))).uid}
const docs=async p=>(await get(p)).documents||[];
const F=x=>(x&&x.mapValue&&x.mapValue.fields)||{};
const agE=async()=>{const out=[];for(const d of await docs('agenda')){const f=d.fields||{};for(const k in f){if(k==='d'||k==='k')continue;const e=F(f[k]);out.push({uid:k,d:f.d.stringValue,k:f.k.stringValue,h:((e.h||{}).arrayValue||{}).values?.map(v=>v.stringValue)||[]})}}return out};
const TD=async uid=>{const d=await get('usuarios/'+uid+'/datos/turnos');const f=d.fields||{};return {t:F(f.t),a:F(f.a),ao:F(f.ao)}};
/* Abierto / Cerrado / 24H (3.5): el horario de cada kiosco sale de los turnos de sus empleados fijos; un empleado ve las etiquetas y usa los filtros.
   Con SHOTS=carpeta guarda capturas y con DARK=1 las hace en oscuro. */
const V=x=>typeof x==='string'?{stringValue:x}:{mapValue:{fields:Object.fromEntries(Object.entries(x).map(([k,v])=>[k,V(v)]))}};
const patch=async(p,mask,o)=>{const r=await fetch(FS+p+'?'+mask.map(m=>'updateMask.fieldPaths='+encodeURIComponent('`'+m+'`')).join('&'),{method:'PATCH',headers:H,body:JSON.stringify({fields:V(o).mapValue.fields})});if(!r.ok)console.log(await r.text())};
const HR=async()=>{const f=(await get('fijos/horarios')).fields||{};return Object.fromEntries(Object.entries(f).map(([k,v])=>[k,v.stringValue]))};
const ALL='1234560';
(async()=>{const b=await chromium.launch(),SH=process.env.SHOTS;
 const E=await page(b,{sub:"g-carla",email:"carla@test.com",name:"Carla Ruiz"}),e=E.p;await login(e,"Carla Ruiz","1820");
 const A=await page(b,{sub:"g-nico",email:"nico@test.com",name:"Nico"}),p=A.p;p.setDefaultTimeout(5000);e.setDefaultTimeout(5000);await login(p,"Nico","2611");
 await put('admins/nico@test.com',{desde:{stringValue:'test'}});
 await p.evaluate(()=>{localStorage.setItem('adt.admAt','0');location.hash='#ajustes'});await p.waitForFunction(()=>!document.querySelector('nav.tabs a[data-v="admin"]').hidden);
 const T=ms=>p.waitForTimeout(ms||350),tx=q=>p.evaluate(q=>[...document.querySelectorAll(q)].map(x=>x.innerText).join('|'),q),shot=async(g,n)=>{if(SH){await g.waitForTimeout(600);await g.screenshot({path:SH+'/'+n+'.png'})}};
 const toastT=()=>p.evaluate(()=>document.getElementById('toast').innerText);
 const L=()=>e.evaluate(()=>Object.fromEntries([...document.querySelectorAll('#klist .row')].map(r=>[r.querySelector('b').firstChild.textContent,(r.querySelector('.kst')||{}).textContent||''])));
 const kiosE=async()=>{await e.evaluate(()=>localStorage.setItem('adt.khsAt','0'));await e.reload();await e.waitForTimeout(2500);await e.evaluate(()=>location.hash='#kioscos');await e.waitForTimeout(1200)};
 const abrir=async n=>{await p.fill('#kQ',n);await T(100);await p.click(`[data-kk="${n.toLowerCase()}"]`);await T()};
 const volver=async()=>{await p.click('#kB');await T()};
 const kf=(n,...L)=>JSON.stringify({k:n,emp:[...new Set(L.map(x=>x[0]))],b:L.map(([u,s,e,d],i)=>({i:n.toLowerCase()+i,u,s,e,d:d||ALL,f:plus(-5)})),ex:{}});
 const entra=async()=>{await p.reload();await p.waitForTimeout(3000);await p.evaluate(()=>location.hash='#hoy');await T();await p.evaluate(()=>location.hash='#admin');await T(2500)};
 // 1. sin ningún horario cargado: la pestaña queda como siempre
 await kiosE();let k=await L();check(Object.keys(k).length>=100&&Object.values(k).every(x=>!x)&&!(await e.isVisible('#chipsK')),'sin horarios cargados no hay etiquetas ni filtros');
 // 2. los horarios salen de los turnos. 20 de Septiembre tiene uno viejo cargado a mano y ningún empleado
 const uid=g=>g.evaluate(()=>JSON.parse(localStorage.getItem('adt.me')).uid),u=await uid(p),cu=await uid(e);
 await patch('fijos/horarios',['20-de-septiembre'],{'20-de-septiembre':'08:00|03:00|'+ALL});
 await patch('fijos/kioscos',['20-de-septiembre','sacoa','loteria','peatonal'],{'20-de-septiembre':JSON.stringify({k:'20 de Septiembre',o:'08:00',c:'03:00',d:ALL,emp:[],b:[],ex:{}}),sacoa:kf('Sacoa',[cu,'08:00','18:00'],['pau','18:00','08:00']),loteria:kf('Loteria',[cu,hh(-1),hh(2)]),peatonal:kf('Peatonal',[cu,hh(3),hh(5)])});
 await entra();let h=await HR();check(h.sacoa==='24'&&h.loteria===hh(-1)+'|'+hh(2)+'|'+ALL&&Object.keys(h).length===3&&!h['20-de-septiembre'],'publicados, y se va el que quedó sin empleados: '+JSON.stringify(h));
 await p.click('#kfc');await T();check(!/\bhs\b|24 horas/.test(await tx('[data-kk="20-de-septiembre"]')),'20 de Septiembre sin horario en la lista: '+(await tx('[data-kk="20-de-septiembre"]')).replace(/\n/g,' '));check(/24 horas/.test(await tx('[data-kk="sacoa"]')),'Sacoa 24 horas');await shot(p,'2-lista');
 await abrir('Sacoa');check(/Horario: 24 horas/.test(await tx('.kfh'))&&/cubierta las 24 horas/.test(await tx('.kfi')),'y adentro');await shot(p,'1-sacoa');await volver();await p.fill('#kQ','');
 // 3. el empleado
 await kiosE();k=await L();check(k.Sacoa==='24H'&&k.Loteria==='Abierto'&&k.Peatonal==='Cerrado'&&k.Moreno==='','etiquetas: '+[k.Sacoa,k.Loteria,k.Peatonal].join(', '));await shot(e,'3-kioscos');
 const f=async q=>{await e.click(q);await e.waitForTimeout(80);return Object.keys(await L()).join()};
 check(await f('[data-kf="ab"]')==='Loteria,Sacoa','Abierto incluye los 24H');check(/Hay 101 kioscos sin horario cargado/.test(await e.innerText('.knoh')),'avisa los que no tienen horario');await shot(e,'4-abierto');
 check(await f('[data-kf="ce"]')==='Peatonal','Cerrado');check(await f('[data-kf="24"]')==='Sacoa','24H');
 check(await f('[data-z="1"]')===''&&/No hay kioscos 24H ahora en esta zona/.test(await e.innerText('#klist')),'con la zona: ninguno');check(await f('[data-z="0"]')==='Sacoa','zona Centro');
 check((await f('[data-kf="24"]')).split(',').length>20,'tocarlo de nuevo lo saca');await f('[data-z="-1"]');await f('[data-kf="ab"]');await e.fill('#q','lot');check(Object.keys(await L()).join()==='Loteria','con el buscador');await e.fill('#q','');
 // 4. pasa la hora con la lista abierta
 await e.evaluate(()=>{const D=Date,o=3.5*36e5;window.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+o)}static now(){return D.now()+o}}});await e.waitForTimeout(16500);k=await L();check(Object.keys(k).join()==='Peatonal,Sacoa','pasa la hora y la lista cambia sola: '+Object.keys(k).join());
 // 5. cambian los turnos desde otro lado: se corrige cuando entra un admin; el empleado no vuelve a leer enseguida
 await patch('fijos/kioscos',['moreno','peatonal'],{moreno:kf('Moreno',[cu,'06:00','14:00'],['pau','14:00','22:00'],[cu,'22:00','06:00'])});await entra();h=await HR();check(h.moreno==='24'&&!h.peatonal&&Object.keys(h).length===3,'los horarios se corrigen solos: '+Object.keys(h).join());
 await p.evaluate(()=>location.hash='#kioscos');await T(800);check(/24H/.test(await p.evaluate(()=>[...document.querySelectorAll('#klist .row')].find(r=>/Moreno/.test(r.innerText)).innerText)),'el admin también ve las etiquetas');
 const vuelve=async ms=>{await e.evaluate(t=>{localStorage.setItem('adt.khsAt',String(t));location.hash='#hoy'},Date.now()-ms);await e.reload();await e.waitForTimeout(2500);await e.evaluate(()=>location.hash='#kioscos');await e.waitForTimeout(1200);return L()};
 k=await vuelve(0);check(k.Moreno===''&&k.Sacoa==='24H','el empleado usa lo guardado y no vuelve a leer enseguida');
 k=await vuelve(12e4);check(k.Moreno==='24H'&&k.Peatonal==='','al rato, entrar a Kioscos trae los horarios nuevos: Moreno '+(k.Moreno||'sin etiqueta'));
 // si el reloj del celu estuvo adelantado, no se queda con lo viejo
 await e.evaluate(()=>localStorage.setItem('adt.khs','{}'));k=await vuelve(-36e5);check(k.Moreno==='24H','con una fecha guardada del futuro también los trae');
 // 6. se borra el turno de la noche de Sacoa: deja de ser 24 horas. Y se saca al único empleado de Lotería: se queda sin horario
 const fijos=async()=>{await p.evaluate(()=>location.hash='#admin');await T();if(!(await p.$('#kQ')))await p.click('#kfc');await T()},guardar=async()=>{await p.click('#kG');await T();await p.fill('#gD',today);await p.click('#gG');await T(1800)};
 await fijos();await abrir('Sacoa');await p.locator('.kfbk').filter({hasText:'18 a 8'}).first().click();await T();await p.click('#tZ');await T();check(/Horario: 8 a 18 hs/.test(await tx('.kfh')),'cambia antes de guardar');await guardar();h=await HR();check(h.sacoa.endsWith('08:00|18:00|'+ALL),'Sacoa queda de 8 a 18: '+h.sacoa);await volver();
 await abrir('Loteria');await p.click('[data-ke]');await T();await p.click('#eZ');await T();check(/Sin horario/.test(await tx('.kfh')),'sin empleados no hay horario');await guardar();await volver();h=await HR();check(!!h.loteria&&h.loteria.endsWith('>'+today+'='),'Lotería sin horario desde hoy: '+h.loteria);check(!/ hs/.test(await tx('[data-kk="loteria"]')),'tampoco en la lista');
 await p.evaluate(()=>location.hash='#kioscos');await T(800);const st=n=>p.evaluate(n=>{const r=[...document.querySelectorAll('#klist .row')].find(r=>r.querySelector('b').firstChild.textContent===n);return (r.querySelector('.kst')||{}).textContent||''},n);check(await st('Loteria')===''&&/Abierto|Cerrado/.test(await st('Sacoa')),'ni etiqueta en Kioscos');
 // 7. vaciar un kiosco
 await fijos();await abrir('Moreno');await shot(p,'5-moreno');await p.click('#kZ');await T();await p.click('#ny');await T(1500);h=await HR();check(!h.moreno&&!!h.sacoa,'vaciado: '+Object.keys(h).join());
 console.log(fails?fails+' FALLAS':'TODO OK');await b.close();process.exit(fails?1:0)})().catch(e=>{console.log('ERROR',String(e.stack||e).slice(0,700));process.exit(1)});
