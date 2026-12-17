// Piezas que se repiten en varias pantallas.
import { h, vaciar } from '../util.js';
import { POSES, PERSONAJES, ICONOS } from '../escena.js';
import { ajustes, ajusta, son, despierta } from '../sonido.js';
import { encode } from '../libs/qr.js';

/** Personaje de medio cuerpo. `alto` en px; `cerca` lo recorta a la cara. */
export function retrato(pj, { pose = 'calma1', alto = 104, voltea = false, cerca = false } = {}) {
  const z = alto / (cerca ? 62 : 104), fila = Math.max(0, PERSONAJES.findIndex(p => p.id === pj));
  const ancho = (cerca ? 62 : 96) * z, x = (cerca ? 22 : 4) * z, y = (cerca ? 4 : 0) * z;
  return h('span.retrato', {
    role: 'img', 'aria-label': PERSONAJES[fila].nombre, class: voltea ? 'voltea' : '',
    style: { width: ancho + 'px', height: alto + 'px', backgroundSize: `${128 * 12 * z}px ${104 * 6 * z}px`, backgroundPosition: `${-(POSES.indexOf(pose) * 128 * z + x)}px ${-(fila * 104 * z + y)}px` },
  });
}

export const iconoPoder = (p, lado = 48) => h('span.ico-poder', { 'aria-hidden': 'true', style: { width: lado + 'px', height: lado + 'px', backgroundSize: `${lado * 8}px ${lado}px`, backgroundPosition: `${-ICONOS.indexOf(p) * lado}px 0` } });
export const iconoOpcion = (n, lado = 32) => h('span.ico-op', { 'aria-hidden': 'true', style: { width: lado + 'px', height: lado + 'px', backgroundSize: `${lado * 4}px ${lado}px`, backgroundPosition: `${-n * lado}px 0` } });
export const LETRA = ['A', 'B', 'C', 'D'];

export const boton = (texto, onclick, clase = '', mas = {}) => h('button.btn', { type: 'button', class: clase, onclick, ...mas }, texto);

/** Ventana encima de todo. Regresa {el, cerrar}. */
export function ventana(titulo, contenido, { clase = '', alCerrar } = {}) {
  const d = h('dialog.ventana', { class: clase, 'aria-label': titulo },
    h('header', h('h2', titulo), h('button.cerrar', { type: 'button', 'aria-label': 'Cerrar', onclick: () => cerrar() }, '×')),
    h('div.cuerpo', contenido));
  let ya = false;
  const cerrar = () => { if (ya) return; ya = true; d.close?.(); d.remove(); alCerrar?.(); };
  d.addEventListener('cancel', e => { e.preventDefault(); cerrar(); });
  d.addEventListener('click', e => { if (e.target === d) cerrar(); });
  document.body.append(d);
  if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  return { el: d, cerrar };
}

/** Pregunta de sí o no. El botón dice la acción. */
export function confirma(titulo, texto, accion, { peligro = false } = {}) {
  return new Promise(ok => {
    let r = false;
    const v = ventana(titulo, [h('p', texto), h('div.fila.fin', boton('Cancelar', () => v.cerrar(), 'claro'), boton(accion, () => { r = true; v.cerrar(); }, peligro ? 'peligro' : 'rosa'))], { clase: 'chica', alCerrar: () => ok(r) });
  });
}

let zona;
export function aviso(texto, tipo = '') {
  zona ||= document.body.appendChild(h('div.avisos', { role: 'status', 'aria-live': 'polite' }));
  const a = h('div.aviso', { class: tipo }, texto);
  zona.append(a);
  setTimeout(() => a.remove(), 4200);
}

/** Botones de sonido y música. */
export function botonSonido() {
  const b = h('button.btn.chico.claro.sonido', { type: 'button' });
  const pinta = () => {
    const si = ajustes.efectos || ajustes.musica;
    vaciar(b, si ? (ajustes.musica ? 'Sonido: todo' : 'Sonido: efectos') : 'Sonido: no');
    b.setAttribute('aria-label', 'Cambiar sonido. ' + b.textContent);
  };
  b.onclick = () => {
    despierta();
    if (ajustes.efectos && ajustes.musica) ajusta({ musica: false });
    else if (ajustes.efectos) ajusta({ efectos: false });
    else ajusta({ efectos: true, musica: true });
    pinta();
    son('toque');
  };
  pinta();
  return b;
}

export function qr(texto, lado = 260) {
  const { data, size } = encode(texto, { ecc: 'M', border: 2 });
  const k = Math.max(2, Math.floor(lado * 2 / size)), c = h('canvas.qr', { width: size * k, height: size * k, role: 'img', 'aria-label': 'Código QR' });
  const x = c.getContext('2d');
  x.fillStyle = '#fff';
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#2b1a2e';
  data.forEach((f, j) => f.forEach((v, i) => v && x.fillRect(i * k, j * k, k, k)));
  c.style.width = c.style.maxWidth = lado + 'px';
  return c;
}

/** Copia al portapapeles con plan B para navegadores que no dejan. */
export async function copia(texto, hecho = 'Copiado') {
  try { await navigator.clipboard.writeText(texto); aviso(hecho, 'bien'); return true; } catch { /* plan B */ }
  const t = h('textarea', { value: texto, style: 'position:fixed;opacity:0;top:0' });
  (document.querySelector('dialog[open]') || document.body).append(t);
  t.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { /* no se pudo */ }
  t.remove();
  aviso(ok ? hecho : 'No se pudo copiar. Selecciona el texto y cópialo a mano.', ok ? 'bien' : 'mal');
  return ok;
}

/** Baja un archivo; dentro de Claude usa su permiso de descargas. */
export async function descarga(nombre, blob) {
  try {
    if (globalThis.claude?.use) {
      const d = await globalThis.claude.use('downloads');
      if (!d) throw new Error('Aquí no se pueden descargar archivos.');
      await d.save({ filename: nombre, data: blob });
      return true;
    }
    const a = h('a', { href: URL.createObjectURL(blob), download: nombre });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 20000);
    return true;
  } catch (e) {
    if (e?.code === 'declined' || e?.name === 'AbortError') return false;          // la persona dijo que no
    aviso(e?.code === 'host_unavailable' ? 'Esta app no guarda archivos. Abre el juego en un navegador o en la computadora.' : 'No se descargó el archivo. ' + (e?.message || ''), 'mal');
    return false;
  }
}

export const campo = (etiqueta, control, ayuda) => h('label.campo', h('span', etiqueta), control, ayuda ? h('small', ayuda) : null);

export function selector(opciones, valor, alCambiar, attrs = {}) {
  const s = h('select', attrs, opciones.map(([v, t]) => h('option', { value: String(v) }, t)));
  s.value = String(valor);
  s.onchange = () => alCambiar?.(s.value);
  return s;
}

/** Fila de botones donde solo uno queda elegido. */
export function fichas(opciones, valor, alCambiar, etiqueta) {
  const g = h('div.fichas', { role: 'radiogroup', 'aria-label': etiqueta });
  const pinta = v => vaciar(g, opciones.map(([k, t]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(k === v), onclick: () => { pinta(k); alCambiar(k); } }, t)));
  pinta(valor);
  return g;
}

export function interruptor(texto, valor, alCambiar, ayuda) {
  const c = h('input', { type: 'checkbox', role: 'switch' });
  c.checked = valor;
  c.onchange = () => alCambiar(c.checked);
  return h('label.interruptor', c, h('i'), h('span', texto, ayuda ? h('small', ayuda) : null));
}

export const nivelTexto = d => ['', 'Fácil', 'Media', 'Difícil'][d] || 'Media';
