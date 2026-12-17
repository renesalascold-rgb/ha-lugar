// La pantalla del juicio: escena, marcadores, pregunta, power-ups y explicación.
// La usan el profesor, los litigantes, el jurado y el modo práctica.
import { h, vaciar, espera, vibra, plural, elige } from '../util.js';
import { Escena, REACCIONES } from '../escena.js';
import { PODERES, ATAQUES } from '../motor.js';
import { son, ambienta, suave } from '../sonido.js';
import { iconoPoder, iconoOpcion, LETRA, boton, ventana, nivelTexto, retrato } from './piezas.js';

const TECLAS = { a: 0, b: 1, c: 2, d: 3, 1: 0, 2: 1, 3: 2, 4: 3 };

export class VistaJuicio {
  /**
   * papel: 'host' | 'juega'. fuente: lo que tiene responder/usar/lado/hace.
   * pie: función que dibuja los controles de abajo (los del profesor).
   */
  constructor({ papel, fuente, alSiguiente, alSalir, pie }) {
    Object.assign(this, { papel, fuente, alSiguiente, alSalir, pie, gn: null, foja: null });
    this.hud = h('div.hud');
    this.escena = new Escena({ ambiente: papel === 'host' || !!fuente?.local, hud: this.hud });
    this.mesa = h('div.mesa');
    this.abajo = h('div.controles');
    this.el = h('main.juicio', { class: papel }, this.escena.el, this.mesa, this.abajo);
    this.hp = { A: 100, B: 100 };
    this.escena.alGolpe = (l, hp) => { this.hp[l] = hp; this.vidas(); };
    this.reloj = setInterval(() => this.tic(), 100);
    this.tecla = e => this.alTeclear(e);
    addEventListener('keydown', this.tecla);
    this.mide = () => this.cabe();
    addEventListener('resize', this.mide);
    ambienta(true);
  }

  cerrar() {
    this.cerrada = true;
    clearInterval(this.reloj);
    removeEventListener('keydown', this.tecla);
    removeEventListener('resize', this.mide);
    this.escena.cerrar();
    ambienta(false);
  }

  lado() { return this.papel === 'host' ? null : this.fuente.lado(); }

  // --- llega un estado nuevo ---
  poner(e, primera = false) {
    const antes = this.e;
    this.e = e;
    const l = this.lado();
    this.el.classList.toggle('jurado', this.papel === 'juega' && !l);
    this.escena.poner({ A: e.A?.pj ?? null, B: e.B?.pj ?? null, partes: e.cfg.partes });
    const guionNuevo = e.gn !== this.gn && !primera;
    if (!guionNuevo || e.gvivo) { if (!this.actuando) this.hp = { A: e.A?.hp ?? 100, B: e.B?.hp ?? 100 }; }
    this.marcadores();
    if (guionNuevo) this.actua(e); else if (!this.actuando || e.fase !== antes?.fase) this.reposo(e);
    this.gn = e.gn;
    const cambioFase = !antes || antes.fase !== e.fase || antes.foja !== e.foja || primera;
    if (e.fase === 'pregunta') {
      if (cambioFase || this.foja !== e.foja) this.nuevaFoja(e); else this.refresca(e);
    } else if (e.fase === 'fallo') {
      if (cambioFase || guionNuevo) this.marca(e);
    } else if (e.fase !== antes?.fase || primera) {
      this.foja = null;
      vaciar(this.mesa, e.fase === 'vs' ? this.caratula(e) : null);
    }
    this.el.dataset.fase = e.fase;
    this.camara();
    this.controles();
    this.cabe();
  }

