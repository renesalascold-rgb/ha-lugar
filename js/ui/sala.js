// La sala del profesor: antesala con QR, juicio y acta final.
import { h, vaciar, plural, nombreArchivo, hoy } from '../util.js';
import { Juicio } from '../motor.js';
import { Anfitrion } from '../sesion.js';
import { enClaude } from '../red.js';
import { SITIO, PUBLICO } from '../config.js';
import { listar, muestras, jugables, guardarExp, buscar } from '../expedientes.js';
import { lee, guarda, borra } from '../almacen.js';
import { VistaJuicio } from './juicio.js';
import { retrato, boton, botonSonido, fichas, interruptor, ventana, confirma, aviso, qr, copia, descarga, LETRA, nivelTexto } from './piezas.js';
import { partesDe } from './jugar.js';
import { son } from '../sonido.js';

export const liga = (tipo, codigo) => (SITIO || location.origin + location.pathname) + `#${tipo}-${codigo}`;

export function sala({ exp: idExp, pendiente } = {}, ir) {
  const todos = [...listar(), ...muestras()].filter(e => jugables(e).length);
  const op = { exps: [], fojas: 10, segundos: 30, poderes: true, jurado: true, ...lee('sala-ajustes', {}) };
  if (idExp) op.exps = [idExp];
  op.exps = op.exps.filter(id => todos.some(e => e.id === id));
  if (!op.exps.length) op.exps = [todos[0].id];

  let red = { vivas: 0 }, vista = null, wake = null, antes = '';
  const el = h('div.pantalla');

  const opciones = { azar: Math.random };
  const juicio = pendiente ? Juicio.restaurar(pendiente.juicio, opciones) : new Juicio({ ...opciones, cfg: ajustes() });
  if (!pendiente) juicio.preguntas = reunir();

  const s = new Anfitrion({
    juicio, codigo: pendiente?.codigo,
    alCambiar: m => cambio(m),
    alReac: r => vista?.escena.reaccion(r),
    alEstado: c => { red = c; pintaSenal(); },
  });

  function ajustes() {
    const elegidos = op.exps.map(id => todos.find(e => e.id === id)).filter(Boolean), uno = elegidos[0];
    return { fojas: op.fojas, segundos: op.segundos, poderes: op.poderes, jurado: op.jurado, titulo: elegidos.map(e => e.titulo).join(' + ').slice(0, 90), materia: uno?.materia || '', partes: partesDe(uno?.materia) };
  }
  function reunir() {
    return op.exps.flatMap(id => jugables(todos.find(e => e.id === id)).map(p => ({ ...structuredClone(p), de: id })));
  }
  function aplica() { guarda('sala-ajustes', op); juicio.preguntas = reunir(); juicio.e.usadas = []; juicio.configurar(ajustes()); }

  // --- antesala -----------------------------------------------------------------------
  const senal = h('span.red');
  let avisado = null;
  function pintaSenal() {
    senal.textContent = red.error ? 'Sin conexión' : red.vivas ? 'En línea' : 'Conectando…';
    senal.className = 'red ' + (red.error ? 'mal' : red.vivas ? 'bien' : '');
    senal.title = red.error || (red.vivas ? plural(red.vivas, 'conexión activa', 'conexiones activas') : '');
    if (red.error && red.error !== avisado) aviso(red.error, 'mal');
    avisado = red.error;
  }

  // Las tres tarjetas se arman una vez; después solo se refresca lo que cambió.
  let cajas = null;
  function antesala() {
    if (!cajas) {
      cajas = { invita: h('section.tarjeta.invita'), duelo: h('section.tarjeta.duelo', { 'aria-live': 'polite' }), caso: h('section.tarjeta.ajustes') };
      cajas.todo = [h('header.barra', boton('Cerrar sala', cerrarSala, 'chico claro'), h('h1', 'Sala ', h('b', s.codigo)), senal, botonSonido()), h('main.antesala-host', cajas.invita, cajas.duelo, cajas.caso)];
      pintaInvita();
      pintaCaso();
    }
    pintaDuelo();
    pintaSenal();
    if (cajas.todo[0].parentNode !== el) vaciar(el, cajas.todo);
  }

  function pintaInvita() {
    const url = liga('sala', s.codigo);
    vaciar(cajas.invita,
      h('h2', 'Entren con su celular'),
      qr(url, 220),
      h('p.codigo', s.codigo),
      h('p.nota', enClaude() ? ['Dentro de Claude solo entran tus dispositivos y la gente que invites a este artefacto. Para un grupo, abre la sala en ', h('a', { href: PUBLICO, target: '_blank', rel: 'noopener' }, PUBLICO.replace(/^https:\/\/|\/$/g, '')), '.'] : ['Escaneen el QR, o abran ', h('b', (SITIO || location.host + location.pathname).replace(/^https?:\/\//, '').replace(/\/$/, '')), ' y escriban el código.']),
      boton('Copiar liga', () => copia(url, 'Liga copiada'), 'chico claro'));
  }

  function pintaDuelo() {
    const e = juicio.e;
    const asiento = l => {
      const p = e.lados[l], g = p && juicio.persona(p.id);
      return h('div.asiento', { class: l },
        h('small', e.cfg.partes[l === 'A' ? 0 : 1]),
        p ? retrato(p.pj, { alto: 104, voltea: l === 'B', pose: 'lista' }) : h('span.hueco', '?'),
        h('b', p?.nombre || 'Esperando…'), g?.ido ? h('em', 'sin señal') : null,
        p ? boton('Quitar', () => juicio.levantar(l), 'chico claro') : boton('Sentar a la máquina', () => juicio.sentarBot(l, 2), 'chico claro'));
    };
    const jurado = e.gente.filter(g => !juicio.ladoDe(g.id));
    vaciar(cajas.duelo,
      h('h2', 'En el estrado'),
      h('div.asientos', asiento('A'), h('button.vs', { type: 'button', title: 'Cambiar de lado', 'aria-label': 'Cambiar de lado', onclick: () => juicio.cambiarLados() }, 'VS'), asiento('B')),
      boton('Iniciar audiencia', () => { if (!juicio.iniciar()) aviso('Faltan litigantes o preguntas.', 'mal'); }, 'rosa grande', { disabled: !juicio.puedeIniciar() }),
      h('h3', `Jurado (${jurado.length})`),
      jurado.length ? h('div.gente', jurado.map(g => h('button', { type: 'button', class: g.ido ? 'ido' : '', onclick: () => menuPersona(g) }, retrato(g.pj, { alto: 30, cerca: true }), h('span', g.nombre), g.puntos ? h('i', g.puntos) : null)))
        : h('p.nota', 'Las dos primeras personas se sientan solas. Quien llegue después entra como jurado y contesta desde su celular.'));
  }

  function pintaCaso() {
    const cuantas = h('p.nota');
    const dice = () => { const n = juicio.preguntas.length; cuantas.textContent = n < op.fojas ? `Solo hay ${plural(n, 'pregunta', 'preguntas')}: al acabarse se repiten.` : `${plural(n, 'pregunta disponible', 'preguntas disponibles')}. Salen al azar; durante el juicio también puedes elegirlas.`; };
    const ya = () => { aplica(); dice(); };
    dice();
    vaciar(cajas.caso,
      h('h2', 'El caso'),
      h('div.exps', todos.map(x => h('label', h('input', { type: 'checkbox', checked: op.exps.includes(x.id), onchange: ev => {
        op.exps = ev.target.checked ? [...op.exps, x.id] : op.exps.filter(i => i !== x.id);
        if (!op.exps.length) { op.exps = [x.id]; ev.target.checked = true; aviso('Deja al menos un expediente.'); }
        ya();
      } }), h('span', x.titulo, h('small', `${x.materia || 'Sin materia'} · ${plural(jugables(x).length, 'pregunta', 'preguntas')}`))))),
      h('div.campo', h('span', 'Fojas'), fichas([[5, '5'], [8, '8'], [10, '10'], [15, '15'], [20, '20']], op.fojas, v => { op.fojas = v; ya(); }, 'Número de preguntas')),
      h('div.campo', h('span', 'Segundos por foja'), fichas([[20, '20'], [30, '30'], [45, '45'], [60, '60'], [90, '90']], op.segundos, v => { op.segundos = v; ya(); }, 'Segundos por pregunta')),
      interruptor('Power-ups', op.poderes, v => { op.poderes = v; ya(); }),
      interruptor('Jurado participa', op.jurado, v => { op.jurado = v; ya(); }),
      cuantas);
  }

  function menuPersona(g) {
    const v = ventana(g.nombre, h('div.menu',
      ['sala', 'sentencia'].includes(juicio.e.fase) ? ['A', 'B'].map((l, i) => boton(`Sentar como ${juicio.e.cfg.partes[i].toLowerCase()}`, () => { juicio.sentar(g.id, l); v.cerrar(); }, 'claro')) : null,
      boton('Sacar de la sala', () => { s.expulsar(g.id); v.cerrar(); }, 'peligro')), { clase: 'chica' });
  }

  async function cerrarSala() {
    if (juicio.e.gente.length && !(await confirma('¿Cerrar la sala?', 'Todos los que están conectados van a salir.', 'Cerrar la sala', { peligro: true }))) return;
    ir('panel');
  }

  // --- durante el juicio -----------------------------------------------------------------
  function cambio(motivo) {
    const e = juicio.e;
    if (motivo === 'gente' && e.gente.length > (s.cuantos || 0)) son('entra');
    s.cuantos = e.gente.length;
    if (e.fase === 'sala') {
      if (vista) { vista.cerrar(); vista = null; }
      return antesala();
    }
    if (!vista) {
      vista = new VistaJuicio({ papel: 'host', pie: controles });
      vista.alSentencia = acta;
      vaciar(el, vista.el);
    }
    vista.recHost = performance.now();
    vista.poner(juicio.publico(), !antes && !!pendiente);
    antes = e.fase;
  }

  function controles(e) {
    const fin = e.fase === 'fallo' && (e.A.hp <= 0 || e.B.hp <= 0 || e.foja >= e.cfg.fojas);
    if (e.fase === 'pregunta') {
      const j = e.gente.filter(g => !g.ido && g.id !== e.A.id && g.id !== e.B.id);
      return h('div.mando', h('div.quienes', ['A', 'B'].map(l => h('span', { class: e[l].listo ? 'ya' : '' }, e[l].nombre, e[l].listo ? ' ya contestó' : ' está pensando')), j.length && e.cfg.jurado ? h('span', `Jurado: ${j.filter(g => g.r).length} de ${j.length}`) : null),
        h('div.fila', e.pausa ? boton('Seguir', () => juicio.seguir(), 'oro chico') : boton('Pausa', () => juicio.pausar(), 'claro chico'), boton('Anular foja', () => anula(), 'claro chico')));
    }
    if (e.fase === 'fallo') {
      if (vista?.actuando) return null;
      return h('div.mando', h('div.fila', boton('Corregir respuesta', corrige, 'claro chico'), e.fallo.marca === 'anulada' ? null : boton('Anular foja', () => anula(), 'claro chico'), fin ? null : boton('Elegir la siguiente…', elegir, 'claro chico'), fin ? null : boton('Terminar ya', async () => { if (await confirma('¿Terminar la audiencia?', 'Gana quien tenga más credibilidad en este momento.', 'Dictar sentencia')) juicio.sentenciar(); }, 'claro chico')),
        boton(fin ? 'Dictar sentencia' : 'Siguiente foja', () => juicio.siguiente(), 'rosa grande'));
    }
    if (e.fase === 'sentencia' && !vista?.actuando) {
      const hayJurado = e.gente.some(g => !g.ido && g.id !== e.A.id && g.id !== e.B.id);
      return h('div.mando', h('div.fila', boton('Ver acta', () => verActa(), 'claro chico'), boton('Cerrar sala', cerrarSala, 'claro chico')),
        h('div.fila', boton('Otra audiencia', () => juicio.otra(), 'claro'), e.sentencia?.gana && hayJurado ? boton('El que gana se queda', () => juicio.otra({ ganaSigue: true }), 'rosa') : null));
    }
    return null;
  }

  /** Guarda en el expediente lo que se corrigió o se marcó durante el juicio. */
  function alBanco(cambios) {
    const p = juicio.preguntas[juicio.e.q.i], x = buscar(p.de);
    if (!x || x.muestra) return false;
    const orig = x.preguntas.find(z => z.id === p.id);
    if (!orig) return false;
    Object.assign(orig, cambios);
    return guardarExp(x);
  }

  function anula() {
    if (!juicio.anular()) return;
    aviso(alBanco({ revisar: true }) ? 'Foja anulada. Quedó marcada para revisar en tu expediente.' : 'Foja anulada.');
  }

  function corrige() {
    const e = juicio.publico();
    const v = ventana('¿Cuál es la correcta?', h('div.menu', h('p', e.q.txt), e.q.ops.map((o, i) => h('button.btn.claro', { type: 'button', class: i === e.fallo.c ? 'elegida' : '', onclick: () => {
      v.cerrar();
      if (i === e.fallo.c) return;
      juicio.corregir(i);
      aviso(alBanco({ correcta: juicio.preguntas[juicio.e.q.i].correcta, revisar: true }) ? 'Corregida aquí y en tu expediente. Revisa también la explicación.' : 'Corregida en este juicio. Los expedientes de muestra no se modifican: haz tu copia en el panel.');
    } }, h('b', LETRA[i] + '. '), o))));
  }

  function elegir() {
    const usadas = new Set(juicio.e.usadas);
    const v = ventana('Elegir la siguiente foja', h('div.lista-elegir', juicio.preguntas.map((p, i) => h('button', { type: 'button', class: usadas.has(i) ? 'usada' : '', onclick: () => { v.cerrar(); juicio.siguiente(i); } }, h('span', p.pregunta), h('small', [p.tema, nivelTexto(p.dificultad), usadas.has(i) ? 'ya salió' : ''].filter(Boolean).join(' · '))))));
  }

  // --- acta -----------------------------------------------------------------------------------
  const TXT = { 1: 'Bien', 0: 'Mal', '-1': 'No contestó' };
  function filasActa() {
    const e = juicio.e;
    return e.acta.map(a => ({ foja: a.foja, p: juicio.preguntas[a.i], A: TXT[a.A], B: TXT[a.B], jur: a.n ? `${Math.round(a.ok / a.n * 100)} %` : '', marca: a.marca || '' }));
  }

  function acta(e, zona) {
    const f = juicio.e.acta.filter(a => a.marca !== 'anulada').map(a => ({ a, mal: (a.A !== 1) + (a.B !== 1) + (a.n ? (1 - a.ok / a.n) * 2 : 0) })).sort((x, y) => y.mal - x.mal)[0];
    if (f && f.mal >= 1) zona.append(h('p.nota', h('b', 'La que más costó: '), juicio.preguntas[f.a.i].pregunta));
  }

  function verActa() {
    const e = juicio.e, f = filasActa();
    ventana('Acta de la audiencia', [
      h('div.tabla-acta', h('table', h('thead', h('tr', ['Foja', 'Pregunta', e.lados.A.nombre, e.lados.B.nombre, 'Jurado'].map(t => h('th', t)))),
        h('tbody', f.map(r => h('tr', h('td', r.foja), h('td', r.p.pregunta, r.marca ? h('em', ` (${r.marca})`) : null), h('td', r.A), h('td', r.B), h('td', r.jur || '—')))))),
      h('div.fila.fin', boton('Descargar acta', () => {
        const c = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const filas = [['Foja', 'Pregunta', 'Respuesta correcta', 'Fundamento', e.lados.A.nombre, e.lados.B.nombre, 'Aciertos del jurado', 'Nota'], ...f.map(r => [r.foja, r.p.pregunta, r.p.opciones[r.p.correcta], r.p.fundamento, r.A, r.B, r.jur, r.marca])];
        const puntos = e.gente.filter(g => g.puntos).sort((a, b) => b.puntos - a.puntos).map(g => [g.nombre, g.puntos, g.aciertos]);
        if (puntos.length) filas.push([], ['Jurado', 'Puntos', 'Aciertos'], ...puntos);
        descarga(`Acta-${nombreArchivo(s.codigo)}-${hoy()}.csv`, new Blob(['\ufeff' + filas.map(x => x.map(c).join(',')).join('\r\n')], { type: 'text/csv' }));
      }, 'rosa'))], { clase: 'ancha' });
  }

  const pinta = () => (juicio.e.fase === 'sala' ? antesala() : cambio('inicio'));
  return {
    el,
    alEntrar() {
      pinta();
      s.abrir().catch(e => { red = { vivas: 0, error: e.message }; pintaSenal(); });
      (enClaude() ? null : navigator.wakeLock)?.request?.('screen').then(w => { wake = w; }).catch(() => {});
    },
    cuida: () => juicio.e.gente.length > 0,
    salir() { vista?.cerrar(); s.cerrar(); borra('sala'); wake?.release?.(); },
  };
}
