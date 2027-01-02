// Prueba de las rutas de flete asignadas (3.1) con dos cuentas: el admin asigna, el empleado la hace y el admin ve el avance.
// Con VIDEO=carpeta graba cada celu en esa carpeta (más lento, para la vista previa).
const {chromium}=require('playwright');const fs=require('fs');
const ROOT=process.env.ROOT||'/home/user/a-donde-trabajo-hoy';
const BUNDLE=fs.readFileSync(process.env.FBTEST||'/tmp/rt/fbtest.js','utf8');
const URL=process.env.URL||'file://'+ROOT+'/android/assets/index.html';
const VIDEO=process.env.VIDEO||'';const slow=ms=>VIDEO?new Promise(r=>setTimeout(r,ms)):Promise.resolve();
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
const today=ymd(art),plus=n=>ymd(new Date(art.getTime()+n*864e5));
const flags=`localStorage.setItem("adt.disc","1");localStorage.setItem("adt.turnito","1");localStorage.setItem("adt.tour","1");localStorage.setItem("adt.emt","1");localStorage.setItem("adt.seenv","3.0 prueba");localStorage.setItem("adt.welcomed","1");localStorage.setItem("adt.theme","violeta");localStorage.setItem("adt.mode",${JSON.stringify(process.env.MODE||"light")});`;
const T0=Date.now(),starts={};
async function page(b,user,name,extra){const o={viewport:{width:400,height:860},geolocation:{latitude:-38.0005,longitude:-57.5465},permissions:['geolocation']};
 if(VIDEO){o.deviceScaleFactor=2;o.recordVideo={dir:VIDEO+'/'+name,size:{width:800,height:1720}}}
 const ctx=await b.newContext(o);starts[name]=Date.now()-T0;await ctx.addInitScript(init(user));
 await ctx.addInitScript(`(()=>{if(localStorage.getItem("seeded"))return;localStorage.setItem("seeded","1");${flags}${extra||""}})();`);
 const p=await ctx.newPage();p.on('console',m=>{if(/error/.test(m.type()))console.log('CONSOLE',name,m.text().slice(0,300))});p.on('pageerror',e=>{console.log('PAGEERROR',name,e.message);fails++});return{ctx,p}}
async function login(p,n,l){await p.goto(URL);await p.waitForSelector('#gIn',{timeout:10000});await p.click('#gIn');await p.waitForSelector('#gL',{timeout:10000});
 await p.fill('#gN',n);await p.fill('#gL',l);await p.click('#gGo');await p.click('#gYes');
 await p.waitForFunction(()=>!document.getElementById('gate'),null,{timeout:15000});await p.waitForTimeout(1500);return JSON.parse(await p.evaluate(()=>localStorage.getItem('adt.me'))).uid}
const docs=async p=>(await get(p)).documents||[];
const rutas=async uid=>(await docs('usuarios/'+uid+'/rutas')).map(d=>{const f=d.fields||{};return{id:d.name.split('/').pop(),d:f.d&&f.d.stringValue,hr:f.hr&&f.hr.stringValue,t:((f.t||{}).arrayValue||{}).values||[],o:f.o?(((f.o.arrayValue||{}).values)||[]):null,h:f.h?Object.keys((f.h.mapValue||{}).fields||{}):null}});
async function pick(p,box,q,name){await p.click('#'+box+' input');await p.keyboard.type(q,{delay:VIDEO?60:0});await slow(300);await p.click(`#${box} [data-kp="${name}"]`);await slow(400)}
async function addTrip(p,a,qa,b,qb,w){await p.click('#ruAdd');await p.waitForSelector('#tf');await slow(500);await pick(p,'tA',qa,a);await pick(p,'tB',qb,b);
 if(w){await p.click('#tW');await p.keyboard.type(w,{delay:VIDEO?40:0})}await slow(400);await p.click('#tf button.btn.r');await p.waitForSelector('#ruF');await slow(500)}