  /**
   * Que las cuatro opciones quepan sin deslizar: primero se encoge la escena, luego la letra.
   * En el celular parado, el hueco que quede abajo se le regresa a la escena.
   */
  cabe() {
    const c = this.el.classList, m = this.mesa, f = this.e?.fase, sobra = () => m.scrollHeight > m.clientHeight + 3;
    if (f === 'fallo') return;
    const clave = f === 'pregunta' ? [this.e.foja, innerWidth, innerHeight].join() : '';
    if (clave && clave === this.medida && !sobra()) return;            // ya estaba acomodada: que no brinque
    this.medida = clave;
    c.remove('baja', 'apretado', 'muy');
    this.el.style.removeProperty('--ae');
    if (!clave) return;
    for (const n of ['baja', 'apretado', 'muy']) { if (!sobra()) break; c.add(n); }
    if (!matchMedia('(max-width: 859px) and (orientation: portrait)').matches || !this.hoja) return;
    const fin = this.hoja.offsetTop + this.hoja.offsetHeight - (this.hoja.offsetParent === m ? 0 : m.offsetTop);
    const hueco = m.clientHeight - fin - 14;
    if (hueco > 16) this.el.style.setProperty('--ae', Math.round(Math.max(this.escena.el.clientHeight, Math.min(this.escena.el.clientHeight + hueco, innerHeight * .4))) + 'px');
  }

  /** En computadora la foja tapa media pantalla: la cámara se abre mientras hay pregunta. */
  camara() { this.escena.camara(!this.actuando && ['pregunta', 'fallo'].includes(this.e.fase) && matchMedia('(min-width: 860px) and (orientation: landscape) and (min-height: 521px)').matches); }

  controles() { vaciar(this.abajo, this.pie ? this.pie(this.e) : this.misControles()); }

  reposo(e) {
    for (const l of 'AB') {
      const p = e[l];
      this.escena.base(l, !p ? 'calma' : e.fase === 'pregunta' ? (p.listo ? 'lista' : 'piensa') : e.fase === 'sentencia' && e.sentencia?.gana ? (e.sentencia.gana === l ? 'gana' : 'pierde') : 'calma');
    }
  }

  async actua(e) {
    const gn = e.gn;
    if (e.gvivo) {                                          // power-up a media pregunta
      this.reposo(e);
      const u = e.guion[0];
      if (u.de !== this.lado() && ATAQUES.includes(u.poder) && this.lado()) vibra([40, 40, 90]);
      await this.escena.animar(e.guion);
      return;
    }
    this.actuando = gn;
    this.el.classList.add('actuando');
    this.camara();
    for (const l of 'AB') this.escena.base(l, 'calma');
    if (e.fase === 'vs') this.letreroVs(e);
    if (e.fase === 'fallo') await espera(this.papel === 'host' ? 900 : 650);
    await this.escena.animar(e.guion);
    if (this.actuando !== gn || this.cerrada) return;
    this.actuando = null;
    this.el.classList.remove('actuando');
    this.camara();
    this.hp = { A: this.e.A?.hp ?? 100, B: this.e.B?.hp ?? 100 };
    this.vidas();
    this.reposo(this.e);
    if (this.e.fase === 'fallo') {
      this.explica(this.e);
      this.controles();
      if (this.escena.ambiente && this.e.foja > 1 && Math.random() < .38) setTimeout(() => this.e.fase === 'fallo' && !this.actuando && this.escena.gag(), 1200);
    }
    if (this.e.fase === 'sentencia') this.sentencia(this.e);
  }

  // --- marcadores ---
  marcadores() {
    const e = this.e;
    const vida = l => {
      const p = e[l];
      if (!p) return h('div.vida.vacia', { class: l }, h('b', 'Lugar libre'));
      return h('div.vida', { class: l + (p.id === this.fuente?.yo?.id ? ' yo' : '') },
        h('div.quien', h('b', p.nombre), p.ido ? h('em', 'sin señal') : null,
          p.escudo ? iconoPoder('amparo', 24) : null, p.doble ? iconoPoder('chancla', 24) : null),
        h('div.tubo', h('i'), h('span')));
    };
    this.num = h('b.num');
    vaciar(this.hud, vida('A'), h('div.centro', e.foja ? h('span', `Foja ${e.foja}/${e.cfg.fojas}`) : null, this.num), vida('B'));
    this.vidas();
    this.tic();
  }

