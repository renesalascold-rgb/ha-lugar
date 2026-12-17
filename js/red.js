// Conexión entre el profesor y los celulares.
//
// No hay servidor propio. Los mensajes viajan cifrados por varios relevos públicos a la vez
// (protocolo Nostr, eventos efímeros) y se descartan los repetidos. Dentro de Claude se usa
// el canal `room` de los artefactos, y entre pestañas del mismo navegador, BroadcastChannel.
import { schnorr } from './libs/firma.js';
import { RELEVOS, PALABRAS } from './config.js';
import { elige, idCorto, sinAcentos } from './util.js';

const TIPO = 21917;                    // evento efímero (20000-29999); 1917, por la Constitución
const enc = new TextEncoder(), dec = new TextDecoder();
const hex = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join('');

// --- códigos de sala ---------------------------------------------------------
export const codigoNuevo = () => `${elige(PALABRAS)}-${1000 + Math.floor(Math.random() * 9000)}`;

/** Acepta «tamal 4821», «Tamal4821», etc. Devuelve TAMAL-4821 o null. */
export function leerCodigo(t) {
  const m = /^\W*([A-Z]{3,10})\W*(\d{4})\W*$/.exec(sinAcentos(String(t || '')).toUpperCase());
  return m ? `${m[1]}-${m[2]}` : null;
}

export const enClaude = () => !!globalThis.claude?.use;

// --- cifrado -----------------------------------------------------------------
const b64 = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
const deB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

async function llaves(nombre) {
  const base = await crypto.subtle.importKey('raw', enc.encode(nombre), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode('ha-lugar/1'), iterations: 40000, hash: 'SHA-256' }, base, 512));
  return { clave: await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']), tema: hex(bits.slice(32, 48)) };
}

async function cifra(clave, texto) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, clave, enc.encode(texto)));
  const t = new Uint8Array(12 + c.length);
  t.set(iv); t.set(c, 12);
  return b64(t);
}

async function descifra(clave, s) {
  const b = deB64(s);
  return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, clave, b.slice(12)));
}

// --- vía 1: relevos públicos ---------------------------------------------------
class ViaRelevos {
  max = 24000;

  constructor(nombre, rol) { this.nombre = nombre; this.rol = rol; this.socks = []; this.vistos = new Set(); }

  async abrir(alTexto, alEstado) {
    if (!globalThis.crypto?.subtle) throw new Error('Abre el juego con una dirección https:// para poder conectarte.');
    this.alEstado = alEstado;
    const { clave, tema } = await llaves(this.nombre);
    Object.assign(this, { clave, alTexto, sale: tema + (this.rol === 'h' ? 'h' : 'p'), entra: tema + (this.rol === 'h' ? 'p' : 'h') });
    this.sk = crypto.getRandomValues(new Uint8Array(32));
    this.pk = hex(schnorr.getPublicKey(this.sk));
    for (const url of RELEVOS) this.conecta({ url, fallas: 0 });
  }

  conecta(r) {
    if (this.cerrada) return;
    if (!this.socks.includes(r)) this.socks.push(r);
    let ws;
    try { ws = r.ws = new WebSocket(r.url); } catch { return; }
    const limite = setTimeout(() => ws.readyState === 0 && ws.close(), 9000);
    ws.onopen = () => {
      clearTimeout(limite);
      r.fallas = 0;
      ws.send(JSON.stringify(['REQ', 'hl', { kinds: [TIPO], '#t': [this.entra], since: this.segundos() - 600, limit: this.rol === 'h' ? 30 : 5 }]));
      this.alEstado?.();
    };
    ws.onmessage = async m => {
      let d;
      try { d = JSON.parse(m.data); } catch { return; }
      if (d[0] !== 'EVENT' || !d[2]?.id || this.vistos.has(d[2].id)) return;
      this.vistos.add(d[2].id);
      if (this.vistos.size > 3000) this.vistos = new Set([...this.vistos].slice(-1200));
      let texto;
      try { texto = await descifra(this.clave, d[2].content); } catch { return; /* no era para nosotros */ }
      // Si el reloj del celular anda mal, se guía por el del anfitrión (los relevos rechazan horas raras).
      const dif = d[2].created_at - Date.now() / 1000;
      if (this.rol === 'p' && !this.desfase && Math.abs(dif) > 25 && Math.abs(dif) < 86400) this.desfase = dif;
      this.alTexto(texto);
    };
    ws.onclose = () => {
      clearTimeout(limite);
      this.alEstado?.();
      if (!this.cerrada) r.reloj = setTimeout(() => this.conecta(r), Math.min(15000, 900 * 2 ** r.fallas++));
    };
  }

  segundos() { return Math.floor(Date.now() / 1000 + (this.desfase || 0)); }

  despierta() { for (const r of this.socks) if (r.ws.readyState > 1) { clearTimeout(r.reloj); r.fallas = 0; this.conecta(r); } }

  async enviar(texto) {
    const listos = this.socks.filter(r => r.ws.readyState === 1);
    if (!listos.length) return;
    const content = await cifra(this.clave, texto);
    const e = { pubkey: this.pk, created_at: this.segundos(), kind: TIPO, tags: [['t', this.sale]], content };
    const id = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content]))));
    e.id = hex(id);
    e.sig = hex(await schnorr.signAsync(id, this.sk));
    const s = JSON.stringify(['EVENT', e]);
    for (const r of listos) if (r.ws.readyState === 1) r.ws.send(s);
  }

  vivas() { return this.socks.filter(r => r.ws?.readyState === 1).length; }

  cerrar() { this.cerrada = true; for (const r of this.socks) { clearTimeout(r.reloj); try { r.ws.close(); } catch { /* ya estaba cerrado */ } } }
}

