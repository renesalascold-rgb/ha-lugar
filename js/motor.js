// El motor del juicio. No toca la pantalla ni la red: recibe acciones y cambia su estado.
// Lo corre quien hace de anfitrión (el profesor) o el propio celular en el modo práctica.
import { baraja, elige, tope } from './util.js';

export const PODERES = {
  amparo: {
    nombre: 'Amparo', corto: 'Frena el próximo golpe',
    serio: 'El juicio de amparo protege a las personas frente a actos de autoridad que violan derechos humanos (arts. 103 y 107 constitucionales).',
  },
  chancla: {
    nombre: 'La Chancla', corto: 'Tu siguiente acierto pega doble',
    serio: 'No tiene fundamento legal. Pero nadie la ha impugnado con éxito.',
  },
  torta: {
    nombre: 'Torta de tamal', corto: 'Recuperas 20 de credibilidad',
    serio: 'Litigar con el estómago vacío va contra los derechos humanos (criterio de la abuela, aislado pero obligatorio).',
  },
  ventanilla: {
    nombre: 'Vuelva mañana', corto: 'Le cierra la ventanilla al rival 5 segundos',
    serio: 'La justicia debe ser pronta, completa e imparcial (art. 17 constitucional). La ventanilla no siempre se entera.',
  },
  copias: {
    nombre: 'Tres copias', corto: 'El rival debe sellar 3 copias antes de contestar',
    serio: 'Con la demanda se entregan copias para correr traslado, es decir, para avisarle a la otra parte.',
  },
  juris: {
    nombre: 'Jurisprudencia', corto: 'Quita dos opciones incorrectas',
    serio: 'La jurisprudencia es el criterio de interpretación que los tribunales deben seguir (art. 94 constitucional).',
  },
  salsa: {
    nombre: 'Salsa macha', corto: 'Le enchila la pregunta al rival 5 segundos',
    serio: 'Sin comentarios. Pica.',
  },
  cafe: {
    nombre: 'Café de olla', corto: '10 segundos extra solo para ti',
    serio: 'En la vida real se llama prórroga, y hay que pedirla antes de que se venza el plazo.',
  },
};
export const ATAQUES = ['ventanilla', 'copias', 'salsa'];

export const REGLAS = {
  credibilidad: 100,
  // Golpes para un juicio de 10 fojas; con más o menos fojas se ajustan solos (ver `escala`).
  base: { 1: 11, 2: 13, 3: 16 },
  velocidad: 5,        // puntos extra por contestar rápido
  noHaLugar: 5,        // lo que pierdes por equivocarte
  rebeldia: 8,         // lo que pierdes por no contestar
  torta: 20,
  cafe: 10000,
  castigo: 5000,       // duración de ventanilla y salsa
  maxPoderes: 3,
  gracia: 1300,        // tolerancia para respuestas que venían en camino
};

const CONDENAS = [
  'a pagar las tortas de todo el grupo',
  'a sacar las copias del semestre, por ambos lados',
  'a traer guajolotas mañana a las siete',
  'a pasar en limpio los apuntes de todo el salón',
  'a hacer la fila de la ventanilla, con todo y fotocopia de la fotocopia',
  'a decir «con fundamento en» antes de cada frase, por tres días',
  'a invitar los tacos, con copia y sin repelar',
  'a cargar los libros de la jueza hasta el metro',
];

const CFG = { fojas: 10, segundos: 30, poderes: true, jurado: true, partes: ['Parte actora', 'Parte demandada'], titulo: '', materia: '' };

const clon = o => JSON.parse(JSON.stringify(o));
const escala = fojas => tope(10 / fojas, .55, 1.9);
const otro = l => (l === 'A' ? 'B' : 'A');