  vidas() {
    for (const l of 'AB') {
      const v = this.hud.querySelector('.vida.' + l + ' .tubo');
      if (!v) continue;
      const n = this.hp[l];
      v.querySelector('i').style.width = n + '%';
      v.querySelector('span').textContent = n;
      v.classList.toggle('baja', n <= 35);
      v.parentNode.setAttribute('aria-label', `Credibilidad: ${n} de 100`);
    }
  }

  // --- relojes ---
  quedan(k = this.lado()) {
    const e = this.e;
    if (!e?.q || e.fase !== 'pregunta') return 0;
    const base = k ? e[k].quedan : this.papel === 'host' ? Math.max(e.A.listo ? 0 : e.A.quedan, e.B.listo ? 0 : e.B.quedan, e.q.quedan > 4600 ? 0 : e.q.quedan) : e.q.quedan;
    return Math.max(0, base - (e.pausa ? 0 : this.hace()));
  }

  hace() { return this.papel === 'host' ? performance.now() - (this.recHost || 0) : this.fuente.hace(); }

  tic() {
    const e = this.e;
    if (!e || !this.num) return;
    if (e.fase !== 'pregunta') { this.num.textContent = ''; return; }
    const ms = this.quedan(), s = Math.ceil(ms / 1000);
    this.num.textContent = e.pausa ? 'PAUSA' : s;
    this.num.classList.toggle('urge', s <= 5 && !e.pausa);
    const tira = this.mesa.querySelector('.tira i');
    if (tira) tira.style.transform = `scaleX(${Math.min(1, ms / e.q.total)})`;
    if (s !== this.segundo && s <= 5 && s > 0 && !e.pausa && !this.contesto()) son('tic');
    if (s === 0 && this.segundo > 0 && !this.contesto()) son('tiempo');
    this.segundo = s;
    this.castigos();
  }

  contesto() {
    const e = this.e, l = this.lado();
    if (this.papel === 'host') return false;
    return this.elegida != null || (l ? e[l].listo : e.gente.some(g => g.id === this.fuente.yo.id && g.r));
  }

  puedo() {
    const e = this.e, l = this.lado();
    if (this.papel === 'host' || e.fase !== 'pregunta' || e.pausa || this.contesto() || this.quedan() <= 0) return false;
    return !(l && (this.cerradaPor() || this.copias > 0));
  }

  // --- pregunta ---
  nuevaFoja(e) {
    this.foja = e.foja;
    this.elegida = null;
    this.copias = 0;
    this.copiasVistas = false;
    this.inicio = performance.now() - (e.q.total - e.q.quedan > 1500 ? e.q.total - e.q.quedan : 0);
    const q = e.q;
    this.ops = q.ops.map((t, i) => h('button.op', { type: 'button', class: 'o' + i, onclick: () => this.responde(i) },
      h('span.marca', iconoOpcion(i, 32), h('b', LETRA[i])), h('span.txt', t), h('span.votos')));
    this.hoja = h('section.foja', { 'aria-live': 'polite' },
      h('div.ceja', h('span', q.tema || e.cfg.materia || 'Pregunta'), h('span.dif', nivelTexto(q.dif))),
      h('div.tira', h('i')),
      h('div.papel',
        h('p.pregunta', { class: q.txt.length > 150 ? 'larga' : '' }, q.txt),
        h('div.ops', { class: q.ops.some(o => o.length > 46) ? 'largas' : '' }, this.ops)),
      this.tapa = h('div.tapa'));
    vaciar(this.mesa, this.hoja);
    this.mesa.scrollTop = 0;
    suave(true);
    this.refresca(e);
  }

