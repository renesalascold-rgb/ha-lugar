import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { hazZip, leeZip } from '../js/zip.js';
import * as X from '../js/expedientes.js';
const exp=X.muestras()[0]; assert.equal(exp.preguntas.length,35);
const z=hazZip([{nombre:'expediente.json',datos:JSON.stringify(X.aArchivo(exp),null,1)},{nombre:'LÉEME ñ.txt',datos:'hola ñandú'},{nombre:'preguntas.csv',datos:X.aCSV(exp)}]);
fs.writeFileSync('/tmp/p.zip',Buffer.from(await z.arrayBuffer()));
console.log(execSync('cd /tmp && python3 -c "import zipfile;z=zipfile.ZipFile(\'p.zip\');print(z.testzip(),z.namelist(),len(z.read(\'expediente.json\')))"').toString());
let m=await leeZip(await z.arrayBuffer()); let e2=X.deArchivo(JSON.parse(m.get('expediente.json'))); assert.deepEqual(e2.preguntas,exp.preguntas);
// zip comprimido por otra herramienta, en subcarpeta
execSync('rm -rf /tmp/zz && mkdir -p /tmp/zz/carpeta && cd /tmp/zz && unzip -q -o ../p.zip -d carpeta && python3 -c "import zipfile;z=zipfile.ZipFile(\'/tmp/q.zip\',\'w\',zipfile.ZIP_DEFLATED);z.write(\'carpeta/expediente.json\');z.close()"');
const q=fs.readFileSync('/tmp/q.zip'); m=await leeZip(q.buffer.slice(q.byteOffset,q.byteOffset+q.length)); assert.equal(X.deArchivo(JSON.parse(m.get('carpeta/expediente.json'))).preguntas.length,35);
await assert.rejects(()=>leeZip(new Uint8Array(100).buffer));
// respuestas de IA
const uno='{"pregunta":"¿Qué dice el art. 17?","opciones":["a) Uno","b) Dos","c) Tres","d) Cuatro"],"correcta":"c) Tres","fundamento":"x","explicacion":"y","tema":"t","dificultad":"Difícil"}';
let r=X.leerIA('Claro, aquí tienes:\n```json\n{"titulo":"T","preguntas":['+uno+',]}\n```\nSaludos'); assert.equal(r.preguntas.length,1); assert.deepEqual(r.preguntas[0].opciones,['Uno','Dos','Tres','Cuatro']); assert.equal(r.preguntas[0].dificultad,3);
console.log('correcta leída', r.preguntas[0].correcta);
r=X.leerIA('['+uno.replace('"correcta":"c) Tres"','"correcta":"B"')+']'); assert.equal(r.preguntas[0].correcta,1);
r=X.leerIA('texto {"preguntas":['+uno.replace('"correcta":"c) Tres"','"correcta":3')+']} fin'); assert.equal(r.preguntas[0].correcta,3);
assert.throws(()=>X.leerIA('no hay nada')); assert.throws(()=>X.leerIA(''));
assert.deepEqual(X.repetidas(r.preguntas,r.preguntas),[true]);
assert.deepEqual(X.faltas(X.pregunta({pregunta:'hola que tal',opciones:['a','a','','b']})),['Hay opciones vacías','Hay opciones repetidas']);
console.log('DATOS OK');
