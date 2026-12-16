const {chromium}=require('playwright');const fs=require('fs');
const BUNDLE=fs.readFileSync('/tmp/rt/fbtest.js','utf8');
const URL=process.env.URL||'file:///home/user/a-donde-trabajo-hoy/android/assets/index.html';
const FS='http://127.0.0.1:8085/v1/projects/turnito-e881b/databases/(default)/documents/';
const get=async p=>{const r=await fetch(FS+p,{headers:{Authorization:'Bearer owner'}});return r.json()};
let fails=0;const check=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fails++};
const init=(user)=>BUNDLE+`;window.__TU=${JSON.stringify(user)};const R=TurnitoFB;window.TurnitoFB={...R,
 initializeAuth:(a,o)=>{const x=R.initializeAuth(a,o);R.connectAuthEmulator(x,"http://127.0.0.1:9099",{disableWarnings:true});return x},
 initializeFirestore:(a,o)=>{const d=R.initializeFirestore(a,{localCache:R.memoryLocalCache()});R.connectFirestoreEmulator(d,"127.0.0.1",8085);return d},
 signInWithPopup:(auth)=>R.signInWithCredential(auth,R.GoogleAuthProvider.credential(JSON.stringify({sub:__TU.sub,email:__TU.email,email_verified:true,name:__TU.name})))};`;
const seed=`(()=>{if(localStorage.getItem("seeded"))return;localStorage.setItem("seeded","1");
 localStorage.setItem("adt.disc","1");localStorage.setItem("adt.turnito","1");localStorage.setItem("adt.tour","1");localStorage.setItem("adt.seenv","3.0 prueba");localStorage.setItem("adt.welcomed","1");
 localStorage.setItem("adt.shifts.v1",JSON.stringify([{id:"s1",date:"2026-12-17",kiosk:"Loteria",start:"14:00",end:"22:00",done:false,extra:false},{id:"s2",date:"2026-12-18",kiosk:"Loteria",start:"14:00",end:"22:00",done:false,extra:false},{id:"s3",date:"2026-12-10",kiosk:"Loteria",start:"08:00",end:"12:00",done:true,extra:true}]));
 localStorage.setItem("adt.settings.v1",JSON.stringify({name:"Nico",legajo:"2611"}));
 localStorage.setItem("adt.notes.v1",JSON.stringify({Loteria:"Llave en el cajón"}));})();`;
async function page(b,user,doSeed){const ctx=await b.newContext({viewport:{width:400,height:860}});await ctx.addInitScript(init(user));if(doSeed)await ctx.addInitScript(seed);
 await ctx.route(/cdnjs\.cloudflare\.com/,r=>r.fulfill({path:'/home/user/a-donde-trabajo-hoy/android/assets/'+(r.request().url().includes('xlsx')?'xlsx.full.min.js':'jspdf.umd.min.js'),contentType:'text/javascript'}));const p=await ctx.newPage();p.on('console',m=>{if(/warn|error/.test(m.type()))console.log('CONSOLE',m.text().slice(0,600))});p.on('pageerror',e=>{console.log('PAGEERROR',e.message);fails++});return {ctx,p}}
