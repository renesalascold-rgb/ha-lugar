// El juzgado en pixel art: dibuja a todos y actúa los guiones que manda el motor.
import { h, espera, elige, tope, pocaAnimacion } from './util.js';
import { son } from './sonido.js';

export const POSES = ['calma1', 'calma2', 'parpadeo', 'habla', 'piensa', 'lista', 'toma', 'objeta', 'golpe', 'gana1', 'gana2', 'pierde'];
const JUEZA = ['calma1', 'calma2', 'parpadeo', 'habla', 'mazo1', 'mazo2', 'chancla', 'lanza', 'risa', 'enojo'];
export const PERSONAJES = [
  { id: 'zoila', nombre: 'Lic. Zoila Defensa', lema: 'Su defensa es ella misma.' },
  { id: 'aquiles', nombre: 'Lic. Aquiles Demando', lema: 'Primero demanda y luego pregunta.' },
  { id: 'armando', nombre: 'Lic. Armando Pleitos', lema: 'Litiga enmascarado desde 1998.' },
  { id: 'clara', nombre: 'Lic. Clara Evidencia', lema: 'Trae todo en una carpeta con pestañas.' },
  { id: 'maximo', nombre: 'Lic. Máximo Recurso', lema: 'Ha apelado hasta la cuenta del café.' },
  { id: 'axel', nombre: 'Lic. Axel Olote', lema: 'Especie endémica de Xochimilco y de los juzgados.' },
];
export const ICONOS = ['amparo', 'chancla', 'torta', 'ventanilla', 'copias', 'juris', 'salsa', 'cafe'];
const NOMBRES = ['fondo', 'estrado', 'atril', 'jueza', 'secretario', 'publico', 'perrito', 'tamalero', 'papel', 'litigantes', 'vuela', 'poderes', 'opciones'];

export const rutaImagen = n => globalThis.HL_IMG?.[n] || `img/${n}.png`;
const IMG = {};
let cargando;
export const cargaImagenes = () => (cargando ||= Promise.all(NOMBRES.map(n => new Promise((ok, mal) => {
  const i = IMG[n] = new Image();
  i.onload = ok;
  i.onerror = () => mal(new Error('No cargó la imagen ' + n));
  i.src = rutaImagen(n);
}))));

const FRASES = {
  halugar: ['¡Ha lugar!', '¡Bien fundado y motivado!', '¡Se nota que sí leyó, lic!', '¡Eso es todo!', '¡Anótese en autos!'],
  nohalugar: ['¡No ha lugar, mijo!', '¿Y eso de qué foja lo sacó?', '¡Se desecha de plano!', 'A ver… ¿quién le dio la cédula?', '¡Para la próxima, estudie!'],
  rebeldia: ['¡Se le acusa la rebeldía!', '¡Conteste, que se enfría el café!', '¡El que calla… pierde puntos!'],
  grito: ['¡OBJECIÓN!', '¡OBJECIÓN!', '¡PROTESTO!', '¡CON LA VENIA!', '¡MOMENTITO!'],
  dolor: ['¡Auch!', '¡Mi cédula!', '¡No la vi venir!', '¡Apelo!', '¡Ay, nanita!'],
  apertura: ['¡Silencio en la sala!', '¡Audiencia pública, sin gritar!', '¡Orden, que esto no es tianguis!'],
};
export const REACCIONES = ['¡Eso, lic!', '¡Órale!', '¡No manches!', '¡Apele!', '¡Uuuh!', '¡Tsss!'];

const AH = 216, CX = 52, LW = 128, LH = 104;

export class Escena {
  constructor({ ambiente = true, hud = null } = {}) {
    this.cv = h('canvas.cv', { 'aria-hidden': 'true' });
    this.capa = h('div.capa');
    this.el = h('div.escena', this.cv, this.capa, hud);
    this.cx = this.cv.getContext('2d');
    this.ambiente = ambiente;
    this.act = { A: { pj: null }, B: { pj: null }, J: {}, S: {} };
    this.vuelos = [];
    this.papelitos = [];
    this.extras = [];
    this.brinca = 0;
    this.tiembla = 0;
    this.luz = 1;
    this.partes = ['ACTORA', 'DEMANDADA'];
    this.turno = 0;
    this.t0 = performance.now();
    this.ro = new ResizeObserver(() => this.ajusta());
    this.ro.observe(this.el);
    this.poca = pocaAnimacion();
    this.alGolpe = () => {};
    this.ajusta();
    cargaImagenes().then(() => { this.lista = true; this.cuadro(); });
  }

