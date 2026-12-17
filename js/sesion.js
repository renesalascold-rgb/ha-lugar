// Las tres formas de estar en un juicio: como anfitrión, como invitado (por internet) o practicando solo.
import { Canal, codigoNuevo } from './red.js';
import { Juicio } from './motor.js';
import { idCorto } from './util.js';
import { lee, guarda, borra, leePestana, guardaPestana, aparta } from './almacen.js';

const AUSENTE = 32000;

/** El profesor: corre el motor y reparte el estado. */
export class Anfitrion {
  constructor({ juicio, codigo, alCambiar = () => {}, alReac = () => {}, alEstado = () => {} }) {
    Object.assign(this, { alCambiar, alReac, alEstado, sid: idCorto(6), codigo: codigo || codigoNuevo() });
    this.juicio = juicio;
    juicio.alCambiar = motivo => this.cambio(motivo);
  }

  async abrir() {
    aparta('sala:' + this.codigo).then(f => { this.suelta = f; });
    this.canal = new Canal({ nombre: 'sala:' + this.codigo, rol: 'h', yo: this.sid, alMensaje: m => this.mensaje(m), alEstado: e => this.alEstado(e) });
    this.reloj = setInterval(() => this.latido(), 200);
    await this.canal.abrir();
    this.publica();
    return this;
  }

  latido() {
    this.juicio.tic();
    const t = Date.now();
    if (t - (this.ultimo || 0) > 4500) this.publica();
    if (t - (this.revisado || 0) > 4000) {
      this.revisado = t;
      for (const g of this.juicio.e.gente) if (!g.ido && t - g.visto > AUSENTE) this.juicio.salir(g.id);
    }
  }

  cambio(motivo) {
    if (this.cerrada) return;
    this.alCambiar(motivo);
    clearTimeout(this.demora);
    // Las respuestas del jurado llegan en montón: se juntan en un solo aviso.
    this.demora = setTimeout(() => this.publica(), motivo === 'respuesta' || motivo === 'gente' ? 160 : 25);
    const e = this.juicio.e;
    if (e.fase !== 'sala' || e.gente.length) guarda('sala', { codigo: this.codigo, t: Date.now(), juicio: this.juicio.guardar() });
  }

  publica() {
    clearTimeout(this.demora);
    this.ultimo = Date.now();
    this.canal?.enviar('edo', { sid: this.sid, ...this.juicio.publico() });
  }

  mensaje({ de, tipo, datos: d }) {
    if (this.cerrada) return;              // las despedidas llegan cuando la sala ya se cerró
    const j = this.juicio;
    if (!d || typeof d !== 'object') d = {};
    if (tipo === 'hola') { j.entrar({ id: de, nombre: d.nombre, pj: String(d.pj || 'zoila') }); this.publica(); return; }
    if (!j.vivo(de)) return this.canal.enviar('quien', { a: de });
    if (tipo === 'resp') { if (d.f === j.e.foja) j.responder(de, d.o, d.ms); } else if (tipo === 'poder') { if (d.f === j.e.foja) j.usar(de, d.p); } else if (tipo === 'reac') this.reaccion(de, d.r);
    else if (tipo === 'adios') j.salir(de);
  }

  reaccion(de, r) {
    const t = Date.now();
    this.reacs = (this.reacs || []).filter(x => t - x < 2000);
    if (!(r >= 0 && r < 8) || this.reacs.length > 8) return;
    this.reacs.push(t);
    const g = this.juicio.persona(de);
    this.alReac({ nombre: g?.nombre, r });
    this.canal.enviar('reac', { nombre: g?.nombre, r });
  }

  expulsar(id) { this.juicio.expulsar(id); this.canal.enviar('fuera', { a: id }); }

  cerrar() {
    this.cerrada = true;
    clearInterval(this.reloj);
    clearTimeout(this.demora);
    this.canal?.enviar('fin', { sid: this.sid });
    borra('sala');
    this.suelta?.();
    setTimeout(() => this.canal?.cerrar(), 400);
  }
}

/** Sala que quedó abierta (por ejemplo, si se recargó la página). */
export function salaPendiente() {
  const s = lee('sala');
  return s && Date.now() - s.t < 3 * 3600e3 ? s : null;
}

/** Un celular o computadora que entra con el código. */
export class Invitado {
  constructor({ codigo, yo, alCambiar = () => {}, alReac = () => {}, alEstado = () => {}, alFin = () => {} }) {
    Object.assign(this, { codigo, alCambiar, alReac, alEstado, alFin, edo: null, rec: 0 });
    this.yo = { ...yo };
  }

  /** Conserva su lugar quien recarga o vuelve a entrar; dos pestañas del mismo navegador son dos personas. */
  async identifica() {
    const clave = 'yo:' + this.codigo;
    let id = leePestana(clave) || lee(clave);
    if (id) this.suelta = await aparta(id);
    if (!this.suelta) { id = idCorto(7); this.suelta = await aparta(id); }
    this.yo.id = id;
    guardaPestana(clave, id);
    guarda(clave, id);
  }

