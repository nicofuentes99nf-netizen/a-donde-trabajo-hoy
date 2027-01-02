// Avisos con la app cerrada, de punta a punta: la app (con un Android de mentira) guarda un cambio, le pide el aviso al
// servidor (functions/avisos.js, que corre acá mismo contra el emulador) y se mira qué le habría mandado a cada celu.
// Google y Firebase Messaging los contesta esta prueba. EM_SUP y CX_ON se prueban prendidos, en una copia de la página.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),os=require('os'),crypto=require('crypto');
const REPO=path.join(__dirname,'..'),AS=REPO+'/android/assets/',DIR=fs.mkdtempSync(path.join(os.tmpdir(),'av-')),SRC=fs.readFileSync(AS+'index.html','utf8');
for(const f of fs.readdirSync(AS))if(f!=='index.html')fs.symlinkSync(AS+f,path.join(DIR,f));
fs.writeFileSync(path.join(DIR,'index.html'),SRC.replace('const EM_SUP=false;','const EM_SUP=true;').replace('const CX_ON=false;','const CX_ON=true;'));
const URL_='file://'+DIR+'/index.html',BUNDLE=fs.readFileSync('/tmp/rt/fbtest.js','utf8');
const FS='http://127.0.0.1:8085/v1/projects/turnito-e881b/databases/(default)/documents/',H={Authorization:'Bearer owner','Content-Type':'application/json'};
const real=globalThis.fetch,get=async p=>(await real(FS+p,{headers:H})).json(),put=async(p,fields)=>(await real(FS+p,{method:'PATCH',headers:H,body:JSON.stringify({fields})})).json();
let fails=0;const check=(c,m,x)=>{console.log((c?'ok  ':'FAIL')+' '+m+(c||x===undefined?'':' '+JSON.stringify(x)));if(!c)fails++};
/* --- servidor --- */
const par=()=>crypto.generateKeyPairSync('rsa',{modulusLength:2048}),SA=par(),GO=par(),b64=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
const env={FIREBASE_CLAVE:JSON.stringify({project_id:'turnito-e881b',private_key_id:'k',client_email:'sa@x',private_key:SA.privateKey.export({type:'pkcs8',format:'pem'})})};
let MAND=[],caido=false,pedidos=0;
globalThis.fetch=async(u,o={})=>{u=String(u);const R=b=>new Response(JSON.stringify(b));
 if(u.includes('/jwk/'))return R({keys:[{...GO.publicKey.export({format:'jwk'}),kid:'g',alg:'RS256'}]});if(u.startsWith('https://oauth2.'))return R({access_token:'tk'});
 if(u.startsWith('https://firestore.googleapis.com/'))return real('http://127.0.0.1:8085'+u.slice(32),{...o,headers:{...o.headers,Authorization:'Bearer owner'}});
 if(u.startsWith('https://fcm.')){MAND.push(JSON.parse(o.body).message);return R({name:'x'})}return real(u,o)};
/* las sesiones del emulador no vienen firmadas: se firman acá para que el servidor las pueda revisar igual que las de verdad */
const firmar=t=>{const c=JSON.parse(Buffer.from(t.split('.')[1],'base64url')),a=b64({alg:'RS256',kid:'g'})+'.'+b64(c);return a+'.'+crypto.sign('RSA-SHA256',Buffer.from(a),GO.privateKey).toString('base64url')};
/* --- app --- */
const init=(user,fid)=>BUNDLE+`;window.__TU=${JSON.stringify(user)};const R=TurnitoFB;window.TurnitoFB={...R,
 initializeAuth:(a,o)=>{const x=R.initializeAuth(a,o);R.connectAuthEmulator(x,"http://127.0.0.1:9099",{disableWarnings:true});return x},
 initializeFirestore:(a,o)=>{const d=R.initializeFirestore(a,{localCache:R.memoryLocalCache()});R.connectFirestoreEmulator(d,"127.0.0.1",8085);return d},
 signInWithPopup:(auth)=>R.signInWithCredential(auth,R.GoogleAuthProvider.credential(JSON.stringify({sub:__TU.sub,email:__TU.email,email_verified:true,name:__TU.name})))};
 ${fid?`window.__on="";window.Android={schedule(){},updateWidget(){},takeDone(){return"[]"},notifState(){return"granted"},requestNotifications(){},vibrate(){},versionCode(){return 999},checkUpdate(){},dial(){},smsState(){return"ask"},locState(){return"denied"},
  pushOn(u){window.__on=u;setTimeout(()=>window.__adtPush("${fid}"),50)},pushOff(){window.__on=""}};`:''}`;