const vis=async(p,id)=>p.evaluate(i=>{const e=document.getElementById(i);return !!e&&!e.closest('[hidden]')&&!document.getElementById('gate')?.classList.contains('out')},id);
(async()=>{const b=await chromium.launch();
 const nico={sub:"g-nico",email:"nico@test.com",name:"Nico Fuentes"};
 // 1) celu con datos de la 2.6.1 entra por primera vez
 let {ctx,p}=await page(b,nico,true);await p.goto(URL);await p.waitForSelector('#gIn',{timeout:8000});
 check(await vis(p,'gIn'),'se muestra la pantalla de entrar');
 await p.screenshot({path:'/tmp/rt/1-entrar.png'});
 await p.click('#gIn');await p.waitForTimeout(4000);console.log('GATE:',await p.evaluate(()=>document.getElementById('gate')&&document.getElementById('gate').innerText.slice(0,300)));await p.waitForSelector('#gL',{timeout:8000});
 check(await p.inputValue('#gL')==='2611'&&await p.inputValue('#gN')==='Nico','legajo y nombre precargados');
 await p.screenshot({path:'/tmp/rt/3-legajo.png'});
 await p.click('#gGo');await p.waitForSelector('#gYes');await p.screenshot({path:'/tmp/rt/4-confirmar.png'});
 await p.click('#gYes');await p.waitForSelector('.gl',{timeout:8000});await p.screenshot({path:'/tmp/rt/2-subiendo.png'});
 await p.waitForTimeout(5000);console.log('GATE2:',await p.evaluate(()=>document.getElementById('gate')&&document.getElementById('gate').innerText.slice(0,400)));await p.waitForFunction(()=>!document.getElementById('gate'),null,{timeout:10000});
 const me=JSON.parse(await p.evaluate(()=>localStorage.getItem('adt.me')));check(me&&me.legajo==='2611','perfil guardado en el celu');
 const uid=me.uid;
 let u=await get('usuarios/'+uid);check(u.fields&&u.fields.legajo.stringValue==='2611','perfil en la nube');
 let l=await get('legajos/2611');check(l.fields&&l.fields.uid.stringValue===uid,'legajo reservado');
 await p.waitForTimeout(1500);
 let t=await get('usuarios/'+uid+'/turnos');check((t.documents||[]).length===3,'3 turnos subidos ('+(t.documents||[]).length+')');
 let d=await get('usuarios/'+uid+'/datos');const dn=(d.documents||[]).map(x=>x.name.split('/').pop()).sort();check(dn.includes('settings')&&dn.includes('notes'),'ajustes y notas subidos: '+dn);
 check((await p.textContent('#sync')).includes('Sincronizado'),'dice Sincronizado');
 // 2) cambio en el celu llega a la nube
 await p.evaluate(()=>__adtT.putShift({id:"s4",date:"2026-12-20",kiosk:"Loteria",start:"10:00",end:"18:00"}));await p.waitForTimeout(1500);
 t=await get('usuarios/'+uid+'/turnos');check((t.documents||[]).length===4,'turno nuevo subido');
 await p.evaluate(()=>__adtT.delShift("s2"));await p.waitForTimeout(1500);
 t=await get('usuarios/'+uid+'/turnos');check((t.documents||[]).length===3,'turno borrado en la nube');
 check(await p.evaluate(()=>localStorage.getItem('adt.pend'))==='{}','no queda nada pendiente');
 // perfil
 await p.evaluate(()=>{location.hash="#ajustes"});await p.waitForTimeout(500);await p.evaluate(()=>__adtT.cfgPerfil());await p.waitForTimeout(600);
 await p.screenshot({path:'/tmp/rt/7-perfil.png'});
 await p.fill('#sName','Nicolás');await p.click('#pfSave');await p.waitForTimeout(1500);
 u=await get('usuarios/'+uid);check(u.fields.nombre.stringValue==='Nicolás','nombre cambiado en la nube');
 // 3) recargar: entra directo sin pantalla
 await p.reload();await p.waitForTimeout(3500);check(!(await p.$('#gate')),'al volver a abrir no pide entrar');
 check(await p.evaluate(()=>__adtT.shifts.length)===3,'sigue con 3 turnos');
 // 4) otro dispositivo vacío con la misma cuenta
 const o=await page(b,nico,false);await o.p.addInitScript(()=>{localStorage.setItem("adt.disc","1");localStorage.setItem("adt.turnito","1");localStorage.setItem("adt.tour","1")});
 await o.p.goto(URL);await o.p.waitForSelector('#gIn',{timeout:8000});await o.p.click('#gIn');
 await o.p.waitForFunction(()=>!document.getElementById('gate'),null,{timeout:10000});await o.p.waitForTimeout(2000);
 check(await o.p.evaluate(()=>__adtT.shifts.length)===3,'el otro dispositivo baja los 3 turnos sin pedir legajo');
 check(await o.p.evaluate(()=>__adtT.S.name+"|"+__adtT.S.legajo)==='Nicolás|2611','nombre y legajo en el otro dispositivo');
 check(await o.p.evaluate(()=>__adtT.NOTES.Loteria)==='Llave en el cajón','notas en el otro dispositivo');
 // cambio en el otro dispositivo llega al primero
 await o.p.evaluate(()=>__adtT.putShift({id:"s9",date:"2026-12-22",kiosk:"Loteria",start:"09:00",end:"13:00"}));await p.waitForTimeout(2500);
 check(await p.evaluate(()=>__adtT.shifts.some(s=>s.id==="s9")),'el turno cargado en otro dispositivo aparece solo');
 // 5) otra persona con el mismo legajo
 const beto={sub:"g-beto",email:"beto@test.com",name:"Beto"};const q=await page(b,beto,false);
 await q.p.addInitScript(()=>{localStorage.setItem("adt.disc","1")});await q.p.goto(URL);await q.p.waitForSelector('#gIn');await q.p.click('#gIn');
 await q.p.waitForSelector('#gL');await q.p.fill('#gN','Beto');await q.p.fill('#gL','2611');await q.p.click('#gGo');await q.p.click('#gYes');
 await q.p.waitForSelector('#gErr:not([hidden])',{timeout:8000});check((await q.p.textContent('#gErr')).includes('ya lo usa otra cuenta'),'legajo repetido rechazado');
 await q.p.screenshot({path:'/tmp/rt/legajo-repetido.png'});
 // 5b) sin internet: el cambio queda anotado y se sube al volver, aunque se haya cerrado la app
 await ctx.setOffline(true);await p.evaluate(()=>__adtT.putShift({id:"s7",date:"2026-12-23",kiosk:"Loteria",start:"14:00",end:"22:00"}));await p.waitForTimeout(800);
 check((await p.evaluate(()=>localStorage.getItem('adt.pend'))).includes('/turnos/s7'),'sin internet queda pendiente');
 await p.close();await ctx.setOffline(false);p=await ctx.newPage();p.on('pageerror',e=>{console.log('PAGEERROR',e.message);fails++});
 await p.goto(URL);await p.waitForTimeout(5000);
 t=await get('usuarios/'+uid+'/turnos');check((t.documents||[]).some(x=>x.name.endsWith('/s7')),'al volver internet se sube el turno pendiente');
 check(await p.evaluate(()=>__adtT.shifts.some(s=>s.id==="s7")),'el turno pendiente sigue en el celu');
 check(await p.evaluate(()=>localStorage.getItem('adt.pend'))==='{}','ya no queda nada pendiente');
 // 6) cerrar sesión borra el celu y vuelve a pedir entrar
 await p.evaluate(()=>{__adtT.cfgPerfil()});await p.waitForTimeout(500);await p.click('#pfOut');await p.click('#ny');
 await p.waitForSelector('#gIn',{timeout:10000});check(await p.evaluate(()=>__adtT.shifts.length===0&&!localStorage.getItem('adt.me')),'cerrar sesión limpia el celu');
 t=await get('usuarios/'+uid+'/turnos');check((t.documents||[]).length===5,'en la nube siguen los turnos ('+(t.documents||[]).length+')');
 console.log(fails?fails+' FALLAS':'TODO OK');await b.close();process.exit(fails?1:0)})().catch(e=>{console.log('ERROR',e);process.exit(1)});
