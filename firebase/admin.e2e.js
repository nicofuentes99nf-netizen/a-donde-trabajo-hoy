const {chromium}=require('playwright');const fs=require('fs');const X=require('/home/user/a-donde-trabajo-hoy/android/assets/xlsx.full.min.js');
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
async function page(b,user,extra){const ctx=await b.newContext({viewport:{width:400,height:860}});await ctx.addInitScript(init(user));
 await ctx.addInitScript(`(()=>{if(localStorage.getItem("seeded"))return;localStorage.setItem("seeded","1");${flags}${extra||""}})();`);
 await ctx.route(/cdnjs\.cloudflare\.com/,r=>r.fulfill({path:'/home/user/a-donde-trabajo-hoy/android/assets/'+(r.request().url().includes('xlsx')?'xlsx.full.min.js':'jspdf.umd.min.js'),contentType:'text/javascript'}));const p=await ctx.newPage();p.on('console',m=>{if(/error/.test(m.type()))console.log('CONSOLE',m.text().slice(0,400))});p.on('pageerror',e=>{console.log('PAGEERROR',e.message);fails++});return {ctx,p}}
async function login(p,n,l){await p.goto(URL);await p.waitForSelector('#gIn',{timeout:10000});await p.click('#gIn');await p.waitForSelector('#gL',{timeout:10000});
 await p.fill('#gN',n);await p.fill('#gL',l);await p.click('#gGo');await p.click('#gYes');
 await p.waitForFunction(()=>!document.getElementById('gate'),null,{timeout:15000});await p.waitForTimeout(1500);return JSON.parse(await p.evaluate(()=>localStorage.getItem('adt.me'))).uid}