// --- vía 2: artefacto de Claude (solo gente con cuenta e invitada) ---------------
class ViaClaude {
  max = 2600;

  constructor(nombre, rol) { this.nombre = nombre; this.rol = rol; }

  async abrir(alTexto, alEstado) {
    const room = await globalThis.claude.use('room');
    if (!room) throw new Error('Esta vista no permite conectarse con otras personas.');
    const clave = this.clave = sinAcentos(this.nombre).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    try { this.sala = await room.join('hl-' + clave); } catch { this.sala = room; }        // sin salas aparte: canal común, filtrado por clave
    const recibe = m => { if (!m.sameTab && m.data?.c === clave && typeof m.data.s === 'string') alTexto(m.data.s); };
    this.baja = [this.sala.on(this.rol === 'h' ? 'p' : 'h', recibe, e => { this.error = e; alEstado?.(); }), this.sala.onConnection(() => alEstado?.())];
    alEstado?.();
  }

  enviar(s) { return this.sala.emit(this.rol === 'h' ? 'h' : 'p', { c: this.clave, s }).catch(() => {}); }

  vivas() { return this.sala?.connected() ? 1 : 0; }

  despierta() {}

  cerrar() { this.baja?.forEach(f => f()); this.sala?.leave?.().catch?.(() => {}); }
}

// --- vía 3: otras pestañas del mismo navegador -------------------------------------
class ViaLocal {
  max = 1e7;

  constructor(nombre, rol) { this.nombre = nombre; this.rol = rol; }

  async abrir(alTexto) {
    this.c = new BroadcastChannel('ha-lugar/' + this.nombre);
    this.c.onmessage = m => { if (m.data?.rol !== this.rol) alTexto(m.data.s); };
  }

  async enviar(s) { try { this.c.postMessage({ rol: this.rol, s }); } catch { /* cerrado */ } }

  vivas() { return 0; }

  despierta() {}

  cerrar() { this.c?.close(); }
}

// --- canal: lo que usa el juego ------------------------------------------------------
export class Canal {
  /** rol: 'h' anfitrión, 'p' participante. */
  constructor({ nombre, rol, yo = idCorto(), alMensaje, alEstado }) {
    Object.assign(this, { nombre, rol, yo, alMensaje, alEstado: alEstado || (() => {}), vias: [], vistos: new Set(), partes: new Map() });
    this.ver = () => { if (document.visibilityState === 'visible') { for (const v of this.vias) v.despierta(); this.alDespertar?.(); } };
  }

  async abrir() {
    const todas = [enClaude() ? new ViaClaude(this.nombre, this.rol) : new ViaRelevos(this.nombre, this.rol)];
    if (globalThis.BroadcastChannel) todas.push(new ViaLocal(this.nombre, this.rol));
    let error;
    await Promise.all(todas.map(async v => {
      try { await v.abrir(s => this.llega(s), () => this.alEstado(this.estado())); this.vias.push(v); } catch (e) { if (!(v instanceof ViaLocal)) error = e; }
    }));
    document.addEventListener('visibilitychange', this.ver);
    addEventListener('online', this.ver);
    // Hay redes (escuelas, oficinas) que bloquean estas conexiones: conviene decirlo y no dejar a la gente esperando.
    this.espera = setTimeout(() => { this.tarde = true; this.alEstado(this.estado()); }, 12000);
    if (error) this.error = error;
    this.alEstado(this.estado());
    return this;
  }

  estado() {
    const vivas = this.vias.reduce((n, v) => n + v.vivas(), 0);
    return { vivas, error: this.error?.message || (!vivas && this.tarde ? 'No hay conexión. Revisa tu internet o prueba con otra red, por ejemplo los datos del celular.' : null) };
  }

  enviar(t, d) {
    if (this.cerrado) return;
    const i = idCorto(10), s = JSON.stringify({ i, y: this.yo, t, d });
    for (const v of this.vias) {
      if (s.length <= v.max) { v.enviar(s); continue; }
      const n = Math.ceil(s.length / v.max);
      for (let k = 0; k < n; k++) v.enviar(JSON.stringify({ i, y: this.yo, k, n, s: s.slice(k * v.max, (k + 1) * v.max) }));
    }
  }

  llega(s) {
    if (this.cerrado) return;
    let m;
    try { m = JSON.parse(s); } catch { return; }
    if (!m?.i || m.y === this.yo || this.vistos.has(m.i)) return;
    if (m.n) {                                        // mensaje partido
      const p = this.partes.get(m.i) || { n: m.n, t: [], c: 0 };
      if (p.t[m.k] == null) { p.t[m.k] = m.s; p.c++; }
      this.partes.set(m.i, p);
      if (this.partes.size > 40) this.partes.delete(this.partes.keys().next().value);
      if (p.c < p.n) return;
      this.partes.delete(m.i);
      return this.llega(p.t.join(''));
    }
    this.vistos.add(m.i);
    if (this.vistos.size > 3000) this.vistos = new Set([...this.vistos].slice(-1200));
    this.alMensaje({ de: m.y, tipo: m.t, datos: m.d });
  }

  cerrar() {
    this.cerrado = true;
    clearTimeout(this.espera);
    document.removeEventListener('visibilitychange', this.ver);
    removeEventListener('online', this.ver);
    for (const v of this.vias) v.cerrar();
  }
}