export class Juicio {
  constructor({ preguntas = [], cfg = {}, ahora = () => Date.now(), azar = Math.random, alCambiar = () => {} } = {}) {
    this.ahora = ahora;
    this.azar = azar;
    this.alCambiar = alCambiar;
    this.preguntas = preguntas;
    this.e = {
      v: 1, n: 0, fase: 'sala', pausa: null, cfg: { ...CFG, ...cfg }, gente: [], lados: { A: null, B: null },
      usadas: [], foja: 0, q: null, resp: {}, previo: null, fallo: null, guion: [], gn: 0, sentencia: null, acta: [], juicios: 0,
    };
  }

  static restaurar(datos, opciones) {
    const j = new Juicio({ ...opciones, preguntas: datos.preguntas });
    j.e = datos.e;
    if (j.e.q && !j.e.pausa) {               // al volver, la pregunta queda en pausa
      j.e.pausa = { en: datos.t };
    }
    return j;
  }

  guardar() { return { preguntas: this.preguntas, e: this.e, t: this.ahora() }; }

  cambio(motivo) { this.e.n++; this.alCambiar(motivo); }

  configurar(cfg) { Object.assign(this.e.cfg, cfg); this.cambio('cfg'); }

  cargar(preguntas) { this.preguntas = preguntas; this.e.usadas = []; this.cambio('preguntas'); }

  // --- gente ---------------------------------------------------------------
  persona(id) { return this.e.gente.find(g => g.id === id); }

  ladoDe(id) { return this.e.lados.A?.id === id ? 'A' : this.e.lados.B?.id === id ? 'B' : null; }

  entrar({ id, nombre, pj }) {
    if (!id) return null;
    nombre = String(nombre || '').replace(/\s+/g, ' ').trim().slice(0, 18) || 'Sin nombre';
    let g = this.persona(id);
    if (g) {
      const igual = g.nombre === nombre && g.pj === pj && !g.ido;
      Object.assign(g, { nombre, pj, visto: this.ahora(), ido: false });
      const l = this.ladoDe(id);
      if (l && this.e.fase === 'sala') Object.assign(this.e.lados[l], { nombre, pj });
      if (!igual) this.cambio('gente');
      return g;
    }
    if (this.e.gente.length >= 80) return null;
    g = { id, nombre, pj, puntos: 0, aciertos: 0, visto: this.ahora(), ido: false };
    this.e.gente.push(g);
    if (this.e.fase === 'sala') {
      const libre = !this.e.lados.A ? 'A' : !this.e.lados.B ? 'B' : null;
      if (libre) this.sentar(id, libre, false);
    }
    this.cambio('gente');
    return g;
  }

  vivo(id) { const g = this.persona(id); if (g) { g.visto = this.ahora(); if (g.ido) { g.ido = false; this.cambio('gente'); } } return !!g; }

  salir(id) { const g = this.persona(id); if (g && !g.ido) { g.ido = true; this.cambio('gente'); } }

  expulsar(id) {
    const l = this.ladoDe(id);
    if (l) this.e.lados[l] = null;
    this.e.gente = this.e.gente.filter(g => g.id !== id);
    if (l && ['pregunta', 'fallo', 'vs'].includes(this.e.fase)) { this.e.fase = 'sala'; this.e.q = null; this.e.pausa = null; }
    this.cambio('gente');
  }

  parte(datos) {
    return { hp: REGLAS.credibilidad, racha: 0, poderes: [], escudo: false, doble: false, usado: false, auxilio: false, fx: {}, elim: [], ...datos };
  }

  sentar(id, lado, avisa = true) {
    const g = this.persona(id);
    if (!g || !['sala', 'sentencia'].includes(this.e.fase)) return;
    const actual = this.ladoDe(id);
    if (actual) this.e.lados[actual] = null;
    this.e.lados[lado] = this.parte({ id: g.id, nombre: g.nombre, pj: g.pj });
    if (avisa) this.cambio('lados');
  }