const art=new Date(Date.now()-3*36e5),pad=n=>String(n).padStart(2,'0'),ymd=d=>d.toISOString().slice(0,10),plus=n=>ymd(new Date(art.getTime()+n*864e5)),hh=h=>pad(((art.getUTCHours()+h)%24+24)%24)+':00';
async function page(b,user,fid){const ctx=await b.newContext({viewport:{width:400,height:860}});await ctx.addInitScript(init(user,fid));
 await ctx.addInitScript(`(()=>{if(localStorage.getItem("seeded"))return;for(const k of["seeded","adt.disc","adt.turnito","adt.tour","adt.emt","adt.welcomed"])localStorage.setItem(k,"1");localStorage.setItem("adt.seenv",${JSON.stringify(/APPV="([^"]*)"/.exec(SRC)[1])})})();`);
 await ctx.route('https://turnito-ck2.pages.dev/avisos',async r=>{const q=r.request();if(caido)return r.abort();if(q.method()==='POST')pedidos++;const {onRequest}=await import(REPO+'/functions/avisos.js'),h=q.headers().authorization;
  const x=await onRequest({request:new Request(q.url(),{method:q.method(),headers:h?{Authorization:'Bearer '+firmar(h.slice(7))}:{},body:q.postData()||undefined}),env});await r.fulfill({status:x.status,headers:Object.fromEntries(x.headers),body:await x.text()})});
 const p=await ctx.newPage();p.setDefaultTimeout(9000);p.on('pageerror',e=>{console.log('PAGEERROR',user.name,e.message);fails++});return p}
async function login(p,n,l){await p.goto(URL_);await p.click('#gIn');await p.fill('#gN',n);await p.fill('#gL',l);await p.click('#gGo');await p.click('#gYes');
 await p.waitForFunction(()=>!document.getElementById('gate'),null,{timeout:15000});await p.waitForTimeout(700);await p.evaluate(()=>{if(modal.classList.contains('on'))close()});await p.waitForTimeout(400);return JSON.parse(await p.evaluate(()=>localStorage.getItem('adt.me'))).uid}
