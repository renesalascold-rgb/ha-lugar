// Los expedientes: bancos de preguntas del profesor. Aquí se validan, guardan, exportan e importan.
import { lee, guarda } from './almacen.js';
import { MUESTRAS } from './datos.js';
import { idCorto, hoy, sinAcentos } from './util.js';

export const FORMATO = 'ha-lugar/expediente';

const txt = (v, n) => String(v ?? '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').trim().slice(0, n);

/** Deja una pregunta en el formato del juego, venga de una IA, de un zip o del editor. */
export function pregunta(x = {}) {
  const ops = Array.isArray(x.opciones) ? x.opciones : Array.isArray(x.options) ? x.options : Object.values(x.opciones || x.options || {});
  const opciones = ops.slice(0, 4).map(o => txt(typeof o === 'object' && o ? o.texto ?? o.text ?? '' : o, 160).replace(/^\s*[A-Da-d1-4][).:-]\s+/, ''));
  let c = x.correcta ?? x.respuesta ?? x.correct ?? x.answer ?? 0;
  if (typeof c === 'string') {
    const s = c.trim(), n = opciones.findIndex(o => o && o.toLowerCase() === s.toLowerCase());
    c = n >= 0 ? n : /^[a-d]\b/i.test(s) ? s.toLowerCase().charCodeAt(0) - 97 : Number(s);
  }
  if (!Number.isInteger(c) || c < 0 || c >= opciones.length) c = 0;
  const d = { facil: 1, baja: 1, media: 2, medio: 2, intermedia: 2, dificil: 3, alta: 3 }[sinAcentos(String(x.dificultad ?? '')).toLowerCase()] ?? Number(x.dificultad);
  return {
    id: x.id || idCorto(7),
    pregunta: txt(x.pregunta ?? x.question, 400),
    opciones, correcta: c,
    fundamento: txt(x.fundamento, 160),
    explicacion: txt(x.explicacion ?? x.explanation, 400),
    tema: txt(x.tema, 60),
    dificultad: [1, 2, 3].includes(d) ? d : 2,
    usar: x.usar !== false,
    revisar: !!(x.revisar || x.verificar),
  };
}

/** Qué le falta a una pregunta para poder jugarse (lista vacía = lista). */
export function faltas(p) {
  const f = [];
  if (p.pregunta.length < 8) f.push('Falta el texto de la pregunta');
  const llenas = p.opciones.filter(Boolean);
  if (llenas.length < 2) f.push('Necesita al menos dos opciones');
  else if (llenas.length < p.opciones.length) f.push('Hay opciones vacías');
  if (new Set(llenas.map(o => o.toLowerCase())).size < llenas.length) f.push('Hay opciones repetidas');
  if (!p.opciones[p.correcta]) f.push('La opción correcta está vacía');
  return f;
}

export function avisos(p) {
  const a = [];
  if (!p.fundamento) a.push('Sin fundamento');
  if (!p.explicacion) a.push('Sin explicación');
  if (p.pregunta.length > 220) a.push('Pregunta muy larga para el celular');
  if (p.opciones.some(o => o.length > 110)) a.push('Hay opciones muy largas');
  if (p.revisar) a.push('Marcada para revisar');
  return a;
}

export function expediente(x = {}) {
  return {
    id: x.id || idCorto(10),
    origen: x.origen || null,
    titulo: txt(x.titulo, 80) || 'Expediente sin título',
    materia: txt(x.materia, 60),
    autor: txt(x.autor, 60),
    nota: txt(x.nota, 400),
    actualizado: x.actualizado || hoy(),
    preguntas: (Array.isArray(x.preguntas) ? x.preguntas : []).map(pregunta).filter(p => p.pregunta || p.opciones.some(Boolean)),
  };
}

// --- guardado -----------------------------------------------------------------
export const listar = () => lee('expedientes', []);
export const muestras = () => MUESTRAS.map(m => ({ ...expediente(m), muestra: true, preguntas: m.preguntas.map((p, i) => ({ ...pregunta(p), id: `${m.id}-${i}` })) }));
export const buscar = id => listar().find(e => e.id === id) || muestras().find(e => e.id === id);