  sentarBot(lado, nivel = 2, pj, nombre) {
    const nombres = { zoila: 'Zoila Defensa', aquiles: 'Aquiles Demando', armando: 'Armando Pleitos', clara: 'Clara Evidencia', maximo: 'Máximo Recurso', axel: 'Axel Olote' };
    const ocupado = this.e.lados[otro(lado)]?.pj;
    pj = pj || elige(Object.keys(nombres).filter(k => k !== ocupado), this.azar);
    this.e.lados[lado] = this.parte({ id: 'bot' + lado, nombre: nombre || nombres[pj], pj, bot: nivel });
    this.cambio('lados');
  }

  levantar(lado) { if (['sala', 'sentencia'].includes(this.e.fase)) { this.e.lados[lado] = null; this.cambio('lados'); } }

  cambiarLados() {
    if (this.e.fase !== 'sala') return;
    const { A, B } = this.e.lados;
    this.e.lados = { A: B, B: A };
    this.cambio('lados');
  }

  // --- juicio --------------------------------------------------------------
  puedeIniciar() { return !!(this.e.lados.A && this.e.lados.B && this.preguntas.length); }

  iniciar() {
    if (!this.puedeIniciar()) return false;
    const e = this.e;
    const iniciales = e.cfg.poderes ? baraja(Object.keys(PODERES), this.azar).slice(0, 2) : [];
    for (const l of 'AB') {
      const { id, nombre, pj, bot } = e.lados[l];
      e.lados[l] = this.parte({ id, nombre, pj, bot, poderes: [...iniciales] });
    }
    Object.assign(e, { fase: 'vs', foja: 0, q: null, resp: {}, fallo: null, previo: null, sentencia: null, acta: [], pausa: null });
    e.hasta = this.ahora() + 4200;
    e.juicios++;
    if (this.preguntas.length - e.usadas.length < 1) e.usadas = [];
    this.guion([{ a: 'vs' }]);
    this.cambio('vs');
    return true;
  }

  pendientes() { return this.preguntas.map((_, i) => i).filter(i => !this.e.usadas.includes(i)); }

  siguiente(elegida) {
    const e = this.e;
    if (!['vs', 'fallo'].includes(e.fase)) return;
    if (e.fase === 'fallo' && (e.lados.A.hp <= 0 || e.lados.B.hp <= 0 || e.foja >= e.cfg.fojas)) return this.sentenciar();
    let quedan = this.pendientes();
    if (!quedan.length) { e.usadas = []; quedan = this.pendientes(); }
    const i = elegida != null && this.preguntas[elegida] ? elegida : elige(quedan, this.azar);
    const p = this.preguntas[i];
    const t = this.ahora(), total = e.cfg.segundos * 1000;
    if (!e.usadas.includes(i)) e.usadas.push(i);
    e.foja++;
    e.q = { i, orden: baraja(p.opciones.map((_, k) => k), this.azar), t0: t, total, fin: { A: t + total, B: t + total, J: t + total }, corte: null };
    e.resp = {};
    e.fallo = null;
    e.previo = null;
    e.fase = 'pregunta';
    e.pausa = null;
    for (const l of 'AB') Object.assign(e.lados[l], { usado: false, fx: {}, elim: [] });
    for (const l of 'AB') if (e.lados[l].bot) this.planBot(l, p);
    this.cambio('pregunta');
  }

  correcta() { return this.e.q.orden.indexOf(this.preguntas[this.e.q.i].correcta); }

  planBot(l, p) {
    const b = this.e.lados[l], total = this.e.q.total, t = this.e.q.t0;
    const tino = tope([0, .45, .66, .86][b.bot] + [0, .08, 0, -.1][p.dificultad || 2], .1, .95);
    const rapido = [0, .62, .48, .34][b.bot];
    b.plan = {
      acierta: this.azar() < tino,
      t: t + total * tope(rapido + (this.azar() - .5) * .36, .14, .9),
      poder: this.e.cfg.poderes && b.poderes.length && this.azar() < .55 ? { t: t + 900 + this.azar() * 3500 } : null,
    };
  }

