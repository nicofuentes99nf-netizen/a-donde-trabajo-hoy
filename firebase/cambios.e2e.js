const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),os=require('os');
const BUNDLE=fs.readFileSync('/tmp/rt/fbtest.js','utf8');
// En la app la función está apagada (CX_ON): primero se prueba el botón gris y después todo lo demás en una copia con CX_ON en true.
const AS='/home/user/a-donde-trabajo-hoy/android/assets/',DIR=fs.mkdtempSync(path.join(os.tmpdir(),'cx-'));
for(const f of fs.readdirSync(AS))if(f!=='index.html')fs.symlinkSync(AS+f,path.join(DIR,f));
const SRC=fs.readFileSync(AS+'index.html','utf8');if(!SRC.includes('const CX_ON=false;')){console.log('CX_ON no está en false');process.exit(1)}
fs.writeFileSync(path.join(DIR,'index.html'),SRC.replace('const CX_ON=false;','const CX_ON=true;'));
let URL='file://'+AS+'index.html';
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
/* Cambio de turno (3.3): Carla pide, Nahuel contesta y Nico (admin) aprueba. Incluye un día de un kiosco fijo. */
const V=x=>typeof x==='string'?{stringValue:x}:{mapValue:{fields:Object.fromEntries(Object.entries(x).map(([k,v])=>[k,V(v)]))}};
const patch=async(p,mask,o)=>{const r=await fetch(FS+p+'?'+mask.map(m=>'updateMask.fieldPaths='+encodeURIComponent('`'+m+'`')).join('&'),{method:'PATCH',headers:H,body:JSON.stringify({fields:V(o).mapValue.fields})});if(!r.ok)console.log(await r.text())};
const KD=async()=>{const f=(await get('fijos/kioscos')).fields||{},o={};for(const k in f){const v=JSON.parse(f[k].stringValue);o[v.k]=v}return o};
(async()=>{const b=await chromium.launch(),SH=process.env.SHOTS;
 const O=await page(b,{sub:"g-olga",email:"olga@test.com",name:"Olga Paz"}),o=O.p;o.setDefaultTimeout(6000);const ou=await login(o,"Olga Paz","1900");
 await o.evaluate(d=>{__adtT.putShift({id:"o1",date:d,kiosk:"Sacoa",start:"09:00",end:"15:00"});location.hash='#horarios'},plus(2));await o.waitForTimeout(3000);
 check(await o.evaluate(()=>{const x=document.getElementById('bSwap');return x.offsetWidth>0&&x.classList.contains('cxoff')&&x.getAttribute('aria-disabled')==='true'&&!x.querySelector('.nb')}),'apagado: el botón se ve gris y sin NUEVO');if(SH)await o.screenshot({path:SH+'/00-gris.png'});
 await o.click('#bSwap',{force:true});await o.waitForTimeout(600);check(/todavía no está habilitada/.test(await o.evaluate(()=>document.getElementById('sheet').innerText)),'al tocarlo avisa');if(SH)await o.screenshot({path:SH+'/00-cartel.png'});
 await o.click('#nc');await o.waitForTimeout(400);check(await o.evaluate(()=>!document.querySelector('.modal.on')),'y se cierra');
 check(!(await docs('semanas')).some(d=>(d.fields||{})[ou]),'apagado no comparte los turnos de la semana');await O.ctx?.close();URL='file://'+DIR+'/index.html';
 const E=await page(b,{sub:"g-carla",email:"carla@test.com",name:"Carla Ruiz"}),N=await page(b,{sub:"g-nahuel",email:"nahuel@test.com",name:"Nahuel Gómez"}),A=await page(b,{sub:"g-nico",email:"nico@test.com",name:"Nico"}),c=E.p,n=N.p,p=A.p;
 for(const x of[c,n,p])x.setDefaultTimeout(6000);
 const[cu,nu]=await Promise.all([login(c,"Carla Ruiz","1820"),login(n,"Nahuel Gómez","1751"),login(p,"Nico","2611")]);
 const d3=plus(3),d4=plus(4),d5=plus(5),d6=plus(6),wd=d=>new Date(d+'T00:00:00Z').getUTCDay(),as=(d,k,s,e)=>({date:d,kiosk:k,start:s,end:e});
 const kf={k:"Loteria",o:"08:00",c:"15:00",d:String(wd(d5)),emp:[cu],b:[{i:"bb1",u:cu,s:"08:00",e:"15:00",d:String(wd(d5)),f:today}],ex:{}};await put('fijos/kioscos',{loteria:{stringValue:JSON.stringify(kf)}});
 await patch('usuarios/'+cu+'/datos/turnos',['a'],{a:{a1:as(d3,"Lafayette","17:00","23:00"),a2:as(d4,"Lafayette","17:00","23:00"),a4:as(d6,"Lafayette","17:00","23:00"),"kf-bb1":{kiosk:"Loteria",start:"08:00",end:"15:00",d:String(wd(d5)),from:today,kf:"1"}}});
 await patch('usuarios/'+nu+'/datos/turnos',['a'],{a:{b1:as(d3,"Peatonal","09:00","15:00"),b4:as(d6,"Lafayette","20:00","23:30")}});
 await n.evaluate(([d])=>__adtT.putShift({id:"own1",date:d,kiosk:"Sacoa",start:"09:00",end:"15:00"}),[d4]);
 await put('admins/nico@test.com',{desde:{stringValue:'test'}});await p.evaluate(()=>{localStorage.setItem('adt.admAt','0');location.hash='#ajustes'});await p.waitForFunction(()=>!document.querySelector('nav.tabs a[data-v="admin"]').hidden);
 await c.waitForTimeout(3500);await c.evaluate(()=>{const b=document.querySelector('[data-asgok]');b&&b.click()});await n.evaluate(()=>{const b=document.querySelector('[data-asgok]');b&&b.click()});
 const T=(x,ms)=>x.waitForTimeout(ms||350),tx=(x,q)=>x.evaluate(q=>[...document.querySelectorAll(q)].map(z=>z.innerText).join('|').replace(/\s+/g,' '),q),shot=async(x,m)=>{if(SH){await T(x,900);await x.screenshot({path:SH+'/cx-'+m+'.png'})}},toastT=x=>x.evaluate(()=>document.getElementById('toast').innerText);
 const cam=async()=>(await docs('cambios')).map(d=>({id:d.name.split('/').pop(),st:d.fields.st.stringValue})),card=async(x,re)=>{await x.waitForFunction(r=>!document.getElementById('achO').hidden&&new RegExp(r).test(document.getElementById('achCard').innerText),re,{timeout:8000}).catch(()=>{});return tx(x,'#achCard')},SHF=x=>x.evaluate(()=>__adtT.shifts.map(s=>({id:s.id,d:s.date,k:s.kiosk,s:s.start,asg:s.asg})));
 check((await docs('semanas')).length>=4,'cada uno anota sus 4 semanas');
 await p.evaluate(()=>location.hash='#horarios');await T(p);check(!(await p.isVisible('#bSwap')),'al admin no le aparece Cambiar turno');
 await c.evaluate(()=>location.hash='#horarios');await T(c);check(await c.isVisible('#bSwap'),'botón Cambiar turno en Horarios');await shot(c,'01-boton');
 const pedir=async(d,sh)=>{await c.click('#bSwap');await T(c);const id=await c.evaluate(([d])=>{const s=__adtT.shifts.find(x=>x.date===d&&x.asg);return s.id},[d]);await c.click(`[data-cxs="${id}"]`);if(sh)await shot(c,sh+'a');await c.click('#cxG');await c.waitForSelector('[data-cxu]');await c.fill('#cxQ','1751');await T(c,150);const li=await tx(c,'#cxL');if(await c.isDisabled('[data-cxu]'))return li;await c.click('[data-cxu]');if(sh)await shot(c,sh+'b');await c.click('#cxG');await T(c,900);return li};
 // 1. cambio completo, los dos con turno
 let li=await pedir(d3,'02');check(/Peatonal 9 a 15/.test(li),'ve qué tiene Nahuel ese día: '+li);check((await cam()).length===1&&/Solicitud enviada a Nahuel/.test(await toastT(c)),'pedido enviado');
 check(/Esperando que Nahuel acepte/.test(await tx(c,'#cxb'))&&/Pendiente/.test(await tx(c,'#slist')),'queda pendiente');await shot(c,'03-pendiente');
 let k=await card(n,'SOLICITUD');check(/Carla \(\d+\) te pide cambiar un turno/.test(k)&&/Dejás Peatonal/.test(k)&&/Te toca Lafayette/.test(k),'a Nahuel le llega el cartel: '+k);await shot(n,'04-solicitud');
 await n.evaluate(()=>__back());await T(n,500);await n.evaluate(()=>location.hash='#horarios');await T(n);check(/espera tu respuesta/.test(await tx(n,'#cxb')),'si lo cierra sin contestar queda en Horarios');await n.click('[data-cxv]');await T(n,900);await n.click('#cxY');await T(n,900);check((await cam())[0].st==='a','Nahuel acepta');
 check(await p.evaluate(()=>(document.querySelector('.cxt')||{}).textContent)==='1','al admin le aparece el numerito en la pestaña');await p.evaluate(()=>location.hash='#admin');await T(p,1500);check(/Cambios de turno/.test(await tx(p,'#admX'))&&/Los dos aceptaron/.test(await tx(p,'#admX')),'sección Cambios de turno');await shot(p,'05-admin');
 await p.click('[data-cxa]');await T(p,1800);check(/aprobado/.test(await toastT(p)),'aprobado: '+await toastT(p));
 k=await card(c,'APROBADO');check(/Antes Lafayette/.test(k)&&/Ahora Peatonal/.test(k),'Carla ve el cambio aprobado');await shot(c,'06-aprobado');
 let sc=(await SHF(c)).filter(s=>s.d===d3),sn=(await SHF(n)).filter(s=>s.d===d3);check(sc.length===1&&sc[0].k==='Peatonal'&&sn.length===1&&sn[0].k==='Lafayette'&&sn[0].asg,'turnos cruzados');
 await c.click('#cxY');await T(c,900);check(/Cambiado/.test(await tx(c,'#slist'))&&!/Te asignaron/.test(await tx(c,'#bans')),'queda como Cambiado y sin otro cartel');await shot(c,'07-cambiado');await card(n,'APROBADO');await n.click('#cxY');await T(n,1200);check((await cam()).length===0,'cuando lo ven los dos, el pedido se borra');
 // 2. rechaza el compañero, que tenía un turno cargado por él
 li=await pedir(d4);check(/Sacoa 9 a 15/.test(li),'también ve los turnos que se cargó el compañero');await card(n,'SOLICITUD');await n.click('#cxN');k=await card(c,'RECHAZADO');check(/Nahuel \(\d+\) no aceptó/.test(k),'Carla ve que no aceptó: '+k);await shot(c,'08-rechazado');await c.click('#cxY');await T(c,1000);check((await cam()).length===0,'y se borra');
 // 3. el mismo día de nuevo: acepta y lo rechaza el admin
 await pedir(d4);await card(n,'SOLICITUD');await n.click('#cxY');await T(p,1000);await p.click('[data-cxr]');await T(p,900);check(/supervisor no aprobó/.test(await card(c,'RECHAZADO'))&&/supervisor no aprobó/.test(await card(n,'RECHAZADO')),'rechaza el admin: les avisa a los dos');await c.click('#cxY');await T(c,700);await n.click('#cxY');await T(n,1000);check((await cam()).length===0,'y se borra');
 // 4. cambia el horario en el medio: no se puede aprobar
 await pedir(d4);await card(n,'SOLICITUD');await n.click('#cxY');await T(n,900);await n.evaluate(([d])=>__adtT.putShift({id:"own1",date:d,kiosk:"Sacoa",start:"10:00",end:"15:00"}),[d4]);await T(n,900);await p.click('[data-cxa]');await T(p,1500);check(/El horario de Nahuel cambió/.test(await tx(p,'#sheet')),'si el turno cambió, no se aprueba');await shot(p,'09-nosepuede');await p.click('#nc');await T(p);
 await c.click('[data-cxc]');await T(c);await c.click('#ny');await T(c,1000);check((await cam()).length===0&&/cancelado/.test(await toastT(c)),'Carla lo cancela');
 // 5. un día de su kiosco fijo, con Nahuel libre
 li=await pedir(d5,'10');check(/Franco/.test(li),'Nahuel está libre: '+li);await card(n,'SOLICITUD');await n.click('#cxY');await T(p,1000);await p.click('[data-cxa]');await T(p,1800);k=await card(c,'APROBADO');check(/Ya tenés Franco/.test(k)&&/Nahuel \(\d+\) cubre tu turno/.test(k),'Carla queda libre: '+k);await c.click('#cxY');await T(c,900);
 const kd=JSON.parse((await get('fijos/kioscos')).fields.loteria.stringValue),nt=(await TD(nu)).a;check(kd.ex[d5]&&kd.ex[d5][0].w===nu&&!!nt['kc-bb1-'+d5],'en el kiosco fijo figura que cubre Nahuel');check(/Te cubre Nahuel/.test(await tx(c,'.abr')),'franco en Horarios');await c.evaluate(()=>location.hash='#hoy');await T(c);check(!/franco el/i.test(await tx(c,'#bans')),'sin un segundo cartel de franco');
 // y Nahuel se lo devuelve
 await card(n,'APROBADO');await n.click('#cxY');await T(n,900);await n.evaluate(()=>location.hash='#horarios');await T(n);await n.click('#bSwap');await T(n);await n.click(`[data-cxs="kc-bb1-${d5}"]`);await n.click('#cxG');await n.waitForSelector('[data-cxu]');await n.click(`[data-cxu="${cu}"]`);await n.click('#cxG');await card(c,'SOLICITUD');await c.click('#cxY');await T(p,1000);await p.click('[data-cxa]');await T(p,1800);
 sc=(await SHF(c)).filter(s=>s.d===d5);sn=(await SHF(n)).filter(s=>s.d===d5);check(sc.length===1&&sc[0].k==='Loteria'&&sn.length===0,'se lo devuelve y queda como al principio');for(const x of[c,n]){await card(x,'APROBADO');await x.click('#cxY');await T(x,700)}
 // 6. turnos que cargó uno mismo: dos el mismo día y uno de su horario fijo
 const d7=plus(7),d8=plus(8),own=(x,id,d,k,s,e)=>x.evaluate(z=>__adtT.putShift(z),{id,date:d,kiosk:k,start:s,end:e});
 await own(c,"c1",d7,"Aldrey","08:00","12:00");await own(c,"c2",d7,"Sacoa","18:00","22:00");await own(n,"n1",d7,"Peatonal","13:00","17:00");
 const pide=async id=>{await c.evaluate(()=>location.hash='#horarios');await T(c);await c.click('#bSwap');await T(c);await c.click(`[data-cxs="${id}"]`);await c.click('#cxG');await c.waitForSelector('[data-cxu]');await c.click(`[data-cxu="${nu}"]`);await c.click('#cxG');await card(n,'SOLICITUD');await n.click('#cxY');await T(p,1000);await p.click('[data-cxa]');await T(p,1800);await card(c,'APROBADO');await c.click('#cxY');await card(n,'APROBADO');await n.click('#cxY');await T(c,1500)};
 const dd=async(x,d)=>(await SHF(x)).filter(s=>s.d===d).map(s=>s.k+' '+s.s).sort().join(', ');
 await T(c,4000);
 await pide("c1");check(await dd(c,d7)==='Peatonal 13:00, Sacoa 18:00'&&await dd(n,d7)==='Aldrey 08:00','turno cargado por uno mismo: se cruza y no pierde el otro de ese día ('+await dd(c,d7)+' / '+await dd(n,d7)+')');
 await c.evaluate(([d,w])=>{__adtT.S.fixed={on:true,kiosk:"Aldrey",since:d,days:{[w]:{on:true,start:"15:00",end:"23:00"}},skip:[]};__adtResume()},[d8,wd(d8)]);await T(c,2500);
 check(await dd(c,d8)==='Aldrey 15:00','tiene su horario fijo propio ese día');await pide("fx-"+d8);await c.evaluate(()=>__adtResume());await T(c,800);check(await dd(c,d8)===''&&await dd(n,d8)==='Aldrey 15:00','un día de su horario fijo propio: queda libre y no se vuelve a cargar solo ('+await dd(c,d8)+' / '+await dd(n,d8)+')');
 console.log(fails?fails+' FALLAS':'TODO OK');await b.close();process.exit(fails?1:0)})().catch(e=>{console.log('ERROR',String(e.stack||e).replace(/Call log[\s\S]*?\n\n/,'').slice(0,500));process.exit(1)});
