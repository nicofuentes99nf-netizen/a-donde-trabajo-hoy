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
/* Lista de kioscos en la base (3.3): la app de un admin la crea con la de fábrica, se edita "a mano" como desde la consola
   y a un empleado le llegan los cambios. También acepta SHOTS y DARK. */
const V=x=>typeof x==='string'?{stringValue:x}:{mapValue:{fields:Object.fromEntries(Object.entries(x).map(([k,v])=>[k,V(v)]))}};
/* edita campos sueltos del documento, como la consola; null borra el campo */
const consola=async o=>{const f={};for(const k in o)if(o[k]!==null)f[k]=typeof o[k]==='number'?{integerValue:o[k]}:V(o[k]);
 const r=await fetch(FS+'kioscos/lista?'+Object.keys(o).map(m=>'updateMask.fieldPaths='+encodeURIComponent('`'+m+'`')).join('&'),{method:'PATCH',headers:H,body:JSON.stringify({fields:f})});if(!r.ok)console.log(await r.text())};
const LI=async()=>{const f=(await get('kioscos/lista')).fields;return f?Object.fromEntries(Object.entries(f).map(([k,v])=>[k,v.stringValue])):null};
(async()=>{const b=await chromium.launch(),SH=process.env.SHOTS;
 const E=await page(b,{sub:"g-carla",email:"carla@test.com",name:"Carla Ruiz"}),e=E.p;e.setDefaultTimeout(6000);await login(e,"Carla Ruiz","1820");
 const L=g=>g.evaluate(()=>Object.fromEntries([...document.querySelectorAll('#klist .row')].map(r=>[r.querySelector('b').firstChild.textContent,[r.querySelector('.m>span').textContent,r.querySelector('.zone').textContent,r.querySelector('a.go').href]])));
 const shot=async(g,n)=>{if(SH){await g.waitForTimeout(600);await g.screenshot({path:SH+'/'+n+'.png'})}};
 const viejo=g=>g.evaluate(()=>{localStorage.setItem('adt.kdbAt','0');localStorage.setItem('adt.khsAt','0')});
 const recarga=async()=>{await viejo(e);await e.reload();await e.waitForTimeout(3000);await e.evaluate(()=>location.hash='#kioscos');await e.waitForTimeout(900)};
 // 1. sin lista en la base: la de fábrica, y un empleado no la crea
 await e.evaluate(()=>location.hash='#kioscos');await e.waitForTimeout(600);const base=await L(e),N=Object.keys(base).length;
 check(N===101&&base.Loteria[0]==='Belgrano 2119','sin lista en la base usa la de fábrica: '+N);check(await LI()===null,'un empleado no crea la lista');
 // 2. entra un admin y la lista se crea sola, igual a la de fábrica
 const A=await page(b,{sub:"g-nico",email:"nico@test.com",name:"Nico"}),p=A.p;p.setDefaultTimeout(6000);await login(p,"Nico","2611");await put('admins/nico@test.com',{desde:{stringValue:'test'}});
 await p.evaluate(()=>{localStorage.setItem('adt.admAt','0');location.hash='#ajustes'});await p.waitForFunction(()=>!document.querySelector('nav.tabs a[data-v="admin"]').hidden);
 const admin=async()=>{await p.evaluate(()=>location.hash='#hoy');await p.reload();await p.waitForTimeout(2500);await p.evaluate(()=>location.hash='#admin');await p.waitForSelector('#kfc');await p.waitForTimeout(1500)};
 await admin();let l=await LI();check(l&&Object.keys(l).length===N&&l.Loteria==='Belgrano 2119 | Centro | -38.003366, -57.543378','creada por el admin: '+(l&&Object.keys(l).length)+' · '+(l&&l.Loteria));
 const geo=g=>g.evaluate(()=>JSON.stringify(__adtT.KIOS.map(k=>[k.n,k.a,k.z,k.lat,k.lng])));const g0=await geo(e);await recarga();check(await geo(e)===g0&&JSON.stringify(await L(e))===JSON.stringify(base),'leída de la base queda igual que la de fábrica');
 check(await e.evaluate(()=>__adtT.KIOS.every(k=>k.lat<-37&&k.lng<-57)),'todos con ubicación');
 // 3. se edita desde la consola: uno nuevo, otra dirección, uno menos, uno sin zona ni ubicación y dos mal cargados
 await consola({' Puerto  Nuevo ':'12 de Octubre 3500|guemes|-38.0412, -57.5401',Loteria:'Belgrano 2200 | Centro | -38.0034, -57.5434',Sacoa:null,'Ñandú 2.0':'Mitre 1234','Roto':'','Numero':5,'Lejos':'Luro 1 | -34.6, -58.4 | zona rara'});
 await admin();check(await p.evaluate(()=>!!__adtT.kio('puerto nuevo')&&!__adtT.kio('Sacoa')),'al admin le llega al entrar a Admin');
 await p.click('#kfc');await p.fill('#kQ','puerto');await p.waitForTimeout(200);check(/Puerto Nuevo[\s\S]*12 de Octubre 3500/.test(await p.innerText('#kL')),'el nuevo aparece en Kioscos fijos');
 await e.reload();await e.waitForTimeout(3000);check(await e.evaluate(()=>!__adtT.kio('Puerto Nuevo')&&!!__adtT.kio('Sacoa')),'el empleado usa la guardada y no vuelve a leer enseguida');
 await recarga();let k=await L(e);
 check(k['Puerto Nuevo']&&k['Puerto Nuevo'][0]==='12 de Octubre 3500'&&/Güemes/.test(k['Puerto Nuevo'][1]),'kiosco nuevo: '+k['Puerto Nuevo']);
 check(k.Loteria[0]==='Belgrano 2200'&&/Belgrano%202200/.test(k.Loteria[2]),'dirección cambiada, también en Maps');check(!k.Sacoa,'el borrado no está');
 check(k['Ñandú 2.0']&&k['Ñandú 2.0'][1]==='Otras zonas','sin zona va a Otras zonas');check(!k.Roto&&!k.Numero&&Object.keys(k).length===N+2,'los mal cargados se saltean: '+Object.keys(k).length);
 check(await e.evaluate(()=>{const a=__adtT.kio('lejos'),b=__adtT.kio('ñandu 2.0'),c=__adtT.kio('puerto nuevo');return a.lat==null&&a.z===3&&b.lat==null&&c.lat===-38.0412&&c.lng===-57.5401}),'ubicaciones: la buena entra, la lejana no');await e.fill('#q','puerto');await shot(e,'1-nuevo');await e.fill('#q','');
 // 4. el nuevo sirve en toda la app: turnos, sugerencias y rutas
 check(await e.evaluate(()=>!!document.querySelector('#kdl option[value="Puerto Nuevo"]')&&!document.querySelector('#kdl option[value="Sacoa"]')),'sugerencias al cargar un turno');
 await e.evaluate(d=>{__adtT.putShift({id:'x1',date:d,kiosk:'puerto nuevo',start:'00:00',end:'23:59',extra:false});location.hash='#hoy'},today);await e.waitForTimeout(500);check(/Puerto Nuevo[\s\S]*12 de Octubre 3500/i.test(await e.innerText("#v-hoy")),'en Hoy sale con su dirección');await shot(e,'2-hoy');
 await e.evaluate(()=>location.hash='#kioscos');await e.waitForTimeout(400);await e.click('#bRuta');await e.waitForTimeout(500);if(!(await e.$('#tA input')))await e.evaluate(()=>{const x=[...document.querySelectorAll('#sheet button')].find(x=>/viaje/i.test(x.innerText));x&&x.click()});await e.waitForSelector('#tA input');
 await e.fill('#tA input','andu');await e.click('#tA [data-kp]');await e.waitForTimeout(200);check(/no tiene la ubicación/.test(await e.innerText('#toast'))&&!(await e.getAttribute('#tA','data-v')),'sin ubicación no entra en una ruta');
 await e.fill('#tA input','puerto');await e.click('#tA [data-kp]');check(await e.getAttribute('#tA','data-v')==='Puerto Nuevo','con ubicación sí');
 // 5. sin internet queda la última lista; si en la base no queda ninguno válido, vuelve la de fábrica
 await e.route(/127\.0\.0\.1:8085/,r=>r.abort());await viejo(e);await e.reload();await e.waitForTimeout(2500);check(await e.evaluate(()=>!!__adtT.kio('Puerto Nuevo')&&__adtT.kio('Loteria').a==='Belgrano 2200'),'sin conexión queda la última lista');await e.unroute(/127\.0\.0\.1:8085/);
 await fetch(FS+'kioscos/lista',{method:'PATCH',headers:H,body:JSON.stringify({fields:{}})});await recarga();check(await e.evaluate(()=>__adtT.KIOS.length===101&&!!__adtT.kio('Sacoa')),'lista vacía: vuelve la de fábrica');
 console.log(fails?fails+' FALLAS':'TODO OK');await b.close();process.exit(fails?1:0)})().catch(e=>{console.log('ERROR',String(e.stack||e).slice(0,700));process.exit(1)});
