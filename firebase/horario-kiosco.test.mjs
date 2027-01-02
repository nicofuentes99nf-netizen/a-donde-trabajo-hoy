/* Horario de cada kiosco (3.5): sale de los turnos de sus empleados fijos. Prueba las funciones de la app sin base ni navegador.
   node firebase/horario-kiosco.test.mjs */
import fs from "node:fs";
const S=fs.readFileSync(new URL("../android/assets/index.html",import.meta.url),"utf8");
const cut=(a,z)=>{const i=S.indexOf(a),j=S.indexOf(z,i);if(i<0||j<0)throw Error("no está: "+a);return S.slice(i,j)};
const line=a=>{const i=S.indexOf("\n"+a)+1;if(!i)throw Error("no está: "+a);return S.slice(i,S.indexOf("\n",i))};
const src=[line("const DCORTO="),line("const ORDW="),line("const hShort="),line("const rng="),line("const kfW=d=>"),cut("function kfDl(","}\n")+"}",cut("const kM=t=>","const kLen="),line("const kLen="),
  cut("function kRaw(","const kGapD="),cut("function khV(","async function khSync("),cut("function kState(","const KSP=")].join("\n");
const mk=new Function("todayStr",`const hm=t=>t.split(":").map(Number),addDays=(d,n)=>new Date(Date.parse(d+"T00:00Z")+n*864e5).toISOString().slice(0,10);${src};return{kHTx,kGaps,khV,kState,kEnts,kT,kHs}`);
const HOY="2027-01-06"/* miércoles */,A=mk(()=>HOY),ALL="1234560";
let n=0;const K=(...L)=>({k:"K",emp:[],ex:{},b:L.map(([s,e,d,f,t])=>({i:"b"+n++,u:"u"+n,s,e,d:d||ALL,f:f||"2026-12-01",...(t?{t}:{})}))});
let fails=0;const eq=(a,b,m)=>{const ok=JSON.stringify(a)===JSON.stringify(b);console.log((ok?"ok  ":"FAIL")+" "+m+(ok?"":": "+JSON.stringify(a)+" y no "+JSON.stringify(b)));if(!ok)fails++};
const at=(v,d,h)=>A.kState(v,new Date(d+"T"+h+":00Z")),gaps=(k,w,d)=>A.kGaps(k,w,d).map(g=>g.map(A.kT).join("-"));
let k=K(["08:00","18:00"],["18:00","03:00"]);eq(A.kHTx(k),"8 a 3 hs","del que entra primero al que sale último");eq(A.khV(k),"08:00|03:00|1234560","publicado");eq(gaps(k,1),[],"sin huecos");
eq(["02:59","03:00","07:59","08:00"].map(h=>at(A.khV(k),HOY,h)),["ab","ce","ce","ab"],"abierto hasta las 3");
k=K(["08:00","18:00"],["18:00","08:00"]);eq(A.kHTx(k),"24 horas","8 a 18 y 18 a 8: 24 horas");eq(A.khV(k),"24","publicado");eq(at("24",HOY,"05:00"),"24","etiqueta 24H");
for(const L of[[["06:00","14:00"],["14:00","22:00"],["22:00","06:00"]],[["00:00","08:00"],["08:00","16:00"],["16:00","00:00"]],[["08:00","20:00"],["20:00","08:00"]].concat([["07:00","09:00","6"]])])eq(A.khV(K(...L)),"24","24 horas: "+L.map(x=>x[0]).join());
k=K(["08:00","18:00"],["19:00","08:00"]);eq([A.kHs(k).full,at(A.khV(k),HOY,"12:00"),gaps(k,3)],[false,"ab",["18:00-19:00"]],"con un hueco no es 24 horas y se marca el hueco");
k=K(["08:00","16:00"],["16:00","00:00"],["00:00","03:00"]);eq(A.kHTx(k),"8 a 3 hs","el turno de 0 a 3 cierra la jornada anterior");eq(gaps(k,0),[],"sin huecos");eq(at(A.khV(k),HOY,"05:00"),"ce","cerrado a las 5");
k=K(["08:00","12:00"],["16:00","20:00"]);eq([A.kHTx(k),gaps(k,1)],["8 a 20 hs",["12:00-16:00"]],"hueco a la siesta");
k=K(["08:00","22:00","12345"],["09:00","02:00","6"]);eq(A.kHTx(k),"Lun a vie, 8 a 22 hs · Sáb, 9 a 2 hs","distinto el sábado");const v=A.khV(k);eq(v,"08:00|22:00|12345;09:00|02:00|6","publicado por día");
eq([at(v,"2027-01-09","08:30"),at(v,"2027-01-09","09:00"),at(v,"2027-01-10","01:59"),at(v,"2027-01-10","02:00"),at(v,"2027-01-10","12:00")],["ce","ab","ab","ce","ce"],"sábado a la madrugada y domingo cerrado");
k=K(["08:00","18:00"],["18:00","08:00","123456"]);eq(A.kHTx(k),"Lun a sáb, 24 horas · Dom, 8 a 18 hs","24 horas menos el domingo");eq([at(A.khV(k),"2027-01-10","19:00"),at(A.khV(k),HOY,"19:00")],["ce","ab"],"etiquetas");
eq([A.kHTx(K()),A.khV(K()),at("",HOY,"10:00"),at(undefined,HOY,"10:00")],["","","",""],"sin empleados no hay horario ni etiqueta");
k=K(["08:00","15:00",ALL,"2026-12-01",HOY]);eq([A.kHTx(k),A.khV(k)],["","08:00|15:00|1234560>2027-01-07="],"se vacía desde mañana");eq([at(A.khV(k),HOY,"10:00"),at(A.khV(k),"2027-01-07","10:00")],["ab",""],"hoy sigue abierto y mañana sin etiqueta");
k=K(["08:00","15:00",ALL,"2027-01-08"]);eq([at(A.khV(k),HOY,"10:00"),at(A.khV(k),"2027-01-08","10:00")],["","ab"],"un turno que empieza el viernes vale desde el viernes");
k=K(["08:00","15:00",ALL,"2026-12-01","2026-12-20"]);eq(A.khV(k),"","los turnos que ya terminaron no cuentan");
k=K(["08:00","15:00"],["15:00","22:00"]);k.ex[HOY]=[{b:k.b[0].i,w:null,s:"08:00",e:"15:00"}];eq(gaps(k,3,HOY),["08:00-15:00"],"franco sin nadie que cubra: hueco ese día");k.ex[HOY]=[{b:k.b[0].i,w:k.b[0].u,s:"10:00",e:"15:00"}];eq(gaps(k,3,HOY),["08:00-10:00"],"entra más tarde: hueco hasta que llega");eq(gaps(k,4,"2027-01-07"),[],"al otro día, normal");
console.log(fails?fails+" FALLAS":"TODO OK");process.exit(fails?1:0);