  async abrir() {
    await this.identifica();
    if (this.cerrado) return this;
    this.canal = new Canal({ nombre: 'sala:' + this.codigo, rol: 'p', yo: this.yo.id, alMensaje: m => this.mensaje(m), alEstado: e => this.alEstado(e) });
    this.canal.alDespertar = () => this.saluda();
    this.reloj = setInterval(() => this.latido(), 400);
    await this.canal.abrir();
    this.saluda();
    return this;
  }

  saluda() { this.ultimo = Date.now(); this.canal.enviar('hola', { nombre: this.yo.nombre, pj: this.yo.pj }); }

  dentro() { return !!this.edo?.gente.some(g => g.id === this.yo.id && !g.ido); }

  lado() { return this.edo?.A?.id === this.yo.id ? 'A' : this.edo?.B?.id === this.yo.id ? 'B' : null; }

  latido() {
    const t = Date.now();
    if (!this.dentro()) { if (t - (this.ultimo || 0) > 1600) this.saluda(); return; }
    if (t - (this.ultimo || 0) > (this.lado() ? 9000 : 14000)) { this.ultimo = t; this.canal.enviar('vivo', {}); }
    const p = this.pend;
    if (p && t - p.t > 900) {                         // reintenta hasta que el anfitrión confirme
      if (this.confirmada(p) || ++p.veces > 12) this.pend = null;
      else { p.t = t; this.canal.enviar(p.tipo, p.datos); }
    }
  }

  confirmada(p) {
    const e = this.edo, l = this.lado();
    if (e.foja !== p.datos.f || e.fase !== 'pregunta') return true;
    if (p.tipo === 'poder') return !!(l && e[l].usado);
    return l ? e[l].listo : e.gente.some(g => g.id === this.yo.id && g.r);
  }

  mensaje({ tipo, datos: d }) {
    if (!d) return;
    if (tipo === 'edo') {
      const t = performance.now();
      if (this.sid && d.sid !== this.sid && t - this.rec < 9000) return;      // otro anfitrión con el mismo código
      if (d.sid === this.sid && this.edo && d.n < this.edo.n) return;          // llegó tarde
      const primera = !this.edo || d.sid !== this.sid;
      this.sid = d.sid;
      this.rec = t;
      this.edo = d;
      this.alCambiar(d, primera);
    } else if (tipo === 'reac') this.alReac(d);
    else if (tipo === 'quien' && d.a === this.yo.id) this.saluda();
    else if (tipo === 'fuera' && d.a === this.yo.id) { this.cerrar(); this.alFin('fuera'); } else if (tipo === 'fin' && d.sid === this.sid) { this.cerrar(); this.alFin('fin'); }
  }

  /** Milisegundos desde que llegó el último estado (para los relojes). */
  hace() { return performance.now() - this.rec; }

  manda(tipo, datos) { this.pend = { tipo, datos, t: Date.now(), veces: 0 }; this.canal.enviar(tipo, datos); }

  responder(o, ms) { this.manda('resp', { f: this.edo.foja, o, ms: Math.round(ms) }); }

  usar(p) { this.manda('poder', { f: this.edo.foja, p }); }

  reaccionar(r) { this.canal.enviar('reac', { r }); }

  cerrar() {
    clearInterval(this.reloj);
    if (!this.cerrado) this.canal?.enviar('adios', {});
    this.cerrado = true;
    this.suelta?.();
    setTimeout(() => this.canal?.cerrar(), 300);
  }
}

/** Contra la máquina, sin internet. */
export class Practica {
  constructor({ preguntas, yo, nivel = 2, cfg, alCambiar = () => {} }) {
    this.local = true;
    this.yo = { id: 'yo', ...yo };
    this.alCambiar = alCambiar;
    this.juicio = new Juicio({ preguntas, cfg: { jurado: false, ...cfg } });
    this.juicio.entrar(this.yo);
    this.juicio.sentarBot('B', nivel);
    this.juicio.alCambiar = () => this.aviso();
  }

  aviso() { this.rec = performance.now(); this.edo = this.juicio.publico(); this.alCambiar(this.edo, false); }

  async abrir() { this.reloj = setInterval(() => this.juicio.tic(), 100); this.juicio.iniciar(); return this; }

  lado() { return 'A'; }

  dentro() { return true; }

  hace() { return performance.now() - this.rec; }

  responder(o, ms) { this.juicio.responder('yo', o, ms); }

  usar(p) { this.juicio.usar('yo', p); }

  reaccionar() {}

  siguiente() { this.juicio.siguiente(); }

  pausar() { this.juicio.pausar(); }

  seguir() { this.juicio.seguir(); }

  otra(nivel) {
    this.juicio.otra();
    if (nivel) this.juicio.sentarBot('B', nivel);
    this.juicio.iniciar();
  }

  cerrar() { clearInterval(this.reloj); }
}
