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
/* Kioscos fijos (3.3): un admin arma dos kioscos, un empleado ve su horario; el resto de la gente se carga directo en la base */
const V=x=>typeof x==='string'?{stringValue:x}:{mapValue:{fields:Object.fromEntries(Object.entries(x).map(([k,v])=>[k,V(v)]))}};
const patch=async(p,mask,o)=>{const r=await fetch(FS+p+'?'+mask.map(m=>'updateMask.fieldPaths='+encodeURIComponent('`'+m+'`')).join('&'),{method:'PATCH',headers:H,body:JSON.stringify({fields:V(o).mapValue.fields})});if(!r.ok)console.log(await r.text())};
const KD=async()=>{const f=(await get('fijos/kioscos')).fields||{},o={};for(const k in f){const v=JSON.parse(f[k].stringValue);o[v.k]=v}return o};
const DIA=["Dom","Lun","Mar","Mié","Jue","Vie","Sáb"],wd=d=>new Date(d+'T00:00:00Z').getUTCDay();
(async()=>{const b=await chromium.launch(),SH=process.env.SHOTS;
 const E=await page(b,{sub:"g-carla",email:"carla@test.com",name:"Carla Ruiz"}),cu=await login(E.p,"Carla Ruiz","1820");
 await E.p.evaluate(([d])=>__adtT.putShift({id:"own1",date:d,kiosk:"Sacoa",start:"09:00",end:"15:00"}),[plus(5)]);
 const A=await page(b,{sub:"g-nico",email:"nico@test.com",name:"Nico"}),p=A.p;p.setDefaultTimeout(5000);E.p.setDefaultTimeout(5000);await login(p,"Nico","2611");
 const G={nah:["Nahuel Gómez","1751"],val:["Valentina Sosa","1902"],pau:["Paula Díaz","1733"]};for(let i=1;i<=9;i++)G["m"+i]=["Mateo N"+i,"30"+i];
 for(const u in G){const[n,l]=G[u],e=u+'@test.com';await put('usuarios/'+u,V({nombre:n,legajo:l,email:e}).mapValue.fields);await patch('directorio/usuarios',[u],{[u]:{n,l,e}})}
 await put('admins/nico@test.com',{desde:{stringValue:'test'}});
 await p.evaluate(()=>{localStorage.setItem('adt.admAt','0');location.hash='#ajustes'});await p.waitForFunction(()=>!document.querySelector('nav.tabs a[data-v="admin"]').hidden);
 const T=ms=>p.waitForTimeout(ms||350),tx=q=>p.evaluate(q=>[...document.querySelectorAll(q)].map(x=>x.innerText).join('|'),q),shot=async n=>{if(SH){await T(500);await p.screenshot({path:SH+'/'+n+'.png'})}};
 const time=async(id,v)=>{await p.fill(id,v);await p.dispatchEvent(id,'change');await T(60)};
 const days=async(D)=>{for(let w=0;w<7;w++){const on=await p.evaluate(w=>document.querySelector(`#tD [data-kw="${w}"]`).classList.contains('on'),w);if(on!==D.includes(w))await p.click(`#tD [data-kw="${w}"]`)}};
 const toastT=()=>p.evaluate(()=>document.getElementById('toast').innerText);
 const saved=async()=>{await p.waitForFunction(()=>!document.querySelector('#modal')||!document.querySelector('.modal.on'),null,{timeout:10000}).catch(async()=>console.log('NO GUARDÓ:',await toastT()));await T(500)};
 const add=async(k,emp)=>{await p.fill('#kQ',k.slice(0,5));await T(100);await p.locator('[data-kk]').filter({hasText:new RegExp('^\\s*'+k)}).first().click();await T();await sum(emp)};
 const sum=async emp=>{await p.click('#kS');await T();for(const q of emp){await p.fill('#pQ',q);await T(100);await p.click('#pL .urow')}await p.click('#pG');await T()};
 const turno=async(u,s,e,D)=>{await p.click('#kT');await T();if(!(await p.evaluate(u=>document.querySelector(`[data-ku="${u}"]`).classList.contains('on'),u)))await p.click(`[data-ku="${u}"]`);await time('#tS',s);await time('#tE',e);await days(D);await p.click('#tG');await T(700)};
 const guardar=async d=>{await p.click('#kG');await T();await p.fill('#gD',d);await p.click('#gG');await saved()};
 const ALL=[0,1,2,3,4,5,6];
 await p.evaluate(()=>location.hash='#admin');await p.waitForSelector('#admL .urow');await shot('01-admin');
 check(/Kioscos fijos/.test(await tx('#kfc')),'tarjeta Kioscos fijos en Admin');
 await p.click('#kfc');await T();check(await p.evaluate(()=>document.querySelectorAll('#kL [data-kk]').length)>=100,'al entrar ya están todos los kioscos');await shot('01b-lista');await p.click('[data-kk]:has(b:text-is("Sacoa"))');await T();await p.click('#kB');await T();check(await p.isVisible('#kQ'),'mirar un kiosco vacío y volver no pide guardar');
 // 1. kiosco nuevo, empleados por legajo, turnos y guardar
 await add('Loteria',['1820','1751']);check((await tx('.kfe')).includes('Carla'),'empleados buscados por legajo');
 await turno(cu,'08:00','15:00',ALL);check(/Sacoa/.test(await tx('.kfcmp')),'avisa del turno suelto que se había cargado ella');await p.click('[data-kr="u"]');await p.click('#kcG');await T();check((await p.$$('.kfgp')).length===0&&/Horario: 8 a 15 hs/.test(await tx('.kfh')),'el horario sale del turno: '+(await tx('.kfh small')));await turno('nah','16:00','22:00',ALL);check((await p.$$('.kfgp')).length===7&&/Horario: 8 a 22 hs/.test(await tx('.kfh')),'hasta el último que sale, con 7 huecos de 15 a 16');await shot('02-hueco');
 await p.click('.kfgp');await T();check(await p.inputValue('#tS')==='15:00'&&await p.inputValue('#tE')==='16:00'&&(await p.$$('#tD .on')).length===7,'el hueco ya viene con horario y días');
 await p.click('#tX');await T();await p.locator('.kfbk').filter({hasText:'16 a 22'}).first().click();await T();await time('#tS','15:00');await p.click('#tG');await T(700);check((await p.$$('.kfgp')).length===0&&/No hay horas sin cubrir/.test(await tx('.kfi')),'sin huecos');await shot('03-semana');
 await p.click('#kG');await T();await shot('04-guardar');await p.click('#gX');await T();
 await guardar(today);check(/horario fijo para 2 empleados/.test(await toastT()),'guardado: '+await toastT());
 let k=await KD(),c=await TD(cu);const bc=k.Loteria.b.find(x=>x.u===cu),bn=k.Loteria.b.find(x=>x.u==='nah');
 check(!!bc&&!!bn&&bc.f===today&&!!c.a['kf-'+bc.i],'quedó en el kiosco y en los turnos de cada uno');
 let ag=await agE();check(ag.some(x=>x.uid==='nah'&&x.d===today&&x.h[0]==='15:00-22:00a'),'el admin lo anotó en la agenda');
 // 2. el empleado
 await E.p.waitForTimeout(1200);const et=q=>E.p.evaluate(q=>[...document.querySelectorAll(q)].map(x=>x.innerText).join('|'),q);
 check(/Tenés horario fijo en Loteria/.test(await et('#bans')),'aviso en Hoy: '+(await et('#bans')).replace(/\n/g,' '));check(!/turnos nuevos/.test(await et('#bans')),'sin cartel de 57 turnos nuevos');
 const es=await E.p.evaluate(()=>__adtT.shifts.map(s=>({id:s.id,date:s.date,k:s.kiosk,s:s.start,asg:s.asg})));check(es.length===57&&es.every(s=>s.k==='Loteria'&&s.asg),'turnos de 8 semanas y el que tenía cargado quedó reemplazado ('+es.length+')');
 if(SH)await E.p.screenshot({path:SH+'/20-hoy.png'});
 await E.p.click('[data-kfv]');await E.p.waitForTimeout(500);check(/Horario fijo en Loteria/.test(await et('#fixc')),'tarjeta en Horarios');check(!/Tenés horario fijo/.test(await et('#bans')),'el aviso se va');if(SH)await E.p.screenshot({path:SH+'/21-horarios.png'});
 await E.p.evaluate(()=>{const s=__adtT.shifts.find(x=>x.asg);__adtT.putShift({...s,done:true})});await E.p.waitForTimeout(800);await E.p.reload();await E.p.waitForTimeout(3000);
 check(await E.p.evaluate(()=>__adtT.shifts.filter(s=>s.done).length)===1&&!/Tenés horario fijo/.test(await et('#bans')),'marca realizado y al volver a abrir sigue igual');
 // 3. un día puntual: franco de Carla mañana, la cubre Valentina, que no es de este kiosco
 const d1=plus(1),open1=async(d,bid)=>{await p.click('[data-km="d"]');await T();while(!(await p.$(`[data-kdt="${d}"]`))){await p.click('#kN');await T(100)}await p.click(`[data-kb="${bid}"][data-kdt="${d}"]`);await T()};
 await open1(d1,bc.i);await p.fill('#dQ','1902');await T(100);await p.click('#dL .urow');await T(700);check(/solo ese día/.test(await tx('#dO'))&&/libre/.test(await tx('#dL')),'Valentina está libre y cubre solo ese día');await shot('05-cubre');
 await p.click('#dG');await saved();await shot('06-dia');k=await KD();let v=await TD('val');check(k.Loteria.ex[d1][0].w==='val'&&!!v.a['kc-'+bc.i+'-'+d1]&&!k.Loteria.emp.includes('val'),'cambio guardado y Valentina no queda como fija');
 await E.p.waitForTimeout(1000);await E.p.evaluate(()=>location.hash='#hoy');await E.p.waitForTimeout(500);check(/Tenés franco el/.test(await et('#bans'))&&/Te cubre Valentina/.test(await et('#bans')),'Carla ve el franco');check(!(await E.p.evaluate(d=>__adtT.shifts.some(s=>s.date===d),d1)),'y ese día no tiene turno');
 await E.p.evaluate(()=>location.hash='#horarios');await E.p.waitForTimeout(500);check(/Franco\s*Asignado[\s\S]*Te cubre Valentina/.test(await et('.abr')),'franco asignado en Horarios');if(SH)await E.p.screenshot({path:SH+'/22-franco.png'});
 // cambia de idea: sin cubrir, y después vuelve a lo de siempre
 await p.click(`.kfbk.cx[data-kdt="${d1}"]`);await T();await p.click('#dL .urow.sel');await T();await p.click('#dG');await saved();v=await TD('val');c=await TD(cu);check(!v.a['kc-'+bc.i+'-'+d1]&&!((c.a['x-k-'+bc.i+'-'+d1].mapValue.fields.c||{}).stringValue)&&(await p.$$(`.kfgp[data-kdt="${d1}"]`)).length===1,'sin cubrir: a Valentina se le borra y queda el hueco');
 await p.click(`.kfgp[data-kdt="${d1}"]`);await T();await p.click('#dZ');await saved();k=await KD();c=await TD(cu);check(!k.Loteria.ex[d1]&&!c.a['x-k-'+bc.i+'-'+d1],'vuelve al horario de siempre');
 // cambio de horario de un día
 await open1(plus(2),bc.i);await p.click('[data-kx="t"]');await T();await time('#dS','10:00');await p.click('#dG');await saved();await E.p.waitForTimeout(1000);check(await E.p.evaluate(d=>{const L=__adtT.shifts.filter(s=>s.date===d);return L.length===1&&L[0].start==='10:00'},plus(2)),'cambio de horario de un solo día');
 // 4. otro kiosco: Carla se superpone
 await p.click('#kB');await T();check(/Loteria/.test(await tx('#kL')),'vuelve a la lista');await add('Peatonal',['1820','1733']);
 await turno(cu,'12:00','20:00',[1,2,6]);check(/ya tiene horario/.test(await tx('#sheet')),'avisa que se superpone');await shot('07-aviso');await p.click('[data-kr="k"]');await p.click('#kcG');await T();check((await p.$$('.kfbk')).length===0,'mantener: no se agrega');
 await turno(cu,'16:00','20:00',[1]);check((await p.$$('.kfbk')).length===1,'sin superponerse no avisa');await p.click('.kfbk');await T();await p.click('#tZ');await T();
 await turno(cu,'12:00','20:00',[1,2,6]);await p.click('[data-kr="u"]');await shot('08-actualizar');await p.click('#kcG');await T();check((await p.$$('.kfbk')).length===3,'actualizar: se agrega');
 await guardar(plus(3));k=await KD();c=await TD(cu);const old=k.Loteria.b.find(x=>x.i===bc.i),nw=k.Loteria.b.find(x=>x.u===cu&&!x.t);check(old.t===plus(2)&&nw&&nw.d==='3450'&&nw.f===plus(3),'en Loteria queda miércoles, jueves, viernes y domingo ('+(nw&&nw.d)+')');
 await E.p.waitForTimeout(1200);const L=await E.p.evaluate(()=>__adtT.shifts.map(s=>({d:s.date,k:s.kiosk,s:s.start})));let mal=0;for(let i=0;i<=40;i++){const d=plus(i),x=L.filter(s=>s.d===d),pe=i>=3&&[1,2,6].includes(wd(d));if(x.length!==1||x[0].k!==(pe?'Peatonal':'Loteria'))mal++}check(!mal,'Carla: cada día en el kiosco que va, uno solo ('+mal+' mal)');
 check(/Cambió tu horario fijo/.test(await et('#bans')),'aviso de cambio: '+(await et('#bans')).replace(/\n/g,' '));
 await p.click('#kB');await T();await p.fill('#kQ','');await T(100);check(/Loteria[\s\S]*Lun, mar y sáb, 15 a 22 hs · Mié, jue, vie y dom, 8 a 22 hs/i.test(await tx('#kL')),'Loteria muestra el horario de cada día');await shot('09-lista');await p.fill('#kQ','peat');await T(100);check((await p.$$('.kfk')).length===1,'buscador de kioscos');await p.fill('#kQ','');await T(100);
 // 5. borrar un turno del horario fijo desde la ficha queda anotado en el kiosco
 await p.click('#kB');await T();await p.click('[data-u="nah"]');await T(1200);const dn=await p.evaluate(()=>document.querySelectorAll('[data-aed]')[3].dataset.aed);await p.click(`[data-aed="${dn}"]`);await T();await p.click('#aeDel');await T();await p.click('#ny');await saved();
 k=await KD();const fd=dn.slice(-10);check(k.Loteria.ex[fd]&&k.Loteria.ex[fd].some(x=>x.b===bn.i&&x.w===null),'borrado desde la ficha: aparece el hueco en el kiosco');check((await p.$$(`[data-aed="${dn}"]`)).length===0,'y sale de su lista');
 const de=await p.evaluate(()=>document.querySelectorAll('[data-aed]')[4].dataset.aed);await p.click(`[data-aed="${de}"]`);await T();await time('#asE','21:00');await p.click('#aeGo');await saved();k=await KD();const ed=k.Loteria.ex[de.slice(-10)];check(ed&&ed.some(x=>x.w==='nah'&&x.e==='21:00')&&!!(await TD('nah')).a['kc-'+de.slice(2)],'editado desde la ficha: queda como cambio de ese día');
 await p.click('#afB');await T();
 // 6. dos admins a la vez: no se pisa
 await p.click('#kfc');await T();await p.click('[data-kk]:has-text("Loteria")');await T();{const z=k.Loteria;z.emp=z.emp.concat('pau');await patch('fijos/kioscos',['loteria'],{loteria:JSON.stringify(z)})}
 await turno('nah','08:00','15:00',[1]);await p.click('#kG');await T();await p.click('#gG');await T(1500);check(/Otro admin cambió/.test(await toastT()),'avisa que otro admin lo cambió');check((await tx('.kfe')).includes('Paula'),'y muestra cómo quedó');
 // 7. muchos empleados a la vez (límite de las reglas)
 await p.click('#kB');await T();await add('Sacoa',['301','302','303','304','305','306','307','308','309']);for(let i=1;i<=9;i++)await turno('m'+i,'08:00','22:00',ALL);await guardar(today);check(/9 empleados/.test(await toastT()),'9 empleados de una: '+await toastT());check(Object.keys((await TD('m9')).a).length===1,'el noveno también quedó');await shot('10-muchos');
 // atrás con cambios sin guardar
 await turno('m1','22:00','23:00',[1]).catch(()=>{});await p.evaluate(()=>__back());await T();check(/Salir sin guardar/.test(await tx('#sheet')),'atrás avisa si hay cambios sin guardar');await p.click('#ny');await T();
 // 8. quitar el kiosco
 await p.click('[data-kk]:has-text("Sacoa")');await T();await p.click('#kZ');await T();await p.click('#ny');await saved();k=await KD();check(!k.Sacoa&&(await TD('m1')).a[Object.keys((await TD('m1')).a)[0]].mapValue.fields.to.stringValue===today,'kiosco vaciado: el horario termina hoy');
 // 9. sin permiso no se cae nada
 console.log(fails?fails+' FALLAS':'TODO OK');await b.close();process.exit(fails?1:0)})().catch(e=>{console.log('ERROR',String(e.stack||e).replace(/Call log[\s\S]*?\n\n/,'').slice(0,500));process.exit(1)});
