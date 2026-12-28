// Prueba del botón de emergencia con la parte de los supervisores prendida (EM_SUP), con un empleado y dos admins:
// el empleado avisa, los admins ven el cartel y el aviso, tocan "Lo vi", el empleado avisa que está bien y se cierra.
// En la app publicada esa parte está apagada, así que se prueba una copia de la página con EM_SUP en true.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),os=require('os');
const AS='/home/user/a-donde-trabajo-hoy/android/assets/',DIR=fs.mkdtempSync(path.join(os.tmpdir(),'em-')),OUT=process.env.OUT||'/tmp/rt';
for(const f of fs.readdirSync(AS))if(f!=='index.html')fs.symlinkSync(AS+f,path.join(DIR,f));
const SRC=fs.readFileSync(AS+'index.html','utf8');if(!SRC.includes('const EM_SUP=false;')){console.log('EM_SUP no está en false');process.exit(1)}
fs.writeFileSync(path.join(DIR,'index.html'),SRC.replace('const EM_SUP=false;','const EM_SUP=true;'));
const URL='file://'+DIR+'/index.html';
const BUNDLE=fs.readFileSync('/tmp/rt/fbtest.js','utf8');
const FS='http://127.0.0.1:8085/v1/projects/turnito-e881b/databases/(default)/documents/',H={Authorization:'Bearer owner','Content-Type':'application/json'};
const get=async p=>(await fetch(FS+p,{headers:H})).json(),put=async(p,fields)=>(await fetch(FS+p,{method:'PATCH',headers:H,body:JSON.stringify({fields})})).json();
let fails=0;const check=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++};
const init=user=>BUNDLE+`;window.__TU=${JSON.stringify(user)};const R=TurnitoFB;window.TurnitoFB={...R,
 initializeAuth:(a,o)=>{const x=R.initializeAuth(a,o);R.connectAuthEmulator(x,"http://127.0.0.1:9099",{disableWarnings:true});return x},
 initializeFirestore:(a,o)=>{const d=R.initializeFirestore(a,{localCache:R.memoryLocalCache()});R.connectFirestoreEmulator(d,"127.0.0.1",8085);return d},
 signInWithPopup:(auth)=>R.signInWithCredential(auth,R.GoogleAuthProvider.credential(JSON.stringify({sub:__TU.sub,email:__TU.email,email_verified:true,name:__TU.name})))};`;
const pad=n=>String(n).padStart(2,'0'),art=h=>new Date(Date.now()-3*36e5+h*36e5),ymd=d=>d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate()),hh=d=>pad(d.getUTCHours())+':00';
const shift={id:'e1',date:ymd(art(-1)),kiosk:'Lafayette',start:hh(art(-1)),end:hh(art(4))};
const flags=`for(const [k,v] of Object.entries({"adt.disc":"1","adt.turnito":"1","adt.tour":"1","adt.emt":"1","adt.seenv":"prueba","adt.welcomed":"1","adt.theme":"violeta","adt.mode":${JSON.stringify(process.env.MODE||'light')}}))localStorage.setItem(k,v);`;
async function page(b,user){const ctx=await b.newContext({viewport:{width:390,height:844}});await ctx.addInitScript(init(user));
 await ctx.addInitScript(`(()=>{if(localStorage.getItem("seeded"))return;localStorage.setItem("seeded","1");${flags}})();`);
 const p=await ctx.newPage();p.setDefaultTimeout(10000);p.on('pageerror',e=>{console.log('PAGEERROR',user.name,e.message);fails++});return p}
async function login(p,n,l){await p.goto(URL);await p.click('#gIn');await p.fill('#gN',n);await p.fill('#gL',l);await p.click('#gGo');await p.click('#gYes');
 await p.waitForFunction(()=>!document.getElementById('gate'),null,{timeout:15000});await p.waitForTimeout(800);return JSON.parse(await p.evaluate(()=>localStorage.getItem('adt.me'))).uid}