  /** Con `abierta` la cámara se aleja para que las caras queden arriba de la pregunta (computadora). */
  camara(abierta) {
    if (this.abierta === abierta) return;
    this.abierta = abierta;
    this.ajusta();
  }

  ajusta(suave = true) {
    const w = this.el.clientWidth || 384, a = this.el.clientHeight || 216;
    const cabe = AH * w / a;
    const meta = Math.max(256, Math.min(480, this.abierta ? cabe * 1.28 : cabe));
    if (this.eraAbierta !== undefined && this.abierta !== this.eraAbierta && this.lista && suave && !this.poca) {          // acercamiento animado
      this.eraAbierta = this.abierta;
      this.zoom = { de: this.W, a: meta, t: performance.now() };
      return;
    }
    this.eraAbierta = this.abierta;
    this.zoom = null;
    this.medidas(meta, a / w);
  }

  medidas(W, prop) {
    W = Math.round(W / 2) * 2;
    const H = Math.round(W * prop);
    const aire = this.abierta || this.zoom ? 0 : Math.max(0, H - AH);      // en marcos altos sobra muro arriba
    if (this.W === W && this.H === H && this.aire === aire) return;
    Object.assign(this, { W, H, aire });
    this.cv.width = W;
    this.cv.height = H;
    this.C = W / 2;
    this.D = Math.min(128, W / 2 - 60);
    if (this.lista) this.pinta(performance.now());
  }

  cerrar() { this.cerrada = true; this.turno++; cancelAnimationFrame(this.raf); this.ro.disconnect(); }

  cuadro() {
    if (this.cerrada) return;
    const paso = t => {
      if (this.cerrada) return;
      this.raf = requestAnimationFrame(paso);
      if (t - (this.antes || 0) < 30 || !this.el.isConnected) return;
      this.antes = t;
      if (this.zoom) {
        const k = Math.max(0, Math.min(1, (t - this.zoom.t) / 320)), z = this.zoom;      // `t` puede ser anterior al arranque si el equipo va lento
        this.medidas(z.de + (z.a - z.de) * (1 - (1 - k) ** 3), this.el.clientHeight / this.el.clientWidth);
        if (k === 1) { this.zoom = null; this.ajusta(); }
      }
      this.pinta(t);
    };
    this.raf = requestAnimationFrame(paso);
  }