  turnoBot(l, t) {
    const e = this.e, b = e.lados[l], pl = b.plan;
    if (!pl || e.resp[b.id]) return;
    if (pl.poder && t >= pl.poder.t) {
      pl.poder = null;
      const opciones = b.poderes.filter(p => (p !== 'torta' || b.hp < 75) && (p !== 'cafe') && (!ATAQUES.includes(p) || !e.resp[e.lados[otro(l)].id]));
      if (opciones.length) {
        const p = elige(opciones, this.azar);
        if (p === 'juris') pl.acierta = pl.acierta || this.azar() < .6;
        this.usar(b.id, p);
      }
    }
    if (t >= pl.t) {
      const c = this.correcta();
      const malas = e.q.orden.map((_, k) => k).filter(k => k !== c && !b.elim.includes(k));
      this.responder(b.id, pl.acierta || !malas.length ? c : elige(malas, this.azar), t - e.q.t0);
    }
  }

  responder(id, op, ms) {
    const e = this.e, t = this.ahora();
    if (e.fase !== 'pregunta' || e.pausa || e.resp[id]) return !!e.resp[id];
    const l = this.ladoDe(id);
    if (!l && !(e.cfg.jurado && this.persona(id))) return false;
    if (!(op >= 0 && op < e.q.orden.length)) return false;
    const fin = l ? e.q.fin[l] : Math.min(e.q.fin.J, e.q.corte ?? Infinity);
    if (t > fin + REGLAS.gracia) return false;
    const real = t - e.q.t0;
    e.resp[id] = { op, ms: Math.round(tope(Number(ms) || real, Math.max(0, real - 2500), real)) };
    if (l) this.cerrarSiListos();
    this.cambio('respuesta');
    return true;
  }

  /** Cuando ya contestaron las dos partes, el jurado tiene unos segundos más. */
  cerrarSiListos() {
    const e = this.e, t = this.ahora();
    if (!e.resp[e.lados.A.id] || !e.resp[e.lados.B.id]) return;
    const faltan = this.jurado().some(g => !e.resp[g.id]);
    e.q.corte = Math.min(Math.max(e.q.fin.J, t + 700), t + (faltan ? 4500 : 700));
  }

  jurado() { return this.e.cfg.jurado ? this.e.gente.filter(g => !this.ladoDe(g.id) && !g.ido) : []; }

  usar(id, poder) {
    const e = this.e, l = this.ladoDe(id);
    if (!l || e.fase !== 'pregunta' || e.pausa) return false;
    const yo = e.lados[l], rival = e.lados[otro(l)], t = this.ahora();
    const k = yo.poderes.indexOf(poder);
    if (k < 0 || yo.usado || e.resp[yo.id]) return false;
    if (ATAQUES.includes(poder) && e.resp[rival.id]) return false;
    if (poder === 'torta' && yo.hp >= REGLAS.credibilidad) return false;
    yo.poderes.splice(k, 1);
    yo.usado = true;
    if (poder === 'amparo') yo.escudo = true;
    if (poder === 'chancla') yo.doble = true;
    if (poder === 'torta') yo.hp = Math.min(REGLAS.credibilidad, yo.hp + REGLAS.torta);
    if (poder === 'cafe') e.q.fin[l] += REGLAS.cafe;
    if (poder === 'ventanilla') rival.fx.ventanilla = t + REGLAS.castigo;
    if (poder === 'salsa') rival.fx.salsa = t + REGLAS.castigo;
    if (poder === 'copias') rival.fx.copias = 3;
    if (ATAQUES.includes(poder) && rival.plan) rival.plan.t += 3500 + this.azar() * 1500;
    if (poder === 'juris') {
      const c = this.correcta();
      yo.elim = baraja(e.q.orden.map((_, n) => n).filter(n => n !== c), this.azar).slice(0, Math.max(0, e.q.orden.length - 2));
    }
    this.guion([{ a: 'usa', de: l, poder, hp: yo.hp }], true);
    this.cambio('poder');
    return true;
  }