const docs=async p=>(await get(p)).documents||[];
const F=x=>(x&&x.mapValue&&x.mapValue.fields)||{};
const agE=async()=>{const out=[];for(const d of await docs('agenda')){const f=d.fields||{};for(const k in f){if(k==='d'||k==='k')continue;const e=F(f[k]);out.push({uid:k,d:f.d.stringValue,k:f.k.stringValue,h:((e.h||{}).arrayValue||{}).values?.map(v=>v.stringValue)||[]})}}return out};
const TD=async uid=>{const d=await get('usuarios/'+uid+'/datos/turnos');const f=d.fields||{};return {t:F(f.t),a:F(f.a),ao:F(f.ao)}};
(async()=>{const b=await chromium.launch();
 // empleado
 const E=await page(b,{sub:"g-nahuel",email:"nahuel@test.com",name:"Nahuel Gómez"});
 const eu=await login(E.p,"Nahuel Gómez","1751");
 await E.p.evaluate(([d,a,z])=>__adtT.putShift({id:"e1",date:d,kiosk:"Loteria",start:a,end:z}),[today,hh(-1),hh(3)]);
 await E.p.evaluate(([d])=>__adtT.putShift({id:"e2",date:d,kiosk:"Peatonal",start:"09:00",end:"15:00"}),[plus(3)]);
 await E.p.evaluate(([d])=>__adtT.putShift({id:"e0",date:d,kiosk:"Peatonal",start:"09:00",end:"15:00",done:true}),[plus(-2)]);
 // admin (con un turno de la 2.6.1 hoy en Loteria)
 const A=await page(b,{sub:"g-nico",email:"nico@test.com",name:"Nico"},`localStorage.setItem("adt.shifts.v1",JSON.stringify([{id:"a1",date:"${today}",kiosk:"Loteria",start:"${hh(-2)}",end:"${hh(2)}"}]));`);
 const au=await login(A.p,"Nico","2611");
 await A.p.waitForTimeout(2500);
 let ag=await agE();check(ag.length===2&&ag.every(x=>x.d===today),'agenda: solo los 2 turnos de los próximos días ('+JSON.stringify(ag)+')');check((await docs('agenda')).length===1,'un solo documento para ese kiosco y día');
 // turno compartido en Hoy, para los dos
 await A.p.waitForTimeout(1000);
 const shA=await A.p.evaluate(()=>(document.querySelector('#sign .share')||{}).innerText||'');check(/Compartís turno .* con Nahuel 1751/.test(shA),'el admin ve "Compartís turno con Nahuel 1751": '+shA.replace(/\n/g,' '));
 await E.p.evaluate(()=>{for(const k in __adtT.AGC||{})__adtT.AGC[k].at-=4*6e4;document.dispatchEvent(new Event('visibilitychange'))});await E.p.waitForTimeout(1500);
 const shE=await E.p.evaluate(()=>(document.querySelector('#sign .share')||{}).innerText||'');check(/con Nico 2611/.test(shE),'el empleado ve "Compartís turno con Nico 2611"');
 await E.p.screenshot({path:'/tmp/rt/a5-hoy-compartis.png'});
 check(await A.p.evaluate(()=>document.querySelector('nav.tabs a[data-v="admin"]').hidden),'sin marca de admin no hay pestaña Admin');
 // marcar admin y volver a abrir
 await put('admins/nico@test.com',{desde:{stringValue:'test'}});
 await A.p.reload();await A.p.waitForTimeout(4000);
 check(await A.p.evaluate(()=>document.querySelector('nav.tabs a[data-v="admin"]').hidden),'al volver a abrir no se lee de nuevo la marca (se mira una vez por día)');
 // al entrar a Configuración se vuelve a mirar
 await A.p.evaluate(()=>{localStorage.setItem('adt.admAt','0');location.hash='#ajustes'});await A.p.waitForTimeout(2500);
 check(!(await A.p.evaluate(()=>document.querySelector('nav.tabs a[data-v="admin"]').hidden)),'con la marca aparece la pestaña Admin');
 await A.p.evaluate(()=>{location.hash="#admin"});await A.p.waitForTimeout(2000);
 const stats=await A.p.evaluate(()=>[...document.querySelectorAll('.ast b')].map(x=>x.textContent).join(','));check(stats==='2,0,2','stats Trabajando, Entran hoy, Usuarios = '+stats);
 await A.p.screenshot({path:'/tmp/rt/a8-admin.png'});
 await A.p.fill('#admQ','1751');await A.p.waitForTimeout(300);check(await A.p.evaluate(()=>document.querySelectorAll('#admL .urow').length)===1,'buscar por legajo');
 await A.p.fill('#admQ','nahuel@');await A.p.waitForTimeout(300);check(await A.p.evaluate(()=>document.querySelectorAll('#admL .urow').length)===1,'buscar por mail');
 await A.p.fill('#admQ','');await A.p.click('#admC [data-af="adm"]');check(await A.p.evaluate(()=>document.querySelectorAll('#admL .urow').length)===1,'filtro Admins');
 await A.p.click('#admC [data-af="all"]');
 // mi propia ficha: no me puedo asignar
 await A.p.click(`[data-u="${au}"]`);await A.p.waitForTimeout(800);check(await A.p.evaluate(()=>document.getElementById('afA').disabled),'a uno mismo no se le asigna');
 await A.p.click('#afB');
 // ficha del empleado
 await A.p.click(`[data-u="${eu}"]`);await A.p.waitForTimeout(1500);
 check((await A.p.textContent('#v-admin')).includes('Ahora está trabajando en'),'ficha: ahora está trabajando');
 await A.p.screenshot({path:'/tmp/rt/a9-ficha.png'});
 // varios días
 await A.p.click('#afA');await A.p.waitForTimeout(500);await A.p.click('[data-asm="many"]');
 for(const d of [plus(1),plus(2)]){if(!(await A.p.$(`[data-md="${d}"]`)))await A.p.click('[data-mm="1"]');await A.p.click(`[data-md="${d}"]`)}
 await A.p.click('[data-pr="17:00-23:00"]');await A.p.screenshot({path:'/tmp/rt/a11-varios.png'});
 await A.p.click('#asGo');await A.p.waitForTimeout(2000);
 let et=await TD(eu);check(Object.keys(et.a).length===2,'2 turnos asignados en la nube');
 ag=await agE();check(ag.filter(x=>x.uid===eu&&x.h.some(h=>h.endsWith('a'))).length===2,'y en la agenda');
 // excel que reemplaza el turno que cargó él
 const dia=n=>plus(n).split('-').reverse().join('/'),xls=(f,rows)=>{const w=X.utils.book_new();X.utils.book_append_sheet(w,X.utils.aoa_to_sheet([["Fecha","Kiosco","Horario"],...rows]),"H");fs.writeFileSync(f,X.write(w,{type:'buffer',bookType:'xlsx'}))};
 // archivos con días que ya pasaron
 xls('/tmp/rt/viejo.xlsx',[[dia(-2),"Hermitage","18 a 23"]]);xls('/tmp/rt/sin-pisar.xlsx',[[dia(-5),"Hermitage","18 a 23"],[dia(9),"Hermitage","18 a 23"]]);
 const ws=X.utils.aoa_to_sheet([["Fecha","Kiosco","Horario"],[dia(-3),"Hermitage","18 a 23"],[dia(-2),"Hermitage","18 a 23"],[plus(3).split('-').reverse().join('/'),"Hermitage","18 a 23"],[plus(4).split('-').reverse().join('/'),"Hermitage","18 a 23"]]);
 const wb=X.utils.book_new();X.utils.book_append_sheet(wb,ws,"H");fs.writeFileSync('/tmp/rt/horarios-nahuel.xlsx',X.write(wb,{type:'buffer',bookType:'xlsx'}));
 check(await A.p.evaluate(()=>!window.XLSX),'el lector de Excel no se carga al abrir la app');
 await A.p.click('#afX');await A.p.waitForTimeout(600);await A.p.setInputFiles('#asFile','/tmp/rt/viejo.xlsx');await A.p.waitForTimeout(800);
 check(!(await A.p.$('#asGo'))&&(await A.p.evaluate(()=>document.body.innerText)).includes('no tiene turnos de hoy en adelante'),'Excel todo de días pasados que ya tenía: avisa y no carga nada');
 await A.p.setInputFiles('#asFile','/tmp/rt/sin-pisar.xlsx');await A.p.waitForTimeout(800);
 check(/2 turnos encontrados/.test(await A.p.evaluate(()=>document.getElementById('sheet').innerText))&&!/Se lee de hoy/.test(await A.p.evaluate(()=>document.getElementById('sheet').innerText)),'Excel que no pisa nada: se lee entero');
 await A.p.setInputFiles('#asFile','/tmp/rt/horarios-nahuel.xlsx');await A.p.waitForTimeout(800);
 {const s=await A.p.evaluate(()=>document.getElementById('sheet').innerText);check(/2 turnos encontrados/.test(s)&&/Se lee de hoy en adelante/.test(s),'Excel con días pasados: se lee de hoy en adelante y avisa')}
 check(await A.p.evaluate(()=>document.querySelectorAll('.rtag').length)===1,'Excel: marca "Reemplaza" en el día que ya tenía');
 await A.p.screenshot({path:'/tmp/rt/a12-excel.png'});
 await A.p.click('#asGo');await A.p.waitForTimeout(2000);
 et=await TD(eu);check(Object.keys(et.a).length===4,'4 asignados en total');
 {const vt=await A.p.evaluate(()=>document.getElementById('v-admin').innerText);check(!vt.includes('09:00 a 15:00'),'en la ficha ya no se ve el turno que reemplaza: '+vt.replace(/\n/g,' | ').slice(0,700))}
 await A.p.screenshot({path:'/tmp/rt/a9b-ficha-asignados.png'});
 // el empleado los recibe
 await E.p.waitForTimeout(2500);
 check(await E.p.evaluate(()=>__adtT.shifts.filter(s=>s.asg).length)===4,'el empleado recibe los 4 asignados');
 check(await E.p.evaluate(()=>!__adtT.shifts.some(s=>s.id==='e2')),'el turno que cargó él ese día se reemplazó');
 et=await TD(eu);check(!('e2' in et.t),'y se borró de la nube');
 check('e0' in et.t&&await E.p.evaluate(()=>__adtT.shifts.some(s=>s.id==='e0'&&s.done)),'el turno realizado de un día pasado queda como estaba');
 const ban=await E.p.evaluate(()=>(document.querySelector('#bans .asgb')||{}).innerText||'');check(/Te asignaron 4 turnos nuevos/.test(ban),'cartel en Hoy: '+ban.replace(/\n/g,' '));
 check(/Reemplazan/.test(ban),'el cartel dice que reemplazan lo que tenía');
 await E.p.screenshot({path:'/tmp/rt/a5b-hoy-cartel.png'});
 await E.p.evaluate(()=>{location.hash="#horarios"});await E.p.waitForTimeout(600);
 check(await E.p.evaluate(()=>document.querySelectorAll('#slist .tag.asg').length)===4,'en Horarios dicen "Asignado"');
 check(await E.p.evaluate(()=>document.querySelectorAll('#slist [data-lk]').length)===4,'con candado en vez de lápiz');
 await E.p.screenshot({path:'/tmp/rt/a6-horarios.png',fullPage:true});
 check(await E.p.evaluate(()=>document.querySelectorAll('#slist .q, #slist .qb').length)>0,'el turno reemplazado tiene el "!"');await E.p.click('#slist [data-asgok]');await E.p.waitForTimeout(800);check(!(await E.p.$('#slist .asgb')),'el cartel se cierra');
 await E.p.waitForTimeout(1500);check(await E.p.evaluate(()=>!__adtT.shifts.some(s=>s.chg)),'al cerrar el cartel se va el "!"');
 await E.p.reload();await E.p.waitForTimeout(4000);check(await E.p.evaluate(()=>!__adtT.shifts.some(s=>s.chg)&&__adtT.shifts.filter(s=>s.asg).length===4),'y no vuelve al abrir de nuevo la app');
 // el empleado marca uno como realizado (permitido) e intenta cambiar el kiosco (no se guarda en la nube)
 const sid=await E.p.evaluate(()=>__adtT.shifts.find(s=>s.asg).id);
 await E.p.evaluate(id=>{const s=__adtT.shifts.find(x=>x.id===id);__adtT.putShift({...s,cl:"y"})},sid);await E.p.waitForTimeout(1500);
 et=await TD(eu);check(F(et.ao[sid]).cl?.stringValue==='y','marcar "cierro yo" en un asignado se guarda');
 // los días vencidos de la agenda se borran solos
 await put('agenda/2020-01-01_loteria',{d:{stringValue:'2020-01-01'},k:{stringValue:'Loteria'}});
 await E.p.evaluate(()=>{const w=JSON.parse(localStorage.getItem('adt.agw2')||'{}');w['2020-01-01_loteria']={s:'x',k:'Loteria'};localStorage.setItem('adt.agw2',JSON.stringify(w))});
 await E.p.reload();await E.p.waitForTimeout(6000);
 check(!(await get('agenda/2020-01-01_loteria')).fields,'el día vencido de la agenda se borró');
 check(!JSON.parse(await E.p.evaluate(()=>localStorage.getItem('adt.agw2')))['2020-01-01_loteria'],'y ya no queda anotado en el celu');
 check((await agE()).some(x=>x.uid===eu),'las entradas de los próximos días siguen');
 // ranking
 let r1=await A.p.evaluate(()=>__adtT.rankAfter(1500));check(r1.includes('Puesto 1'),'admin entra al ranking: '+r1);
 let r2=await E.p.evaluate(()=>__adtT.rankAfter(900));check(r2.includes('Puesto 2'),'empleado entra: '+r2);
 let r3=await E.p.evaluate(()=>__adtT.rankAfter(800));check(r3==='','un puntaje menor no cambia nada');
 const rk=await docs('ranking');check(rk.length===2,'2 puntajes de siempre');
 const mk=await docs('rankingMes/'+today.slice(0,7)+'/puntajes');check(mk.length===2,'2 puntajes del mes');
 await E.p.evaluate(()=>{__adtT.openGame()});await E.p.waitForTimeout(1500);await E.p.screenshot({path:'/tmp/rt/r0-juego.png'});
 await E.p.evaluate(()=>__adtT.gameEnd(1700));await E.p.waitForTimeout(3500);await E.p.screenshot({path:'/tmp/rt/r1-fin.png'});
 await E.p.evaluate(()=>__adtT.openRank());await E.p.waitForTimeout(1500);
 const rows=await E.p.evaluate(()=>[...document.querySelectorAll('#rkL li')].map(x=>x.innerText.replace(/\n/g,' ')));check(rows.length===2&&/VOS/.test(rows[0]),'ranking: '+JSON.stringify(rows));
 await E.p.screenshot({path:'/tmp/rt/r2-ranking.png'});
 await E.p.click('[data-rk="mes"]');await E.p.waitForTimeout(1200);await E.p.screenshot({path:'/tmp/rt/r3-mes.png'});
 // el admin edita y borra turnos: uno que cargó él, uno asignado y uno del horario fijo
 const d5=plus(5),d6=plus(6),wd6=new Date(d6+'T12:00:00Z').getUTCDay();
 await E.p.evaluate(([d5,d6,wd])=>{__adtT.putShift({id:"e5",date:d5,kiosk:"Peatonal",start:"09:00",end:"15:00"});__adtT.S.fixed={on:true,kiosk:"Loteria",since:d6,days:{[wd]:{on:true,start:"10:00",end:"16:00"}},skip:[]};__adtResume()},[d5,d6,wd6]);
 await E.p.waitForTimeout(3000);
 et=await TD(eu);check('e5' in et.t&&('fx-'+d6) in et.t,'el empleado tiene un turno propio y uno de horario fijo en la nube');
 await A.p.waitForTimeout(500);
 check(await A.p.evaluate(()=>document.querySelectorAll('#v-admin [data-aed]').length)>=6,'en la ficha todos los turnos tienen lápiz');
 await A.p.click('[data-aed="e5"]');await A.p.waitForTimeout(500);
 check(/Lo cargó Nahuel/.test(await A.p.textContent('#sheet')),'editar un turno propio avisa que lo cargó él');
 await A.p.screenshot({path:'/tmp/rt/a14-editar-propio.png'});
 await A.p.click('#sheet [data-pr="14:00-22:00"]');await A.p.click('#aeGo');await A.p.waitForTimeout(3000);
 et=await TD(eu);check(!('e5' in et.t),'el turno propio sale de la nube');
 {const ne=Object.values(et.a).map(F).find(x=>x.date&&x.date.stringValue===d5);check(ne&&ne.start.stringValue==='14:00'&&ne.chg.stringValue.includes('Peatonal'),'y vuelve como asignado, con lo que tenía antes')}
 await E.p.waitForTimeout(1500);check(await E.p.evaluate(d=>{const s=__adtT.shifts.filter(x=>x.date===d);return s.length===1&&s[0].asg&&s[0].start==='14:00'&&!!s[0].chg},d5),'el empleado lo ve cambiado, asignado y con el "!"');
 // un asignado: cambia el kiosco y se actualiza la agenda
 const aid=Object.keys(et.a).find(k=>F(et.a[k]).date&&F(et.a[k]).date.stringValue===plus(1));
 await A.p.click(`[data-aed="${aid}"]`);await A.p.waitForTimeout(500);await A.p.selectOption('#asK','Hermitage');await A.p.click('#aeGo');await A.p.waitForTimeout(3000);
 et=await TD(eu);check(!(aid in et.a)&&Object.values(et.a).map(F).some(x=>x.date&&x.date.stringValue===plus(1)&&x.kiosk.stringValue==='Hermitage'),'el asignado cambia de kiosco');
 ag=await agE();check(ag.some(x=>x.uid===eu&&x.d===plus(1)&&x.k==='Hermitage')&&!ag.some(x=>x.uid===eu&&x.d===plus(1)&&x.k!=='Hermitage'),'y la agenda de ese día también');
 // borrar uno del horario fijo: no se vuelve a generar
 await A.p.click(`[data-aed="fx-${d6}"]`);await A.p.waitForTimeout(500);await A.p.click('#aeDel');await A.p.waitForTimeout(500);
 check(/se le borra igual/.test(await A.p.textContent('#sheet')),'al borrar uno propio avisa que se le borra igual');
 await A.p.click('#ny');await A.p.waitForTimeout(3000);
 et=await TD(eu);check(!(('fx-'+d6) in et.t)&&F(et.a['b-'+d6]).del&&F(et.a['b-'+d6]).del.booleanValue,'borrar uno del horario fijo deja la marca');
 await E.p.waitForTimeout(1500);await E.p.evaluate(()=>__adtResume());await E.p.waitForTimeout(2500);
 check(await E.p.evaluate(d=>!__adtT.shifts.some(x=>x.date===d),d6),'y su app no lo vuelve a generar');
 et=await TD(eu);check(!(('fx-'+d6) in et.t),'ni lo sube de nuevo a la nube');
 check(await A.p.evaluate(d=>!document.querySelector(`#v-admin [data-aed="fx-${d}"]`),d6),'en la ficha ya no aparece');
 // borrar un asignado
 const aid2=Object.keys(et.a).find(k=>F(et.a[k]).date&&F(et.a[k]).date.stringValue===plus(2));
 await A.p.click(`[data-aed="${aid2}"]`);await A.p.waitForTimeout(500);await A.p.click('#aeDel');await A.p.waitForTimeout(500);await A.p.click('#ny');await A.p.waitForTimeout(2500);
 et=await TD(eu);check(!(aid2 in et.a),'borrar un asignado');
 await E.p.waitForTimeout(1500);check(await E.p.evaluate(d=>!__adtT.shifts.some(x=>x.date===d),plus(2)),'y el empleado ya no lo tiene');
 // admin a admin
 await put('admins/nahuel@test.com',{desde:{stringValue:'test'}});
 await A.p.click('#afB');await A.p.evaluate(()=>{location.hash="#hoy"});await A.p.waitForTimeout(300);await A.p.evaluate(()=>{location.hash="#admin"});await A.p.waitForTimeout(500);
 // si le sacan la marca de admin, al entrar a Admin se va la pestaña
 await fetch(FS+'admins/nico@test.com',{method:'DELETE',headers:{Authorization:'Bearer owner'}});
 await A.p.evaluate(()=>{location.hash="#hoy"});await A.p.waitForTimeout(300);await A.p.evaluate(()=>{localStorage.setItem('adt.admAt','0');location.hash="#admin"});await A.p.waitForTimeout(2500);
 check(await A.p.evaluate(()=>document.querySelector('nav.tabs a[data-v="admin"]').hidden&&location.hash!=="#admin"),'sin la marca, al entrar a Admin se saca la pestaña');
 console.log(fails?fails+' FALLAS':'TODO OK');await b.close();process.exit(fails?1:0)})().catch(e=>{console.log('ERROR',e);process.exit(1)});
