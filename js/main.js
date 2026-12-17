// Arranque y cambio de pantallas.
import { $, h, vaciar } from './util.js';
import { rutaImagen } from './escena.js';
import { despierta, son } from './sonido.js';
import { leerCodigo, enClaude } from './red.js';
import { aviso } from './ui/piezas.js';
import { inicio } from './ui/inicio.js';
import { unirse, practicar, dentroDe } from './ui/jugar.js';
import { salaPendiente } from './sesion.js';
import { sala } from './ui/sala.js';
import { panel, editar, generar, compartir, recibir } from './ui/panel.js';

const RUTAS = { inicio, unirse, practicar, sala, panel, editar, generar, compartir, recibir };
let actual = null, ultima = {};

export function ir(ruta, datos = {}) {
  actual?.salir?.();
  document.querySelectorAll('dialog').forEach(d => d.remove());
  const app = $('#app');
  actual = null;
  ultima = { ruta, datos: ruta === 'sala' ? {} : datos };
  try {
    const p = RUTAS[ruta](datos, ir) || {};
    vaciar(app, p.el);
    actual = p;
    document.body.dataset.ruta = ruta;
    scrollTo(0, 0);
    p.alEntrar?.();
  } catch (e) {
    console.error(e);
    vaciar(app, h('main.hoja', h('h1', 'Se traspapeló el expediente'), h('p', 'Algo falló al abrir esta pantalla: ' + e.message), h('button.btn.rosa', { type: 'button', onclick: () => ir('inicio') }, 'Volver al inicio')));
  }
}

/** Ligas de los QR: #sala-TAMAL-4821 y #exp-MOLE-2210. */
function porLiga() {
  const m = /^#(sala|exp)-(.+)$/i.exec(location.hash);
  const c = m && leerCodigo(decodeURIComponent(m[2]));
  if (!c) return false;
  try { history.replaceState(null, '', location.pathname + location.search); } catch { location.hash = ''; }
  ir(m[1].toLowerCase() === 'sala' ? 'unirse' : 'recibir', { codigo: c });
  return true;
}

for (const n of ['litigantes', 'poderes', 'opciones']) document.documentElement.style.setProperty('--img-' + n, `url("${new URL(rutaImagen(n), document.baseURI).href}")`);
addEventListener('pointerdown', despierta, { passive: true });
addEventListener('keydown', despierta);
addEventListener('click', e => { if (e.target.closest('.btn, .fichas button')) son('toque'); });
addEventListener('hashchange', porLiga);
addEventListener('beforeunload', e => { if (actual?.cuida?.()) { e.preventDefault(); e.returnValue = ''; } });

/** Arranca en la liga, en la sala donde ya estaba o, si la página se actualizó sola, en la misma pantalla. */
function arranca(d) {
  if (porLiga()) return;
  if (dentroDe()) { ir('unirse', { codigo: dentroDe(), directo: true }); return; }
  const pendiente = d?.ruta === 'sala' && salaPendiente();
  if (pendiente) { ir('sala', { pendiente }); return; }
  if (!RUTAS[d?.ruta] || d.ruta === 'sala') { ir('inicio'); return; }
  ir(d.ruta, d.datos);
  for (const [id, v] of d.campos || []) {
    const e = document.getElementById(id);
    if (!e || e.value === v) continue;
    e.value = v;
    for (const n of ['input', 'change']) e.dispatchEvent(new Event(n, { bubbles: true }));
  }
}
const hot = globalThis.claude?.hot;         // solo existe dentro de Claude
hot?.snapshot?.(() => ({ ...ultima, campos: [...document.querySelectorAll('#app :is(input:not([type=file]), textarea, select)[id]')].map(e => [e.id, e.value]) }));
if (hot?.ready) hot.ready(arranca); else arranca(hot?.data);

// Para poder instalarlo y practicar sin internet: ya cargado el juego, se guarda una copia en el aparato.
if (!enClaude() && 'serviceWorker' in navigator && isSecureContext) {
  navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(r => setTimeout(() => {
    const propios = performance.getEntriesByType('resource').map(e => e.name).filter(u => u.startsWith(location.origin));
    r.active?.postMessage([...new Set(propios)]);
  }, 3000)).catch(() => {});
}
addEventListener('unhandledrejection', e => { console.error(e.reason); aviso('Algo no salió bien: ' + (e.reason?.message || e.reason), 'mal'); });