  guion(pasos, vivo = false) { this.e.guion = pasos; this.e.gn++; this.e.gvivo = vivo; }

  regalar(l, motivo, pasos) {
    const p = this.e.lados[l];
    if (!this.e.cfg.poderes || p.poderes.length >= REGLAS.maxPoderes) return;
    const nuevo = elige(Object.keys(PODERES).filter(k => !p.poderes.includes(k)), this.azar);
    p.poderes.push(nuevo);
    pasos.push({ a: motivo, de: l, poder: nuevo });
  }

  resolver(marca = null) {
    const e = this.e, p = this.preguntas[e.q.i], c = this.correcta();
    if (!e.previo) e.previo = clon({ lados: e.lados, gente: e.gente });
    const A = e.lados.A, B = e.lados.B, pasos = [];
    const r = {};
    for (const l of 'AB') {
      const x = e.resp[e.lados[l].id];
      r[l] = { op: x ? x.op : null, ms: x ? x.ms : null, ok: !!x && x.op === c, dano: 0 };
    }
    const orden = ['A', 'B'].sort((a, b) => (r[b].ok - r[a].ok) || ((r[a].ms ?? 1e9) - (r[b].ms ?? 1e9)));
    for (const l of orden) {
      const yo = e.lados[l], rival = e.lados[otro(l)];
      if (yo.hp <= 0) continue;
      if (r[l].ok) {
        yo.racha++;
        const vel = tope(1 - r[l].ms / e.q.total, 0, 1);
        let dano = Math.round(((REGLAS.base[p.dificultad] || 13) + REGLAS.velocidad * vel + Math.min(yo.racha - 1, 3) * 1.5) * escala(e.cfg.fojas));
        const doble = yo.doble, frenado = rival.escudo;
        if (doble) { dano *= 2; yo.doble = false; }
        if (frenado) { dano = 0; rival.escudo = false; }
        rival.hp = Math.max(0, rival.hp - dano);
        r[l].dano = dano;
        pasos.push({ a: 'ataque', de: l, dano, doble, frenado, racha: yo.racha, hp: rival.hp, fund: p.fundamento });
      } else {
        yo.racha = 0;
        const callado = r[l].op == null;
        const pierde = Math.round((callado ? REGLAS.rebeldia : REGLAS.noHaLugar) * Math.min(1.3, escala(e.cfg.fojas)));
        yo.hp = Math.max(0, yo.hp - pierde);
        r[l].dano = -pierde;
        pasos.push({ a: callado ? 'rebeldia' : 'nohalugar', de: l, dano: pierde, hp: yo.hp });
      }
    }
    for (const l of 'AB') {
      const yo = e.lados[l];
      if (yo.hp <= 0) pasos.push({ a: 'ko', de: l });
      else if (A.hp > 0 && B.hp > 0) {
        if (r[l].ok && yo.racha % 2 === 0) this.regalar(l, 'premio', pasos);
        if (yo.hp <= 35 && !yo.auxilio) { yo.auxilio = true; this.regalar(l, 'suplencia', pasos); }
      }
    }
    // jurado
    const votos = e.q.orden.map(() => 0);
    let n = 0, ok = 0;
    for (const g of e.gente) {
      const x = e.resp[g.id];
      if (!x || this.ladoDe(g.id)) continue;
      n++; votos[x.op]++;
      if (x.op === c) { ok++; g.aciertos++; g.puntos += 100 + Math.round(50 * tope(1 - x.ms / e.q.total, 0, 1)); }
    }
    e.fallo = { c, A: r.A, B: r.B, jur: { n, ok, votos }, marca };
    const renglon = { i: e.q.i, foja: e.foja, A: r.A.ok ? 1 : r.A.op == null ? -1 : 0, B: r.B.ok ? 1 : r.B.op == null ? -1 : 0, n, ok, marca };
    if (e.acta.at(-1)?.foja === e.foja) e.acta[e.acta.length - 1] = renglon; else e.acta.push(renglon);
    e.fase = 'fallo';
    e.pausa = null;
    this.guion(pasos);
    this.cambio('fallo');
  }