export function guardarExp(exp) {
  const todos = listar(), i = todos.findIndex(e => e.id === exp.id);
  const limpio = { ...exp, actualizado: hoy() };
  delete limpio.muestra;
  if (i < 0) todos.unshift(limpio); else todos[i] = limpio;
  return guarda('expedientes', todos);
}

export const eliminarExp = id => guarda('expedientes', listar().filter(e => e.id !== id));

/** Los de muestra no se editan: se trabaja sobre una copia propia. */
export function copiar(exp, titulo) {
  const n = { ...structuredClone(exp), id: idCorto(10), origen: exp.origen || exp.id, titulo: titulo || `${exp.titulo} (copia)`, preguntas: exp.preguntas.map(p => ({ ...structuredClone(p), id: idCorto(7) })) };
  delete n.muestra;
  guardarExp(n);
  return n;
}

export const jugables = exp => exp.preguntas.filter(p => p.usar && !faltas(p).length);

// --- leer lo que contestó una IA -------------------------------------------------
/** Acepta el JSON aunque venga con texto alrededor, ```json, comas de más o comillas “curvas”. */
export function leerIA(t) {
  const crudo = String(t || '').trim();
  if (!crudo) throw new Error('Pega aquí la respuesta de la IA.');
  const candidatos = [...crudo.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)].map(m => m[1]);
  candidatos.push(crudo);
  for (const [a, b] of [['{', '}'], ['[', ']']]) {
    const i = crudo.indexOf(a), j = crudo.lastIndexOf(b);
    if (i >= 0 && j > i) candidatos.push(crudo.slice(i, j + 1));
  }
  for (const c of candidatos) {
    for (const arregla of [s => s, s => s.replace(/[“”]/g, '"').replace(/,\s*([\]}])/g, '$1')]) {
      let d;
      try { d = JSON.parse(arregla(c)); } catch { continue; }
      const lista = Array.isArray(d) ? d : d.preguntas || d.questions;
      if (Array.isArray(lista) && lista.length) {
        return { titulo: d.titulo, materia: d.materia, preguntas: lista.map(pregunta).filter(p => p.pregunta) };
      }
    }
  }
  throw new Error('No encontré preguntas en ese texto. Copia la respuesta completa de la IA, desde la primera llave { hasta la última }.');
}

/** Preguntas casi iguales a otras que ya están. */
export function repetidas(nuevas, actuales) {
  const llave = p => sinAcentos(p.pregunta).toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 90);
  const ya = new Set(actuales.map(llave));
  return nuevas.map(p => { const k = llave(p), r = ya.has(k); ya.add(k); return r; });
}

// --- archivos ----------------------------------------------------------------------
export const aArchivo = exp => {
  const { id, origen, titulo, materia, autor, nota, actualizado } = exp;
  return { formato: FORMATO, version: 1, id, origen, titulo, materia, autor, nota, actualizado, preguntas: exp.preguntas };
};

export function deArchivo(d) {
  if (!d || (d.formato && d.formato !== FORMATO) || !Array.isArray(d.preguntas)) throw new Error('Ese archivo no es un expediente de ¡Ha lugar!');
  return expediente(d);
}

const celda = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
export function aCSV(exp) {
  const filas = [['Pregunta', 'Correcta', 'Incorrecta 1', 'Incorrecta 2', 'Incorrecta 3', 'Fundamento', 'Explicación', 'Tema', 'Dificultad']];
  for (const p of exp.preguntas) {
    const malas = p.opciones.filter((_, i) => i !== p.correcta);
    filas.push([p.pregunta, p.opciones[p.correcta], malas[0], malas[1], malas[2], p.fundamento, p.explicacion, p.tema, ['', 'Fácil', 'Media', 'Difícil'][p.dificultad]]);
  }
  return '\ufeff' + filas.map(f => f.map(celda).join(',')).join('\r\n');
}