  refresca(e) {
    if (!this.hoja) return;
    const l = this.lado(), p = l && e[l];
    this.ops.forEach((b, i) => {
      const fuera = !!p?.elim?.includes(i);
      b.classList.toggle('fuera', fuera);
      b.classList.toggle('mia', this.elegida === i);
      b.disabled = this.papel === 'host' || fuera || this.elegida != null;
    });
    this.hoja.classList.toggle('contestada', this.contesto());
    if (p?.fx.copias && !this.copiasVistas) { this.copiasVistas = true; if (this.elegida == null) { this.copias = p.fx.copias; } }
    this.castigos();
  }

  cerradaPor() {
    const e = this.e, l = this.lado();
    if (!l || e.fase !== 'pregunta') return 0;
    return Math.max(0, (e[l].fx.ventanilla || 0) - (e.pausa ? 0 : this.hace()));
  }

  /** Lo que tapa la pregunta cuando el rival usa un power-up. */
  castigos() {
    const e = this.e, l = this.lado();
    if (!this.hoja || !l || e.fase !== 'pregunta') { if (this.hoja) { this.hoja.classList.remove('enchilada'); if (this.tapa?.childNodes.length) vaciar(this.tapa); this.modo = ''; } return; }
    const ms = this.cerradaPor(), salsa = (e[l].fx.salsa || 0) - (e.pausa ? 0 : this.hace());
    this.hoja.classList.toggle('enchilada', salsa > 0 && !this.contesto());
    const modo = this.contesto() ? '' : ms > 0 ? 'v' + Math.ceil(ms / 1000) : this.copias > 0 ? 'c' + this.copias : '';
    if (modo === this.modo) return;
    this.modo = modo;
    if (modo[0] === 'v') vaciar(this.tapa, h('div.ventanilla', h('b', 'VENTANILLA CERRADA'), h('span', `Vuelva mañana… o en ${modo.slice(1)} s`)));
    else if (modo[0] === 'c') {
      vaciar(this.tapa, h('div.tres', h('b', 'Faltan tres copias'), h('span', 'Séllalas para poder contestar'),
        h('div.hojas', [0, 1, 2].map(i => h('button', {
          type: 'button', class: i < 3 - this.copias ? 'sellada' : '', onclick: ev => { if (ev.currentTarget.classList.contains('sellada')) return; ev.currentTarget.classList.add('sellada'); son('sello'); vibra(25); this.copias--; this.modo = 'c' + this.copias; if (!this.copias) setTimeout(() => this.castigos(), 220); },
        }, 'SELLAR')))));
    } else vaciar(this.tapa);
  }

  responde(i) {
    if (!this.puedo() || this.ops[i].disabled) return;
    this.elegida = i;
    son('sello');
    vibra(30);
    this.fuente.responder(i, performance.now() - this.inicio);
    this.refresca(this.e);
    this.controles();
  }