  regresar() {
    const e = this.e;
    const previo = clon(e.previo);
    for (const l of 'AB') e.lados[l] = previo.lados[l];
    for (const g of previo.gente) { const x = this.persona(g.id); if (x) { x.puntos = g.puntos; x.aciertos = g.aciertos; } }
  }

  /** El profesor cambia cuál era la opción correcta y se vuelve a resolver la foja. */
  corregir(opVista) {
    const e = this.e;
    if (e.fase !== 'fallo' || !e.previo || !(opVista >= 0 && opVista < e.q.orden.length)) return false;
    this.regresar();
    this.preguntas[e.q.i].correcta = e.q.orden[opVista];
    this.resolver('corregida');
    return true;
  }

  /** Reposición del procedimiento: la pregunta no cuenta para nadie. */
  anular() {
    const e = this.e;
    if (e.fase === 'pregunta') { e.resp = {}; if (!e.previo) e.previo = clon({ lados: e.lados, gente: e.gente }); }
    else if (e.fase !== 'fallo' || !e.previo) return false;
    this.regresar();
    for (const l of 'AB') Object.assign(e.lados[l], { fx: {}, elim: [] });
    const c = this.correcta(), nadie = () => ({ op: null, ms: null, ok: false, dano: 0 });
    e.fallo = { c, A: nadie(), B: nadie(), jur: { n: 0, ok: 0, votos: e.q.orden.map(() => 0) }, marca: 'anulada' };
    const renglon = { i: e.q.i, foja: e.foja, A: -1, B: -1, n: 0, ok: 0, marca: 'anulada' };
    if (e.acta.at(-1)?.foja === e.foja) e.acta[e.acta.length - 1] = renglon; else e.acta.push(renglon);
    e.fase = 'fallo';
    e.pausa = null;
    this.guion([{ a: 'anulada' }]);
    this.cambio('fallo');
    return true;
  }

  pausar() {
    const e = this.e;
    if (e.fase !== 'pregunta' || e.pausa) return;
    e.pausa = { en: this.ahora() };
    this.cambio('pausa');
  }

  seguir() {
    const e = this.e;
    if (!e.pausa) return;
    const d = this.ahora() - e.pausa.en;
    e.q.t0 += d;
    for (const k of ['A', 'B', 'J']) e.q.fin[k] += d;
    if (e.q.corte) e.q.corte += d;
    for (const l of 'AB') {
      const p = e.lados[l];
      for (const f of ['ventanilla', 'salsa']) if (p.fx[f]) p.fx[f] += d;
      if (p.plan) { p.plan.t += d; if (p.plan.poder) p.plan.poder.t += d; }
    }
    e.pausa = null;
    this.cambio('sigue');
  }

  sentenciar() {
    const e = this.e, { A, B } = e.lados;
    if (!A || !B) return;
    const gana = A.hp === B.hp ? null : A.hp > B.hp ? 'A' : 'B';
    const validas = e.acta.filter(x => x.marca !== 'anulada');
    e.sentencia = {
      gana, motivo: A.hp <= 0 || B.hp <= 0 ? 'ko' : gana ? 'puntos' : 'empate',
      condena: elige(CONDENAS, this.azar),
      A: { hp: A.hp, ok: validas.filter(x => x.A === 1).length }, B: { hp: B.hp, ok: validas.filter(x => x.B === 1).length },
      fojas: validas.length,
    };
    e.fase = 'sentencia';
    e.q = null;
    e.pausa = null;
    this.guion([{ a: 'sentencia', gana }]);
    this.cambio('sentencia');
  }