const sheetOn=p=>p.evaluate(()=>document.getElementById('modal').classList.contains('on'));
(async()=>{const b=await chromium.launch();
 const E=await page(b,{sub:"g-nahuel",email:"nahuel@test.com",name:"Nahuel Gómez"},'empleado');
 const A=await page(b,{sub:"g-nico",email:"nico@test.com",name:"Nico"},'admin');
 const eu=await login(E.p,"Nahuel Gómez","1751");
 const au=await login(A.p,"Nico","2611");
 await put('admins/nico@test.com',{desde:{stringValue:'test'}});
 await A.p.evaluate(()=>{localStorage.setItem('adt.admAt','0');location.hash='#ajustes'});await A.p.waitForTimeout(2500);
 await A.p.evaluate(()=>{location.hash="#admin"});await A.p.waitForTimeout(2000);
 // mi propia ficha: no me asigno rutas
 await A.p.click(`[data-u="${au}"]`);await A.p.waitForTimeout(800);check(!(await A.p.$('#afR')),'a uno mismo no se le asignan rutas');await A.p.click('#afB');await A.p.waitForTimeout(500);
 // ficha de Nahuel
 await slow(800);await A.p.click(`[data-u="${eu}"]`);await A.p.waitForTimeout(1200);
 check(!!(await A.p.$('#afR .nb')),'el botón "Asignar ruta de flete" tiene el cartelito NUEVO');
 await slow(1200);await A.p.click('#afR');await A.p.waitForSelector('#ruF');await slow(900);
 check(!(await A.p.$('#afR .nb')),'el cartelito NUEVO se va al tocarlo');
 await A.p.fill('#ruH','10:00');
 await addTrip(A.p,'Entre Rios','Entre','Hotel','Hot','2 cajas de bebidas');
 await addTrip(A.p,'Loteria','Lote','Peatonal','Peat','Cambio y carpetas');
 await addTrip(A.p,'Sacoa','Sac','Independencia','Indep','');
 await addTrip(A.p,'Hermitage','Herm','Lamadrid','Lamad','');
 check(await A.p.evaluate(()=>document.querySelectorAll('#ruF .trips li').length)===4,'4 viajes cargados en la hoja');
 await A.p.click('#ruN');await A.p.keyboard.type('Las cajas de Entre Rios están en el depósito del fondo.',{delay:VIDEO?30:0});await slow(600);
 await A.p.click('#ruGo');await A.p.waitForFunction(()=>!document.getElementById('modal').classList.contains('on'),null,{timeout:10000});await A.p.waitForTimeout(800);
 let R=await rutas(eu);check(R.length===1&&R[0].t.length===4&&R[0].d===today&&!R[0].o,'la ruta quedó guardada para hoy, con 4 viajes y sin orden todavía');
 check(/Sin empezar/.test(await A.p.evaluate(()=>(document.querySelector('.rtk')||{}).innerText||'')),'en la ficha aparece "Sin empezar"');
 await slow(1500);
 // empleado: aviso en Hoy
 await E.p.waitForSelector('.rutb',{timeout:8000}).catch(()=>{});
 check(/Tenés una ruta de flete/.test(await E.p.evaluate(()=>(document.querySelector('.rutb')||{}).innerText||'')),'al empleado le aparece "Tenés una ruta de flete" en Hoy');
 await slow(1500);await E.p.click('.rutb [data-rutv]');await E.p.waitForSelector('#ruMode',{timeout:20000});await E.p.waitForTimeout(800);
 R=await rutas(eu);check(R[0].o&&R[0].o.length>=6,'el celu del empleado guardó el orden ('+(R[0].o||[]).length+' paradas)');
 check(!(await E.p.$('#modal [data-te]')),'el empleado no puede editar los viajes');
 check(/Asignada por Nico/.test(await E.p.evaluate(()=>document.getElementById('sheet').innerText)),'dice quién la asignó');
 // el orden respeta buscar antes de entregar
 const ok=await E.p.evaluate(()=>{const r=Object.values(__adtT.RUT)[0],seen=new Set();for(const s of r.o){for(const i of s.p)seen.add(i);for(const i of s.e)if(!seen.has(i))return false}return true});
 check(ok,'siempre se busca antes de entregar');
 await slow(1500);
 await E.p.click('#ruMode [data-m="car"]');await slow(1200);check(/en auto/.test(await E.p.evaluate(()=>document.querySelector('.rprog').innerText)),'cambia a tiempo en auto');
 await E.p.click('#ruMode [data-m="walk"]');await slow(1000);
 for(let i=0;i<3;i++){await E.p.click('[data-rh]');await E.p.waitForTimeout(VIDEO?1600:500)}
 await E.p.waitForTimeout(1000);R=await rutas(eu);check(R[0].h&&R[0].h.length===3,'quedaron 3 paradas hechas en la base');
 check(/3 de/.test(await E.p.evaluate(()=>document.querySelector('.rprog').innerText)),'el empleado ve "3 de N paradas"');
 /* cuánto de la barra verde está pintado, de 0 a 1 */
 const barra=p=>p.evaluate(()=>{const b=document.querySelector('.rprog .bar');return b.firstElementChild.getBoundingClientRect().width/b.getBoundingClientRect().width}),parte=3/R[0].o.length;
 await E.p.waitForTimeout(600);check(Math.abs(await barra(E.p)-parte)<.02,'y la barra verde está llena en esa proporción ('+(await barra(E.p)).toFixed(2)+')');
 // admin ve el avance
 await A.p.waitForTimeout(1200);
 const fic=await A.p.evaluate(()=>(document.querySelector('.rtk')||{}).innerText||'');
 check(/En curso/.test(fic)&&(await A.p.evaluate(()=>document.querySelectorAll('.rtk .rln .c.ok').length))===3,'el admin ve "En curso" con 3 paradas hechas');
 await A.p.waitForTimeout(600);check(Math.abs(await barra(A.p)-parte)<.02,'y al admin la barra también ('+(await barra(A.p)).toFixed(2)+')');
 await A.p.evaluate(()=>{const e=document.querySelector('.rtk');e&&e.scrollIntoView({behavior:'smooth',block:'start'})});await slow(2500);
 // editar sin cambiar viajes conserva el avance
 await A.p.click('.rtk [data-rue]');await A.p.waitForSelector('#ruF');await A.p.fill('#ruH','10:30');await A.p.click('#ruGo');await A.p.waitForTimeout(1200);
 R=await rutas(eu);check(R[0].hr==='10:30'&&R[0].h&&R[0].h.length===3,'cambiar la hora conserva el orden y lo hecho');
 // terminar la ruta
 const n=R[0].o.length;for(let i=3;i<n;i++){await E.p.click('[data-rh]');await E.p.waitForTimeout(VIDEO?900:400)}
 await E.p.waitForTimeout(800);check(/Terminaste la ruta/.test(await E.p.evaluate(()=>document.getElementById('sheet').innerText)),'el empleado ve "¡Terminaste la ruta!"');
 await slow(2000);await E.p.click('#ruC');await E.p.waitForTimeout(800);check(!(await E.p.$('.rutb')),'terminada, ya no está el aviso en Hoy');
 await A.p.waitForTimeout(800);check(/Terminada/.test(await A.p.evaluate(()=>(document.querySelector('.rtk')||{}).innerText||'')),'el admin ve "Terminada"');
 await A.p.waitForTimeout(600);check(await barra(A.p)>.99,'y la barra queda llena');if(process.env.SHOTS)await A.p.locator('.rtk').first().screenshot({path:process.env.SHOTS+'/ruta-terminada.png'});
 await slow(2500);
 // otra ruta para mañana: se cambian los viajes y después se cancela
 await A.p.click('#afR');await A.p.waitForSelector('#ruF');await A.p.fill('#ruD',plus(1));
 await addTrip(A.p,'Italia','Ital','Mitre','Mitr','');await A.p.click('#ruGo');await A.p.waitForTimeout(1500);
 await E.p.waitForTimeout(800);check(/Te asignaron una ruta de flete/.test(await E.p.evaluate(()=>(document.querySelector('.rutb')||{}).innerText||'')),'para mañana dice "Te asignaron una ruta de flete"');
 await E.p.click('.rutb [data-rutv]');await E.p.waitForSelector('#ruMode',{timeout:20000});await E.p.waitForTimeout(500);await E.p.click('[data-rh]');await E.p.waitForTimeout(800);
 const id2=(await rutas(eu)).find(x=>x.d===plus(1)).id;
 await A.p.click(`.rtk [data-rue="${id2}"]`);await A.p.waitForSelector('#ruF');await A.p.click('#ruF [data-td="0"]');await addTrip(A.p,'Gym','Gym','Aldrey','Aldr','');await A.p.click('#ruGo');await A.p.waitForTimeout(1500);
 const r2=(await rutas(eu)).find(x=>x.id===id2);check(r2&&!r2.h,'al cambiar los viajes se borra lo marcado');
 await E.p.waitForTimeout(1500);check(/Gym/.test(await E.p.evaluate(()=>document.getElementById('sheet').innerText)),'el empleado ve la ruta nueva, ordenada de nuevo');
 await A.p.click(`.rtk [data-ruc="${id2}"]`);await A.p.waitForSelector('#ny');await A.p.click('#ny');await A.p.waitForTimeout(1500);
 check(!(await rutas(eu)).find(x=>x.id===id2),'el admin cancela la ruta y se borra');
 await E.p.waitForTimeout(800);check(!(await sheetOn(E.p))||!/Gym/.test(await E.p.evaluate(()=>document.getElementById('sheet').innerText)),'al empleado se le cierra la ruta cancelada');
 // una ruta de ayer se borra sola al abrir la app
 await put('usuarios/'+eu+'/rutas/vieja',{d:{stringValue:plus(-1)},hr:{stringValue:'10:00'},m:{stringValue:'walk'},n:{stringValue:''},t:{arrayValue:{values:[{mapValue:{fields:{a:{stringValue:'Loteria'},b:{stringValue:'Peatonal'},w:{stringValue:''}}}}]}},by:{mapValue:{fields:{n:{stringValue:'Nico'},l:{stringValue:'2611'}}}}});
 await E.p.reload();await E.p.waitForTimeout(4000);
 check(!(await rutas(eu)).find(x=>x.id==='vieja'),'la ruta de ayer se borró sola');
 check((await rutas(eu)).some(x=>x.d===today),'la de hoy (terminada) sigue hasta mañana');
 await E.ctx.close();await A.ctx.close();await b.close();
 if(VIDEO)fs.writeFileSync(VIDEO+'/starts.json',JSON.stringify(starts));
 console.log(fails?`FALLARON ${fails}`:'TODO OK');process.exit(fails?1:0)})().catch(e=>{console.log('ERROR',e);process.exit(1)});