const llega=async(n,f)=>{for(let i=0;i<40&&MAND.length<n;i++)await new Promise(r=>setTimeout(r,150));await new Promise(r=>setTimeout(r,200));const M=MAND;MAND=[];return M.map(m=>({...m.data,fid:m.fid}))};
const celus=async u=>Object.keys((((await get('celus/'+u)).fields||{}).t||{mapValue:{}}).mapValue.fields||{});
(async()=>{const b=await chromium.launch();
 const E=await page(b,{sub:'g-c',email:'Carla@test.com',name:'Carla'},'fidCarla'),N=await page(b,{sub:'g-n',email:'nahuel@test.com',name:'Nahuel'},'fidNahuel'),A=await page(b,{sub:'g-a',email:'nico@test.com',name:'Nico'},'fidNico');
 await put('admins/nico@test.com',{x:{stringValue:'1'}});
 const ag=d=>put('agenda/'+d+'_loteria',{d:{stringValue:d},k:{stringValue:'Loteria'}}),esta=async d=>!!(await get('agenda/'+d+'_loteria')).fields;await Promise.all([-30,-2,-1,0,2].map(n=>ag(plus(n))));
 const[cu,nu,au]=await Promise.all([login(E,'Carla Ruiz','1820'),login(N,'Nahuel Gómez','1751'),login(A,'Nico','2611')]);
 check((await celus(cu)).join()==='fidCarla'&&(await get('celus/'+cu)).fields.e.stringValue==='carla@test.com','al entrar, el celu queda anotado en la cuenta');check(await E.evaluate(()=>window.__on)===cu,'y el celu sabe de quién son los avisos');
 for(let i=0;i<40&&await esta(plus(-2));i++)await E.waitForTimeout(150);
 check(!await esta(plus(-30))&&!await esta(plus(-2))&&await esta(plus(-1))&&await esta(plus(0))&&await esta(plus(2)),'al abrir la app se borran los días viejos de la agenda y quedan ayer, hoy y los que vienen');
 const ficha=async u=>{await A.evaluate(()=>{localStorage.setItem('adt.admAt','0');location.hash='#ajustes'});await A.waitForFunction(()=>!document.querySelector('nav.tabs a[data-v="admin"]').hidden);await A.evaluate(()=>location.hash='#admin');await A.click(`[data-u="${u}"]`);await A.waitForSelector('#afA')};
 await ficha(cu);await A.waitForTimeout(700);
 // horarios desde la ficha
 const listo=()=>A.waitForFunction(()=>!document.getElementById('modal').classList.contains('on'));
 await A.click('#afA');await A.fill('#asD',plus(2));await A.click('#asGo');await listo();let M=await llega(1);check(M.length===1&&M[0].to===cu&&M[0].fid==='fidCarla'&&M[0].title==='Te asignaron un turno'&&/de 9 a 15\.$/.test(M[0].text),'asignar un turno: le llega a Carla',M);
 await A.click('#afA');await A.click('[data-asm="many"]');for(const d of[plus(3),plus(4),plus(5)]){if(!(await A.$(`[data-md="${d}"]`)))await A.click('[data-mm="1"]');await A.click(`[data-md="${d}"]`)}await A.click('#asGo');await listo();M=await llega(1);check(M.length===1&&M[0].title==='Te asignaron 3 turnos','varios días: un solo aviso',M);
 await A.waitForTimeout(500);await A.click('[data-aed] >> nth=0');await A.fill('#asS','10:00');await A.click('#aeGo');await listo();M=await llega(1);check(M.length===1&&M[0].title==='Te cambiaron un turno'&&/^Ahora: .* de 10 a 15\.$/.test(M[0].text),'editar un turno',M);
 await A.waitForTimeout(500);await A.click('[data-aed] >> nth=0');await A.click('#aeDel');await A.click('#ny');await listo();M=await llega(1);check(M.length===1&&M[0].title==='Te borraron un turno'&&/de 10 a 15\.$/.test(M[0].text),'borrar un turno',M);
 // sin servidor: se guarda igual y el aviso sale cuando vuelve
 caido=true;await A.waitForTimeout(400);await A.click('#afA');await A.fill('#asD',plus(6));await A.click('#asGo');await listo();await A.waitForTimeout(600);check(MAND.length===0&&JSON.parse(await A.evaluate(()=>localStorage.getItem('adt.pushQ'))).length===1,'servidor caído: el turno se guarda y el aviso queda en espera');
 caido=false;await A.evaluate(()=>__adtResume());M=await llega(1);check(M.length===1&&!(await A.evaluate(()=>localStorage.getItem('adt.pushQ'))),'cuando vuelve, sale solo',M);
 // rutas de flete
 const pick=async(x,q,n)=>{await A.click('#'+x+' input');await A.keyboard.type(q);await A.click(`#${x} [data-kp="${n}"]`)};
 await A.click('#afR');await A.click('#ruAdd');await pick('tA','Ital','Italia');await pick('tB','Mitr','Mitre');await A.click('#tf button.btn.r');await A.fill('#ruD',plus(1));await A.click('#ruGo');await listo();M=await llega(1);check(M.length===1&&M[0].title==='Tenés una ruta de flete'&&/desde las 10/.test(M[0].text),'asignar una ruta',M);
 await A.waitForSelector('[data-rue]');await A.click('[data-rue]');await A.fill('#ruH','11:30');await A.click('#ruGo');await listo();M=await llega(1);check(M.length===1&&M[0].title==='Cambiaron tu ruta de flete'&&/11:30/.test(M[0].text),'editar la ruta',M);
 await A.waitForTimeout(400);await A.click('[data-ruc]');await A.click('#ny');await listo();M=await llega(1);check(M.length===1&&M[0].title==='Cancelaron tu ruta de flete','cancelar la ruta',M);
 // kiosco fijo: horarios de todas las semanas, guardados con la función de la app
 M=await A.evaluate(([cu,d])=>{const s=(x,k,a,z)=>({id:x,date:d,kiosk:k,start:a,end:z,asg:true,extra:false,done:false});return[avDif([],[s("a","Loteria","09:00","15:00"),{...s("b","Loteria","09:00","15:00"),date:"2099-01-01"}],true),avDif([s("a","Loteria","09:00","15:00")],[s("a","Loteria","09:00","15:00")],true),avDif([{...s("a","Loteria","09:00","15:00"),date:"2020-01-01"}],[],true),avDif([s("a","Loteria","09:00","15:00")],[s("b","Sacoa","09:00","15:00")],true)]},[cu,plus(2)]);
 check(M[0].k==='fijo'&&M[1]===null&&M[2]===null&&M[3].k==='mod'&&M[3].x.k==='Sacoa','horario fijo: avisa si cambió algo de hoy en adelante',M);
 // cambio de turno: pedido, aceptado y aprobado
 await E.waitForTimeout(1800);await E.evaluate(()=>{const x=document.querySelector('[data-asgok]');x&&x.click()});await N.waitForTimeout(300);MAND=[];
 const cid='cxprueba1',base={us:[cu,nu],de:cu,dn:'Carla Ruiz',dl:'1820',pa:nu,pn:'Nahuel Gómez',pl:'1751',d:plus(3),st:'p',at:Date.now()};
 await E.evaluate(async([id,c])=>{const s=__adtT.shifts.find(x=>x.date===c.d);await FBX.F.setDoc(FBX.F.doc(FBX.db,'cambios',id),{...c,ds:{k:s.kiosk,s:s.start,e:s.end},ps:null});avisar({t:"cx",id})},[cid,base]);M=await llega(1);check(M.length===1&&M[0].to===nu&&M[0].title==='Carla (1820) te pide cambiar un turno'&&/dejás tu Franco y te toca/.test(M[0].text),'pedido de cambio: le llega a Nahuel',M);
 await N.waitForSelector('#cxY');await N.waitForTimeout(500);await N.click('#cxY');M=await llega(1);check(M.length===1&&M[0].to===au&&M[0].title==='Cambio de turno para aprobar'&&M[0].go==='admin','Nahuel acepta: le llega al admin',M);
 await A.evaluate(()=>{closeFicha();location.hash='#admin'});await A.click('[data-cxa]');M=await llega(2);check(M.length===2&&M.every(x=>x.title==='¡Cambio aprobado!')&&/tenés Franco/.test(M.find(x=>x.to===cu).text)&&/te toca/.test(M.find(x=>x.to===nu).text),'aprobado: un aviso a cada uno, sin repetir con el de horarios',M);
 // emergencia
 await N.evaluate(s=>__adtT.putShift(s),{id:'e1',date:plus(0),kiosk:'Lafayette',start:hh(-1),end:hh(3)});await N.waitForTimeout(800);if(await N.isVisible('#cxY'))await N.click('#cxY');await N.evaluate(()=>location.hash='#hoy');await N.waitForTimeout(900);
 const r=await N.locator('#emB').boundingBox();await N.mouse.move(r.x+20,r.y+20);await N.mouse.down();await N.waitForTimeout(2200);await N.mouse.up();M=await llega(1);check(M.length===1&&M[0].to===au&&/^🚨 Emergencia en Lafayette/.test(M[0].title)&&M[0].ch==='emergencia','emergencia: le llega al admin',M);
 await N.click('[data-em=ok]');M=await llega(1);check(M.length===1&&M[0].title==='Nahuel Gómez está bien'&&M[0].rep,'"estoy bien": le llega al admin',M);
 // kiosco fijo desde Admin, con los botones
 const T=ms=>A.waitForTimeout(ms||350),hora=async(i,v)=>{await A.fill(i,v);await A.dispatchEvent(i,'change');await T(60)},guardar=async()=>{await A.click('#kG');await T();await A.fill('#gD',plus(0));await A.click('#gG');await listo()};
 await A.evaluate(()=>{location.hash='#hoy'});await T();await A.evaluate(()=>{location.hash='#admin'});await A.click('#kfc');await T();await A.fill('#kQ','Loter');await T(150);await A.locator('[data-kk]').filter({hasText:/^\s*Loteria/}).first().click();await T();
 await A.click('#kS');await T();await A.fill('#pQ','1751');await T(150);await A.click('#pL .urow');await A.click('#pG');await T();
 await A.click('#kT');await T();if(!(await A.evaluate(u=>document.querySelector(`[data-ku="${u}"]`).classList.contains('on'),nu)))await A.click(`[data-ku="${nu}"]`);await hora('#tS','00:00');await hora('#tE','05:00');
 for(let w=0;w<7;w++)if(!(await A.evaluate(w=>document.querySelector(`#tD [data-kw="${w}"]`).classList.contains('on'),w)))await A.click(`#tD [data-kw="${w}"]`);
 await A.click('#tG');await T(700);if(await A.$('#kcG')){console.log('     choque: '+(await A.innerText('.kfcmp')).replace(/\s+/g,' '));await A.click('[data-kr="u"]').catch(()=>{});await A.click('#kcG');await T()}
 MAND=[];await guardar();M=await llega(1);check(M.length===1&&M[0].to===nu&&M[0].title==='Cambiaron tus horarios','asignar un kiosco fijo: le llega un solo aviso al empleado',M);
 // tocar la notificación y cerrar sesión
 await E.evaluate(()=>__adtGo('horarios'));await E.waitForTimeout(300);check(await E.evaluate(()=>!!document.querySelector('#v-horarios.on')),'al tocar la notificación abre Horarios');
 await N.evaluate(()=>cfgPerfil());await N.click('#pfOut');await N.click('#ny');await N.waitForSelector('#gIn');check((await celus(nu)).length===0&&await N.evaluate(()=>window.__on)==='','al cerrar sesión el celu se saca de la cuenta');
 console.log(pedidos+' pedidos al servidor');console.log(fails?fails+' FALLAS':'TODO OK');await b.close();fs.rmSync(DIR,{recursive:true});process.exit(fails?1:0)})().catch(e=>{console.log('ERROR',e.message.slice(0,500),(/avisos\.e2e\.js:\d+:\d+/.exec(e.stack)||[])[0]);process.exit(1)});