  alTeclear(ev) {
    if (ev.target.closest?.('input,textarea,select,dialog') || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const k = TECLAS[ev.key.toLowerCase()];
    if (k != null && this.papel !== 'host' && this.e?.fase === 'pregunta') { ev.preventDefault(); this.responde(k); }
  }

  // --- respuesta correcta ---
  marca(e) {
    suave(false);
    if (!this.hoja || this.foja !== e.foja) this.nuevaFoja(e);
    const f = e.fallo, l = this.lado(), yo = this.papel === 'host' ? null : l ? f[l].op : this.elegida;
    this.hoja.classList.remove('enchilada', 'contestada');
    vaciar(this.tapa);
    this.modo = '';
    const n = f.jur.n;
    this.ops.forEach((b, i) => {
      b.disabled = true;
      b.classList.remove('fuera');
      b.classList.toggle('correcta', i === f.c);
      b.classList.toggle('mala', i !== f.c);
      b.classList.toggle('mia', i === yo);
      b.classList.toggle('elegida-rival', ['A', 'B'].some(x => f[x].op === i));
      const quien = ['A', 'B'].filter(x => f[x].op === i && f.marca !== 'anulada').map(x => h('i', { class: x }, e[x]?.nombre));
      vaciar(b.querySelector('.votos'), quien, n ? h('em', `${Math.round(f.jur.votos[i] / n * 100)} %`) : null);
    });
    if (yo != null && f.marca !== 'anulada') vibra(yo === f.c ? [30, 50, 30] : 220);
    this.hoja.classList.add('resuelta');
    this.hoja.querySelector('.porque')?.remove();
    if (!this.actuando) this.explica(e);
  }

  explica(e) {
    if (!this.hoja || e.fase !== 'fallo') return;
    const f = e.fallo, l = this.lado();
    const mio = this.papel === 'host' ? null : l ? f[l].ok : this.elegida == null ? null : this.elegida === f.c;
    this.hoja.querySelector('.porque')?.remove();
    const p = h('div.porque',
      f.marca === 'anulada' ? h('b.sello.gris', 'Anulada') : mio == null ? null : h('b.sello', { class: mio ? 'bien' : 'mal' }, mio ? 'Ha lugar' : 'No ha lugar'),
      h('div', f.marca === 'anulada' ? h('p', 'Se repuso el procedimiento: esta foja no contó para nadie.') : null,
        f.fund ? h('p.fund', f.fund) : null, f.exp ? h('p', f.exp) : null,
        f.jur.n ? h('p.jur', `Jurado: ${f.jur.ok} de ${f.jur.n} acertaron.`) : null));
    this.hoja.querySelector('.papel').append(p);
    this.hoja.classList.add('explicada');
    requestAnimationFrame(() => { this.mesa.scrollTop = this.mesa.scrollHeight; });        // que se lea la explicación completa
  }

  // --- controles del jugador ---
  misControles() {
    const e = this.e, l = this.lado();
    if (e.fase === 'pregunta') {
      if (l) return e.cfg.poderes ? this.poderes(e, l) : null;
      return this.contesto() ? this.reacciones() : h('p.nota', 'Eres jurado: contesta y gana puntos para subir al estrado.');
    }
    if (e.fase === 'fallo') {
      if (this.actuando) return null;
      if (this.alSiguiente) return boton(e.A.hp <= 0 || e.B.hp <= 0 || e.foja >= e.cfg.fojas ? 'Oír la sentencia' : 'Siguiente foja', this.alSiguiente, 'rosa grande');
      return l ? h('p.nota', 'Espera la siguiente foja…') : this.reacciones();
    }
    return null;
  }

  poderes(e, l) {
    const p = e[l], rival = e[l === 'A' ? 'B' : 'A'], cierra = this.contesto();
    if (!p.poderes.length) return h('p.nota', 'Sin power-ups. Gana uno cada dos aciertos seguidos.');
    return h('div.poderes', { class: cierra || p.usado ? 'ya' : '' }, p.poderes.map(k => {
      const no = cierra || p.usado || (ATAQUES.includes(k) && rival.listo) || (k === 'torta' && p.hp >= 100);
      return h('button.poder', { type: 'button', disabled: no, onclick: ev => { ev.currentTarget.parentNode.querySelectorAll('button').forEach(b => { b.disabled = true; }); this.fuente.usar(k); } },
        iconoPoder(k, 48), h('span', h('b', PODERES[k].nombre), h('small', PODERES[k].corto)));
    }));
  }

  reacciones() {
    return h('div.reacciones', { 'aria-label': 'Reacciones' }, REACCIONES.map((t, r) => h('button', { type: 'button', onclick: ev => { const b = ev.currentTarget; b.disabled = true; setTimeout(() => { b.disabled = false; }, 1600); this.fuente.reaccionar(r); } }, t)));
  }

  /** Debajo de la escena mientras se presentan las partes (celular). */
  caratula(e) {
    const l = this.lado(), mios = l && e.cfg.poderes ? e[l].poderes : [];
    return h('section.antesala', h('h2', e.cfg.titulo || 'Audiencia pública'), h('p', `${e.cfg.fojas} fojas, ${e.cfg.segundos} segundos cada una.`),
      mios.length ? h('div.lista-poderes', h('p.nota', 'Te tocaron estos power-ups:'), mios.map(k => h('div', iconoPoder(k, 48), h('div', h('b', PODERES[k].nombre), h('p', PODERES[k].corto + '.'))))) : null);
  }

  // --- portada del duelo y sentencia ---
  letreroVs(e) {
    const lado = l => h('div.lado', { class: l }, h('small', e.cfg.partes[l === 'A' ? 0 : 1]), h('b', e[l].nombre));
    const v = h('div.versus', lado('A'), h('em', 'VS'), lado('B'));
    this.escena.capa.append(v);
    setTimeout(() => v.remove(), 3600);
  }

  sentencia(e) {
    const s = e.sentencia, gana = s.gana && e[s.gana], pierde = s.gana && e[s.gana === 'A' ? 'B' : 'A'];
    const parte = l => e.cfg.partes[l === 'A' ? 0 : 1].toLowerCase();
    const jurado = e.gente.filter(g => g.id !== e.A.id && g.id !== e.B.id && g.puntos > 0).sort((a, b) => b.puntos - a.puntos).slice(0, 5);
    const l = this.lado();
    vaciar(this.mesa, h('section.sentencia',
      h('div.encabezado', h('small', 'Juzgado 1 de lo Chusco'), h('h1', gana ? `Gana ${gana.nombre}` : 'Empate técnico')),
      h('div.duo', ['A', 'B'].map(x => h('div', { class: x === s.gana ? 'gana' : '' }, retrato(e[x].pj, { pose: x === s.gana ? 'gana1' : s.gana ? 'pierde' : 'calma1', alto: 84, voltea: x === 'B' }), h('b', e[x].nombre), h('span', `${s[x].ok} de ${s.fojas} · ${s[x].hp} de credibilidad`)))),
      h('ol.resolutivos',
        gana ? [h('li', h('b', 'PRIMERO. '), `Ha lugar a lo que pide ${gana.nombre}, ${parte(s.gana)}.`), h('li', h('b', 'SEGUNDO. '), `Se condena a ${pierde.nombre} ${s.condena}.`)]
          : [h('li', h('b', 'PRIMERO. '), 'Las dos partes litigaron igual de bien.'), h('li', h('b', 'SEGUNDO. '), `Se condena a ambas ${s.condena}.`)],
        h('li', h('b', 'TERCERO. '), 'Notifíquese, cúmplase y vámonos a comer.')),
      jurado.length ? h('div.tabla', h('h3', 'Mejor jurado'), h('ol', jurado.map(g => h('li', { class: g.id === this.fuente?.yo?.id ? 'yo' : '' }, h('span', g.nombre), h('b', g.puntos))))) : null,
      h('div.extra'),
      this.papel === 'juega' && !this.fuente.local ? h('p.nota', l ? 'Espera a que el profesor abra otra audiencia.' : 'El profesor puede llamarte al estrado para la siguiente audiencia.') : null));
    this.alSentencia?.(e, this.mesa.querySelector('.extra'));
    this.controles();
  }
}

/** Lista de power-ups con su explicación «en serio». */
export function ayudaPoderes() {
  ventana('Power-ups', h('div.lista-poderes',
    h('p', 'Empiezas con dos y ganas otro cada dos aciertos seguidos. Se usa uno por foja, antes de contestar.'),
    Object.entries(PODERES).map(([k, p]) => h('div', iconoPoder(k, 48), h('div', h('b', p.nombre), h('p', p.corto + '.'), h('small', p.serio))))));
}

export { plural, elige };