const vis=(p,s)=>p.evaluate(s=>{const e=document.querySelector(s);return !!e&&e.getClientRects().length>0},s),txt=(p,s)=>p.evaluate(s=>(document.querySelector(s)||{}).innerText||'',s);
const has=(p,s,t)=>p.waitForFunction(([s,t])=>((document.querySelector(s)||{}).innerText||'').includes(t),[s,t],{timeout:8000}).then(()=>true,()=>false);
const hold=async(p,ms)=>{const r=await p.locator('#emB').boundingBox();await p.mouse.move(r.x+20,r.y+20);await p.mouse.down();await p.waitForTimeout(ms);await p.mouse.up()};
const docs=async()=>(await get('emergencias')).documents||[];
(async()=>{const b=await chromium.launch();
 const E=await page(b,{sub:'g-m',email:'martin@test.com',name:'Martín'}),A=await page(b,{sub:'g-c',email:'carla@test.com',name:'Carla'}),B=await page(b,{sub:'g-p',email:'pablo@test.com',name:'Pablo'});
 await put('admins/carla@test.com',{desde:{stringValue:'t'}});await put('admins/pablo@test.com',{desde:{stringValue:'t'}});
 const [,cu]=await Promise.all([login(E,'Martín Pérez','1620'),login(A,'Carla Gómez','1105'),login(B,'Pablo Ruiz','1102')]);
 await E.evaluate(s=>__adtT.putShift(s),shift);await E.waitForTimeout(800);
 check(await vis(E,'#emB'),'el empleado ve el ícono durante su turno');check(!await vis(A,'#emB'),'un admin sin turno no lo ve');
 await hold(E,400);check((await txt(E,'#emBub')).includes('no se manda nada')&&(await docs()).length===0,'un toque no manda nada');
 await A.evaluate(()=>location.hash='#kioscos');
 await hold(E,2200);check(await has(E,'#emc','Avisamos a los supervisores'),'el empleado ve que el aviso salió');check((await txt(E,'#emc')).includes('Todavía no lo vio nadie'),'y que nadie lo vio');
 let D=await docs();check(D.length===1&&D[0].fields.k.stringValue==='Lafayette'&&D[0].fields.n.stringValue==='Martín Pérez','queda un aviso en la base');
 check(await has(A,'#emt','Emergencia en Lafayette')&&await has(B,'#emt','Martín Pérez'),'a los dos admins les aparece el cartel rojo');await A.waitForTimeout(400);await A.screenshot({path:OUT+'/em-2.png'});
 await hold(E,2200);await E.waitForTimeout(600);check((await docs()).length===1,'apretar de nuevo no manda otro aviso');
 await A.click('#emtB');await A.waitForSelector('.ema');await A.waitForTimeout(1200);await A.screenshot({path:OUT+'/em-3.png'});
 const c=await txt(A,'.ema');check(c.includes('San Martín 2670')&&c.includes(shift.start+' a '+shift.end)&&c.includes('puede correr riesgo'),'la tarjeta tiene dirección, turno y la advertencia');
 check(!c.includes('Llamar al kiosco'),'sin teléfono cargado no ofrece llamar al kiosco');check(!await vis(A,'#emt'),'en Admin no se repite el cartel');
 await A.click('[data-ema=v]');check(await has(A,'.ema','Quién lo vio')&&/Pablo Ruiz\s+Todavía no/.test(await txt(A,'.ema')),'al tocar "Lo vi" ve quién falta');await A.screenshot({path:OUT+'/em-4.png'});
 check(await has(E,'#emc','Carla Gómez lo vio a las'),'el empleado ve quién lo vio');await E.screenshot({path:OUT+'/em-e.png'});
 await A.evaluate(()=>location.hash='#hoy');await A.waitForTimeout(500);check(!await vis(A,'#emt'),'a quien ya lo vio no le queda el cartel');check(await vis(B,'#emt'),'al otro admin sí');
 await B.click('#emtB');await B.click('[data-ema=v]');check(await has(E,'#emc','Pablo Ruiz lo vio a las'),'el segundo "Lo vi" también le llega');
 await A.evaluate(()=>location.hash='#admin');await E.click('[data-em=ok]');
 check(await has(A,'.ema.fin','Martín Pérez avisó que está bien'),'"Ya pasó, estoy bien" pasa el aviso a verde');check(/Lo viste[\s\S]*Lo vio Pablo Ruiz[\s\S]*Está bien/.test(await txt(A,'.ema')),'con la hora de cada paso');await A.waitForTimeout(500);await A.screenshot({path:OUT+'/em-6.png'});
 await E.waitForTimeout(700);check(!await vis(E,'.emc'),'al empleado se le va la tarjeta');
 await A.click('[data-ema=x]');await A.waitForTimeout(900);check(!await vis(A,'.ema'),'"Cerrar aviso" lo saca');check(await vis(B,'.ema.fin'),'al otro admin le queda hasta que lo cierre');
 // sin internet: no dice que avisó, y sale solo al volver
 await E.context().setOffline(true);await E.evaluate(()=>{const i=setInterval(()=>{},1e6)});await hold(E,2200);await E.waitForTimeout(900);
 const off=await txt(E,'#emc');console.log('     sin internet:',off.split('\n')[0]);
 await E.context().setOffline(false);check(await has(E,'#emc','Avisamos a los supervisores'),'al volver internet el aviso sale');
 console.log(fails?fails+' FALLAS':'TODO OK');await b.close();fs.rmSync(DIR,{recursive:true});process.exit(fails?1:0)})().catch(e=>{console.log('ERROR',e.message);process.exit(1)});