  /** Regresa a la sala. Con `ganaSigue`, quien ganó se queda y sube el mejor del jurado. */
  otra({ ganaSigue = false } = {}) {
    const e = this.e;
    if (e.fase !== 'sentencia') return;
    const gana = e.sentencia?.gana;
    e.fase = 'sala';
    e.foja = 0;
    if (ganaSigue && gana) {
      const pierde = otro(gana), reta = this.jurado().sort((a, b) => b.puntos - a.puntos)[0];
      if (reta) { e.lados[pierde] = null; this.sentar(reta.id, pierde, false); reta.puntos = 0; }
    }
    for (const l of 'AB') if (e.lados[l]) { const { id, nombre, pj, bot } = e.lados[l]; e.lados[l] = this.parte({ id, nombre, pj, bot }); }
    e.sentencia = null;
    this.cambio('sala');
  }

  /** Reloj: llamarlo unas 5 veces por segundo. */
  tic() {
    const e = this.e, t = this.ahora();
    if (e.fase === 'vs' && t >= e.hasta) return this.siguiente();
    if (e.fase !== 'pregunta' || e.pausa) return;
    for (const l of 'AB') { if (e.lados[l].bot) this.turnoBot(l, t); if (e.fase !== 'pregunta') return; }
    if (e.q.corte != null) { if (t >= e.q.corte) this.resolver(); return; }
    const faltaA = !e.resp[e.lados.A.id], faltaB = !e.resp[e.lados.B.id];
    const humano = [e.lados.A, e.lados.B].some(p => !p.bot && !e.resp[p.id]);
    const limite = Math.max(faltaA ? e.q.fin.A : 0, faltaB ? e.q.fin.B : 0) + (humano ? REGLAS.gracia : 0);
    if (t >= limite) this.resolver();
  }

  // --- lo que ven los demás (sin la respuesta correcta hasta el fallo) -------
  publico() {
    const e = this.e, t = e.pausa ? e.pausa.en : this.ahora();
    const lado = l => {
      const p = e.lados[l];
      if (!p) return null;
      const fx = {};
      if (e.fase === 'pregunta') {
        for (const f of ['ventanilla', 'salsa']) if (p.fx[f] > t) fx[f] = p.fx[f] - t;
        if (p.fx.copias) fx.copias = p.fx.copias;
      }
      return {
        id: p.id, nombre: p.nombre, pj: p.pj, hp: p.hp, racha: p.racha, poderes: p.poderes, escudo: p.escudo, doble: p.doble,
        usado: p.usado, bot: !!p.bot, listo: !!e.resp[p.id], fx, elim: p.elim,
        quedan: e.q ? Math.max(0, e.q.fin[l] - t) : 0, ido: !p.bot && !!this.persona(p.id)?.ido,
      };
    };
    const s = {
      v: 1, n: e.n, fase: e.fase, pausa: !!e.pausa, foja: e.foja,
      cfg: { fojas: e.cfg.fojas, segundos: e.cfg.segundos, partes: e.cfg.partes, titulo: e.cfg.titulo, materia: e.cfg.materia, poderes: e.cfg.poderes, jurado: e.cfg.jurado },
      A: lado('A'), B: lado('B'),
      gente: e.gente.map(g => ({ id: g.id, nombre: g.nombre, pj: g.pj, puntos: g.puntos, ido: g.ido ? 1 : 0, r: e.resp[g.id] ? 1 : 0 })),
      guion: e.guion, gn: e.gn, gvivo: e.gvivo,
    };
    if (e.q) {
      const p = this.preguntas[e.q.i];
      s.q = { txt: p.pregunta, ops: e.q.orden.map(k => p.opciones[k]), tema: p.tema || '', dif: p.dificultad || 2, total: e.q.total,
        quedan: Math.max(0, Math.min(e.q.corte ?? Infinity, e.q.fin.J) - t) };
      if (e.fallo) s.fallo = { ...e.fallo, fund: p.fundamento || '', exp: p.explicacion || '' };
    }
    if (e.sentencia) s.sentencia = e.sentencia;
    return s;
  }
}
