import assert from 'node:assert/strict';
import { Juicio, PODERES, REGLAS } from '../js/motor.js';
import { MUESTRAS } from '../js/datos.js';
let T=1000; const ahora=()=>T;
let sem=42; const azar=()=>{ sem=(sem*1664525+1013904223)%4294967296; return sem/4294967296; };
// datos
let total=0;
for(const m of MUESTRAS){ for(const p of m.preguntas){ total++; assert.equal(p.opciones.length,4,p.pregunta); assert.equal(new Set(p.opciones).size,4); assert.ok(p.pregunta.length<=200,p.pregunta.length+p.pregunta); for(const o of p.opciones) assert.ok(o.length<=100,o); assert.ok(p.explicacion.length<=170,p.explicacion); assert.ok([1,2,3].includes(p.dificultad)); } }
console.log('preguntas',total, MUESTRAS.map(m=>m.preguntas.length));
// partida básica
const nuevo=(cfg={})=>new Juicio({preguntas:JSON.parse(JSON.stringify(MUESTRAS[0].preguntas)),cfg,ahora,azar});
let j=nuevo({poderes:false});
j.entrar({id:'a',nombre:'  Ana   Ruiz ',pj:'zoila'}); j.entrar({id:'b',nombre:'Beto',pj:'aquiles'}); j.entrar({id:'c',nombre:'Caro',pj:'clara'});
assert.equal(j.e.lados.A.nombre,'Ana Ruiz'); assert.equal(j.ladoDe('c'),null);
assert.ok(j.iniciar()); assert.equal(j.e.fase,'vs'); T+=4300; j.tic(); assert.equal(j.e.fase,'pregunta'); assert.equal(j.e.foja,1);
let pub=j.publico(); assert.equal(pub.q.ops.length,4); assert.ok(!('fallo' in pub)); assert.ok(!JSON.stringify(pub).includes('correcta'));
let c=j.correcta(); assert.equal(pub.q.ops[c], j.preguntas[j.e.q.i].opciones[0]);
T+=3000; assert.ok(j.responder('a',c,2800)); assert.ok(j.responder('a',(c+1)%4,2800)); assert.equal(j.e.resp.a.op,c); // no se cambia
T+=1000; j.responder('b',(c+1)%4,3900); assert.equal(j.e.fase,'pregunta'); // espera al jurado
T+=2000; j.responder('c',c,5000); T+=2600; j.tic(); assert.equal(j.e.fase,'fallo');
assert.ok(j.e.lados.B.hp<100-REGLAS.noHaLugar); assert.equal(j.e.lados.A.hp,100); assert.ok(j.persona('c').puntos>=100);
const hpB=j.e.lados.B.hp;
// corregir: ahora la buena es la de b
j.corregir((c+1)%4); assert.equal(j.e.lados.B.hp,100); assert.ok(j.e.lados.A.hp<95); assert.equal(j.persona('c').puntos,0); assert.equal(j.e.acta.length,1);
// anular
j.anular(); assert.equal(j.e.lados.A.hp,100); assert.equal(j.e.lados.B.hp,100); assert.equal(j.e.fallo.marca,'anulada'); assert.equal(j.e.acta.length,1);
// rebeldía
j.siguiente(); T+=30000+REGLAS.gracia+10; j.tic(); assert.equal(j.e.fase,'fallo'); assert.equal(j.e.lados.A.hp,92); assert.equal(j.e.guion[0].a,'rebeldia');
// pausa
j.siguiente(); T+=5000; j.pausar(); T+=600000; j.tic(); assert.equal(j.e.fase,'pregunta'); assert.ok(!j.responder('a',0,100)); j.seguir(); pub=j.publico(); assert.ok(Math.abs(pub.A.quedan-25000)<5, pub.A.quedan);
j.responder('a',j.correcta(),6000); assert.equal(j.e.resp.a.ms,5000);
// KO y sentencia
let v=0; while(j.e.fase!=='sentencia'&&v++<60){ if(j.e.fase==='pregunta'){ T+=1500; j.responder('a',j.correcta(),1400); j.responder('b',(j.correcta()+2)%4,1400); T+=5000; j.tic(); } else j.siguiente(); }
assert.equal(j.e.fase,'sentencia'); assert.equal(j.e.sentencia.gana,'A'); console.log('sentencia', j.e.sentencia);
j.otra({ganaSigue:true}); assert.equal(j.e.fase,'sala'); assert.equal(j.e.lados.B.id,'c'); assert.equal(j.e.lados.A.id,'a'); assert.equal(j.e.lados.A.hp,100);
// poderes
j=nuevo(); j.entrar({id:'a',nombre:'A',pj:'zoila'}); j.entrar({id:'b',nombre:'B',pj:'axel'}); j.iniciar(); assert.equal(j.e.lados.A.poderes.length,2); assert.deepEqual(j.e.lados.A.poderes,j.e.lados.B.poderes);
const q=()=>{ if(j.e.fase==='vs'){T+=4300;j.tic();} else j.siguiente(); };
q(); j.e.lados.A.poderes=['amparo','juris','ventanilla']; j.e.lados.B.poderes=['chancla'];
assert.ok(j.usar('a','amparo')); assert.ok(!j.usar('a','juris')); assert.ok(j.usar('b','chancla')); T+=2000; c=j.correcta(); j.responder('b',c,2000); j.responder('a',c,2100); T+=800; j.tic();
assert.equal(j.e.fase,'fallo'); assert.equal(j.e.lados.A.hp,100,'amparo frena'); assert.ok(!j.e.lados.A.escudo); assert.ok(!j.e.lados.B.doble); {const s=j.e.guion.find(x=>x.de==='B'); assert.ok(s.frenado&&s.doble);}
q(); assert.ok(j.usar('a','juris')); assert.equal(j.e.lados.A.elim.length,2); assert.ok(!j.e.lados.A.elim.includes(j.correcta())); j.responder('a',j.correcta(),500); assert.ok(!j.usar('a','ventanilla')); 
j.e.lados.B.poderes=['cafe','salsa']; assert.ok(!j.usar('b','salsa'),'ya contestó el rival'); assert.ok(j.usar('b','cafe')); pub=j.publico(); assert.ok(pub.B.quedan>pub.A.quedan+9000);
T+=32000; j.tic(); assert.equal(j.e.fase,'pregunta'); j.responder('b',j.correcta(),32000); T+=800; j.tic(); assert.equal(j.e.fase,'fallo');
// restaurar
const g=JSON.parse(JSON.stringify(j.guardar())); const k=Juicio.restaurar(g,{ahora,azar}); assert.equal(k.e.fase,'fallo'); k.siguiente(); assert.equal(k.e.fase,'pregunta');
// bots: estadística
const cuenta={A:0,B:0,n:0}; let rondas=0;
for(let z=0;z<400;z++){ j=nuevo({fojas:10}); j.sentarBot('A',1); j.sentarBot('B',3); j.iniciar(); let s=0; while(j.e.fase!=='sentencia'&&s++<20000){ T+=200; j.tic(); if(j.e.fase==='fallo') j.siguiente(); } assert.equal(j.e.fase,'sentencia'); cuenta[j.e.sentencia.gana??'n']++; rondas+=j.e.acta.length; }
console.log('bots pasante vs magistrada',cuenta,'fojas prom',rondas/400);
const c2={A:0,B:0,n:0}; rondas=0; const fin={ko:0,puntos:0,empate:0};
for(let z=0;z<400;z++){ j=nuevo({fojas:10}); j.sentarBot('A',2); j.sentarBot('B',2); j.iniciar(); let s=0; while(j.e.fase!=='sentencia'&&s++<20000){ T+=200; j.tic(); if(j.e.fase==='fallo') j.siguiente(); } c2[j.e.sentencia.gana??'n']++; rondas+=j.e.acta.length; fin[j.e.sentencia.motivo]++; }
console.log('litigante vs litigante',c2,'fojas prom',rondas/400,fin);
// expulsar a media partida
j=nuevo(); j.entrar({id:'a',nombre:'A'}); j.entrar({id:'b',nombre:'B'}); j.iniciar(); T+=4300; j.tic(); j.expulsar('b'); assert.equal(j.e.fase,'sala'); j.tic();
for(const fojas of [5,7,10,15,20]){ const f={ko:0,puntos:0,empate:0}; let r=0; for(let z=0;z<200;z++){ j=nuevo({fojas}); j.sentarBot('A',2); j.sentarBot('B',2); j.iniciar(); let s=0; while(j.e.fase!=='sentencia'&&s++<20000){ T+=200; j.tic(); if(j.e.fase==='fallo') j.siguiente(); } r+=j.e.acta.length; f[j.e.sentencia.motivo]++; } console.log('fojas',fojas,'prom',(r/200).toFixed(1),JSON.stringify(f)); }
console.log('MOTOR OK');