  // --- quién está y qué hace en reposo ---
  poner({ A, B, partes } = {}) {
    if (A !== undefined) this.act.A.pj = A;
    if (B !== undefined) this.act.B.pj = B;
    if (partes) this.partes = partes.map(p => p.replace(/^Parte /i, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().slice(0, 10));
  }

  base(l, pose) { this.act[l].base = pose; }

  // --- dibujo ---
  pinta(t) {
    const { cx: c, W, H, C, D } = this, s = t - this.t0, A = this.act;
    const tic = Math.floor(s / 520);
    c.imageSmoothingEnabled = false;
    c.save();
    if (this.tiembla > 0 && !this.poca) {
      c.translate(Math.round((Math.random() - .5) * this.tiembla), Math.round((Math.random() - .5) * this.tiembla));
      this.tiembla *= .86;
      if (this.tiembla < .6) this.tiembla = 0;
    }
    const aire = this.aire;
    if (aire) {
      c.fillStyle = '#f6e4ba';
      c.fillRect(0, 0, W, aire + 1);
      c.translate(0, aire);
    }
    c.drawImage(IMG.fondo, 240 - C, 0, W, AH, 0, 0, W, AH);
    if (H - aire > AH) { c.fillStyle = '#8a4126'; c.fillRect(0, AH, W, H - aire - AH); }
    // papel picado
    const n = Math.ceil(W / 26) + 1;
    for (let k = 0; k < n; k++) {
      const x = Math.round(C + (k - n / 2) * 26), cuelga = Math.round(3 - 3 * Math.cos((k - n / 2) * .9)) + (this.poca ? 0 : Math.round(Math.sin(s / 700 + k * .8) * .8));
      c.drawImage(IMG.papel, ((k * 2 + k % 2) % 12) * 26, 4, 26, 18, x, cuelga - 1 - aire, 26, 18);
    }
    // jueza y estrado
    const J = A.J;
    let jp = J.pose || (Math.floor(s / 180) % 23 === 0 ? 'parpadeo' : tic % 2 ? 'calma1' : 'calma2');
    c.drawImage(IMG.jueza, JUEZA.indexOf(jp) * 120, 0, 120, 92, C - 54, 31, 120, 92);
    c.drawImage(IMG.estrado, C - 88, 96);
    // secretario
    c.drawImage(IMG.secretario, (A.S.pose === 'despierto' ? 2 : Math.floor(s / 900) % 2) * 56, 0, 56, 50, C + 62, 112, 56, 50);
    if (A.S.pose !== 'despierto' && !this.poca) {
      const z = (s / 2400) % 1;
      c.fillStyle = `rgba(255,248,234,${1 - z})`;
      this.zeta(c, C + 84 + z * 8, 122 - z * 16, z > .5 ? 5 : 4);
    }
    for (const x of this.extras) if (!x.frente) x.pinta(c, t);
    // litigantes
    for (const l of ['A', 'B']) {
      const a = A[l];
      if (!a.pj) continue;
      const f = l === 'A' ? 1 : -1;
      let p = a.pose || a.base || 'calma';
      if (p === 'calma') p = Math.floor((s + (l === 'B' ? 900 : 0)) / 170) % 19 === 0 ? 'parpadeo' : (tic + (l === 'B' ? 1 : 0)) % 2 ? 'calma1' : 'calma2';
      if (p === 'gana') p = Math.floor(s / 260) % 2 ? 'gana1' : 'gana2';
      const fila = Math.max(0, PERSONAJES.findIndex(q => q.id === a.pj));
      const x = Math.round(C - f * D + f * (a.dx || 0)), y = 62 + Math.round(a.dy || 0);
      c.save();
      c.translate(x, y);
      c.scale(f, 1);
      if (a.flash > t && Math.floor(t / 60) % 2) c.filter = 'brightness(2.2) saturate(.3)';
      c.drawImage(IMG.litigantes, POSES.indexOf(p) * LW, fila * LH, LW, LH, -CX, 0, LW, LH);
      c.restore();
    }
    // atriles con letrero
    for (const [l, f] of [['A', -1], ['B', 1]]) {
      const x = Math.round(C + f * D);
      c.save();
      c.translate(x, 152);
      c.scale(-f, 1);
      c.drawImage(IMG.atril, -42, 0);
      c.restore();
      this.letrero(c, this.partes[l === 'A' ? 0 : 1], x, 184);
    }
    // cosas que vuelan
    this.vuelos = this.vuelos.filter(v => {
      const k = (t - v.t) / v.dur;
      if (k >= 1) { v.fin?.(); return false; }
      const x = v.x0 + (v.x1 - v.x0) * k, y = v.y0 + (v.y1 - v.y0) * k - Math.sin(Math.PI * k) * v.alto, e = v.esc || 1;
      c.save();
      c.translate(Math.round(x), Math.round(y));
      if (v.gira) c.rotate(Math.round(k * v.gira * 8) / 8 * Math.PI * 2);
      if (v.poder != null) c.drawImage(IMG.poderes, v.poder * 24, 0, 24, 24, -12 * e, -12 * e, 24 * e, 24 * e);
      else c.drawImage(IMG.vuela, v.n * 28, 0, 28, 28, -14 * e, -14 * e, 28 * e, 28 * e);
      c.restore();
      return true;
    });
    // público
    const m = Math.ceil(W / 41) + 1;
    for (let k = 0; k < m; k++) {
      const salto = this.brinca > t && !this.poca ? Math.abs(Math.round(Math.sin(t / 90 + k * 1.7) * 7)) : (tic + k) % 5 === 0 ? 1 : 0;
      c.drawImage(IMG.publico, ((k * 3 + 1) % 8) * 34, 0, 34, 34, Math.round(C + (k - m / 2) * 41), 191 - salto, 34, 34);
    }
    for (const x of this.extras) if (x.frente) x.pinta(c, t);
    this.extras = this.extras.filter(x => t < x.fin);
    // confeti
    this.papelitos = this.papelitos.filter(p => {
      p.x += p.vx; p.y += p.vy; p.vy = Math.min(p.vy + .05, 1.7); p.vx *= .99;
      c.fillStyle = p.c;
      c.fillRect(Math.round(p.x + Math.sin(t / 150 + p.f) * 2), Math.round(p.y), (t / 120 + p.f) % 2 < 1 ? 3 : 1, 3);
      return p.y < AH + 4;
    });
    c.restore();
    if (this.luz < 1) this.oscuridad(c, t);
  }

  zeta(c, x, y, n) {
    x = Math.round(x); y = Math.round(y);
    c.fillRect(x, y, n, 1); c.fillRect(x, y + n - 1, n, 1);
    for (let i = 1; i < n - 1; i++) c.fillRect(x + n - 1 - i, y + i, 1, 1);
  }

  letrero(c, t, x, y) {
    c.save();
    c.fillStyle = '#ffcf3a';
    let w = 0;
    for (const ch of t) w += (LETRAS[ch] || LETRAS[' ']).w + 1;
    x = Math.round(x - w / 2) + 1;
    for (const ch of t) {
      const g = LETRAS[ch] || LETRAS[' '];
      g.b.forEach((f, j) => { for (let i = 0; i < f.length; i++) if (f[i] === '1') c.fillRect(x + i, y + j, 1, 1); });
      x += g.w + 1;
    }
    c.restore();
  }

  oscuridad(c, t) {
    c.save();
    c.fillStyle = `rgba(24,10,34,${(1 - this.luz) * .95})`;
    c.fillRect(0, 0, this.W, this.H);
    c.translate(0, this.aire);
    if (this.luz < .3) {
      const ojos = [[this.C - this.D, 93], [this.C + this.D, 93], [this.C, 68], [this.C - 70, 205], [this.C + 12, 205], [this.C + 94, 205]];
      ojos.forEach(([x, y], k) => {
        if (Math.floor(t / 130 + k * 5) % 17 === 0) return;
        c.fillStyle = '#fff8ea';
        c.fillRect(x - 8, y, 5, 5); c.fillRect(x + 4, y, 5, 5);
        c.fillStyle = '#2b1a2e';
        const v = Math.floor(t / 600 + k) % 3 - 1;
        c.fillRect(x - 6 + v, y + 2, 2, 2); c.fillRect(x + 6 + v, y + 2, 2, 2);
      });
    }
    c.restore();
  }

  // --- efectos en HTML (texto nítido a cualquier tamaño) ---
  en(x, y) { return { left: `${(x / this.W) * 100}%`, top: `${((y + this.aire) / this.H) * 100}%` }; }

  xy(l) {
    if (l === 'J') return [this.C + 2, 30];
    if (l === 'S') return [this.C + 92, 150];
    return [this.C + (l === 'A' ? -1 : 1) * this.D, 70];
  }

  globo(l, texto, ms = 1500) {
    const [x, y] = this.xy(l);
    const arriba = l === 'J' ? this.aire > 34 : this.H - this.aire < 190;        // donde estorbe menos
    const g = h('div.globo.' + l, { class: arriba ? 'arriba' : '', style: this.en(x, l === 'J' ? (arriba ? 14 : 101) : arriba ? y : 150) }, texto);
    this.capa.append(g);
    setTimeout(() => g.remove(), ms);
  }

  grito(texto, l, clase = '') {
    const g = h('div.grito', { class: `${l || ''} ${clase}` }, texto);
    this.capa.append(g);
    setTimeout(() => g.remove(), 1250);
  }

  numero(l, texto, clase = '') {
    const [x, y] = this.xy(l);
    const g = h('div.numero', { class: clase, style: this.en(x, y + 6) }, texto);
    this.capa.append(g);
    setTimeout(() => g.remove(), 1300);
  }

  reaccion({ nombre, r }) {
    if (!REACCIONES[r]) return;
    const g = h('div.reaccion', { style: { left: 8 + Math.random() * 78 + '%' } }, nombre ? h('i', nombre) : null, REACCIONES[r]);
    this.capa.append(g);
    this.brinca = performance.now() + 500;
    setTimeout(() => g.remove(), 2200);
  }

  confeti(n = 110) {
    if (this.poca) n = 24;
    const c = ['#e6006f', '#12a0a8', '#ff9a1f', '#ffcf3a', '#2aa85a', '#7a3fb0', '#fff8ea'];
    for (let i = 0; i < n; i++) this.papelitos.push({ x: Math.random() * this.W, y: -this.aire - Math.random() * 120, vx: (Math.random() - .5) * 1.2, vy: .6 + Math.random(), c: elige(c), f: Math.random() * 9 });
  }

  vuela(op) { return new Promise(fin => this.vuelos.push({ t: performance.now(), dur: 420, alto: 34, gira: 1, ...op, fin })); }

  // --- guiones ---
  /** Actúa los pasos. Si llega otro guion, este se abandona. */
  async animar(pasos) {
    const turno = ++this.turno, vale = () => turno === this.turno && !this.cerrada;
    this.quieto();
    for (const p of pasos) {
      if (!vale()) return false;
      await this['paso_' + p.a]?.(p, vale);
    }
    return vale();
  }

  quieto() { for (const l of 'ABJS') Object.assign(this.act[l], { pose: null, dx: 0, dy: 0 }); }

  async paso_vs(p, vale) {
    const J = this.act.J;
    Object.assign(this.act.A, { pose: 'lista' });
    Object.assign(this.act.B, { pose: 'lista' });
    this.brinca = performance.now() + 900;
    son('publico');
    await espera(1300);
    if (!vale()) return;
    J.pose = 'mazo1';
    await espera(260);
    J.pose = 'mazo2';
    son('mazo');
    this.tiembla = 4;
    this.globo('J', elige(FRASES.apertura), 1700);
    await espera(1700);
    this.quieto();
  }

  async paso_ataque(p, vale) {
    const l = p.de, r = l === 'A' ? 'B' : 'A', yo = this.act[l], el = this.act[r], J = this.act.J, f = l === 'A' ? 1 : -1;
    yo.pose = 'toma';
    await espera(260);
    if (!vale()) return;
    yo.pose = 'objeta';
    yo.dx = 6;
    this.grito(p.doble ? '¡CHANCLAZO!' : elige(FRASES.grito), l, p.doble ? 'doble' : '');
    son('objecion');
    this.tiembla = 5;
    if (p.fund) this.globo(l, /^art/i.test(p.fund) ? `Con fundamento en el ${p.fund.replace(/^Art/, 'art')}` : p.fund, 1900);
    await espera(520);
    if (!vale()) return;
    son('lanza');
    await this.vuela({ n: p.doble ? 2 : p.racha > 2 ? 1 : 0, x0: this.C - f * (this.D - 50), y0: 118, x1: this.C + f * (this.D - 8), y1: 104, gira: p.doble ? 2 : 1, esc: p.doble ? 1.6 : 1 });
    if (!vale()) return;
    if (p.frenado) {
      son('escudo');
      this.vuela({ poder: 0, x0: this.C + f * (this.D - 18), y0: 106, x1: this.C + f * (this.D - 18), y1: 98, dur: 900, alto: 6, gira: 0, esc: 1.9 });
      this.numero(r, '¡AMPARADO!', 'escudo');
      this.alGolpe(r, p.hp);
      await espera(950);
    } else {
      son(p.doble ? 'golpazo' : 'golpe');
      el.pose = 'golpe';
      el.dx = -8;
      el.flash = performance.now() + 420;
      this.tiembla = p.doble ? 13 : 8;
      this.vuela({ n: 3, x0: this.C + f * (this.D - 8), y0: 104, x1: this.C + f * (this.D - 8), y1: 104, dur: 180, alto: 0, gira: 0, esc: 1.5 });
      this.numero(r, '−' + p.dano);
      this.alGolpe(r, p.hp);
      this.brinca = performance.now() + 700;
      if (Math.random() < .45) this.globo(r, elige(FRASES.dolor), 1000);
      await espera(430);
      if (!vale()) return;
      J.pose = 'mazo1';
      await espera(170);
      J.pose = 'mazo2';
      son('mazo');
      this.globo('J', elige(FRASES.halugar), 1100);
      await espera(820);
    }
    this.quieto();
  }

  async paso_nohalugar(p, vale) {
    const a = this.act[p.de], J = this.act.J;
    a.pose = 'habla';
    await espera(420);
    if (!vale()) return;
    J.pose = 'enojo';
    this.globo('J', elige(FRASES.nohalugar), 1500);
    son('mal');
    await espera(380);
    if (!vale()) return;
    J.pose = 'mazo2';
    son('mazo');
    a.pose = 'pierde';
    this.numero(p.de, '−' + p.dano, 'leve');
    this.alGolpe(p.de, p.hp);
    await espera(950);
    this.quieto();
  }

  async paso_rebeldia(p, vale) {
    const a = this.act[p.de], J = this.act.J, f = p.de === 'A' ? -1 : 1;
    a.pose = 'piensa';
    this.act.S.pose = 'despierto';
    J.pose = 'chancla';
    this.globo('J', elige(FRASES.rebeldia), 1500);
    await espera(820);
    if (!vale()) return;
    J.pose = 'lanza';
    son('lanza');
    await this.vuela({ n: 2, x0: this.C + 40, y0: 80, x1: this.C + f * this.D, y1: 96, gira: 2.5, dur: 480, alto: 26, esc: 1.2 });
    if (!vale()) return;
    son('golpe');
    a.pose = 'golpe';
    a.dx = -6;
    a.flash = performance.now() + 350;
    this.tiembla = 7;
    this.numero(p.de, '−' + p.dano);
    this.alGolpe(p.de, p.hp);
    if (Math.random() < .6) this.globo('S', '¿Eh? ¿Ya es la comida?', 1200);
    await espera(1000);
    this.quieto();
  }

  async paso_premio(p, vale, texto = '¡Nuevo recurso!') {
    const f = p.de === 'A' ? -1 : 1, x = this.C + f * this.D, n = ICONOS.indexOf(p.poder);
    son('poder');
    this.numero(p.de, texto, 'premio');
    await this.vuela({ poder: n, x0: p.a === 'suplencia' ? this.C : x, y0: p.a === 'suplencia' ? 80 : 60, x1: x, y1: 84, dur: 900, alto: 30, gira: 0, esc: 1.5 });
  }

  async paso_suplencia(p, vale) {
    this.act.J.pose = 'risa';
    this.globo('J', 'Suplencia de la queja: le echo la mano.', 1700);
    await this.paso_premio(p, vale, '¡Auxilio!');
    await espera(350);
    this.act.J.pose = null;
  }

  async paso_usa(p) {
    const l = p.de, r = l === 'A' ? 'B' : 'A', f = l === 'A' ? -1 : 1, n = ICONOS.indexOf(p.poder);
    const ataca = ['ventanilla', 'copias', 'salsa'].includes(p.poder);
    this.act[l].pose = ataca ? 'objeta' : 'toma';
    son(ataca ? 'ataque' : 'poder');
    const x0 = this.C + f * (this.D - 20), x1 = ataca ? this.C - f * this.D : this.C + f * this.D;
    this.numero(ataca ? r : l, { amparo: 'Amparo', chancla: '¡La Chancla!', torta: '+20', ventanilla: '¡Vuelva mañana!', copias: '¡Tres copias!', juris: 'Jurisprudencia', salsa: '¡Enchilado!', cafe: '+10 s' }[p.poder], ataca ? 'ataque' : 'premio');
    if (p.poder === 'torta') this.alGolpe(l, p.hp);
    await this.vuela({ poder: n, x0, y0: 110, x1, y1: 92, dur: 700, alto: ataca ? 44 : 22, gira: ataca ? 1 : 0, esc: 1.6 });
    if (ataca) { this.act[r].pose = 'golpe'; this.act[r].flash = performance.now() + 250; }
    await espera(420);
    this.act[l].pose = null;
    this.act[r].pose = null;
  }

  async paso_anulada() {
    this.act.J.pose = 'mazo2';
    son('mazo');
    this.grito('SE REPONE EL PROCEDIMIENTO', '', 'largo');
    this.act.S.pose = 'despierto';
    await espera(1300);
    this.quieto();
  }

  async paso_ko(p) {
    const r = p.de === 'A' ? 'B' : 'A';
    this.act[p.de].pose = 'pierde';
    this.act[r].pose = 'gana';
    this.brinca = performance.now() + 1800;
    son('publico');
    await espera(900);
  }

  async paso_sentencia(p, vale) {
    this.quieto();
    const J = this.act.J;
    J.pose = 'mazo1';
    await espera(500);
    if (!vale()) return;
    J.pose = 'mazo2';
    son('mazo');
    this.tiembla = 10;
    this.grito(p.gana ? '¡SENTENCIA!' : '¡EMPATE!', '', 'largo');
    await espera(700);
    if (!vale()) return;
    if (p.gana) {
      this.base(p.gana, 'gana');
      this.base(p.gana === 'A' ? 'B' : 'A', 'pierde');
    }
    J.pose = 'risa';
    son('fanfarria');
    this.confeti();
    this.brinca = performance.now() + 4000;
    await espera(1300);
    J.pose = null;
  }

  // --- gags entre foja y foja ---
  async gag(cual = elige(['perrito', 'tamalero', 'apagon'])) {
    if (!this.ambiente || this.poca || this.cerrada) return;
    const t = performance.now(), W = this.W;
    if (cual === 'perrito') {
      const dur = 7000, yo = this;
      let ladro = false;
      this.extras.push({
        fin: t + dur, pinta(c, ahora) {
          const k = (ahora - t) / dur, alto = k > .42 && k < .58, x = -40 + (W + 80) * (k < .42 ? k / .84 : k < .58 ? .5 : .5 + (k - .58) / .84);
          if (alto && !ladro) { ladro = true; son('guau'); const g = h('div.globo.chico', { style: yo.en(W / 2 + 12, 150) }, '¡Guau!'); yo.capa.append(g); setTimeout(() => g.remove(), 900); }
          c.drawImage(IMG.perrito, (alto ? 0 : Math.floor(ahora / 130) % 4) * 34, 0, 34, 26, Math.round(x), 160, 34, 26);
        },
      });
    } else if (cual === 'tamalero') {
      const dur = 8000;
      son('tamal');
      this.extras.push({ frente: true, fin: t + dur, pinta(c, ahora) { c.drawImage(IMG.tamalero, (Math.floor(ahora / 160) % 2) * 78, 0, 78, 70, Math.round(-80 + (W + 160) * (ahora - t) / dur), 148, 78, 70); } });
      const g = h('div.globo.chico.pasa', '¡Tamaleees!');
      this.capa.append(g);
      setTimeout(() => g.remove(), dur - 600);
    } else {
      son('apagon');
      for (const v of [.4, .9, .15]) { this.luz = v; await espera(110); }
      const g = h('div.globo.chico', { style: this.en(this.C, 130) }, '¡Se fue la luz!');
      this.capa.append(g);
      await espera(2300);
      g.remove();
      for (const v of [.7, .2, 1]) { this.luz = v; await espera(110); }
      this.act.S.pose = null;
    }
  }
}

// Letra diminuta para los letreros de los atriles.
const LETRAS = Object.fromEntries(Object.entries({
  A: '0110 1001 1111 1001 1001', B: '1110 1001 1110 1001 1110', C: '0111 1000 1000 1000 0111', D: '1110 1001 1001 1001 1110', E: '1111 1000 1110 1000 1111',
  F: '1111 1000 1110 1000 1000', G: '0111 1000 1011 1001 0111', H: '1001 1001 1111 1001 1001', I: '111 010 010 010 111', J: '0011 0001 0001 1001 0110', K: '1001 1010 1100 1010 1001',
  L: '1000 1000 1000 1000 1111', M: '10001 11011 10101 10001 10001', N: '1001 1101 1011 1001 1001', O: '0110 1001 1001 1001 0110', P: '1110 1001 1110 1000 1000', Q: '0110 1001 1001 1010 0101',
  R: '1110 1001 1110 1010 1001', S: '0111 1000 0110 0001 1110', T: '11111 00100 00100 00100 00100', U: '1001 1001 1001 1001 0110', V: '10001 10001 01010 01010 00100', W: '10001 10001 10101 11011 10001',
  X: '1001 1001 0110 1001 1001', Y: '10001 01010 00100 00100 00100', Z: '1111 0001 0110 1000 1111', ' ': '00 00 00 00 00',
  0: '0110 1011 1101 1001 0110', 1: '010 110 010 010 111', 2: '1110 0001 0110 1000 1111', 3: '1110 0001 0110 0001 1110', 4: '1001 1001 1111 0001 0001', 5: '1111 1000 1110 0001 1110', 6: '0110 1000 1110 1001 0110', 7: '1111 0001 0010 0100 0100', 8: '0110 1001 0110 1001 0110', 9: '0110 1001 0111 0001 0110',
}).map(([k, v]) => { const b = v.split(' '); return [k, { b, w: b[0].length }]; }));

export { tope };
