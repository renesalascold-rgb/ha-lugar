// Entrar a una sala con código, y practicar contra la máquina.
import { h, vaciar, plural, vibra } from '../util.js';
import { PERSONAJES } from '../escena.js';
import { Invitado, Practica } from '../sesion.js';
import { lee, guarda, leePestana, guardaPestana } from '../almacen.js';
import { enClaude } from '../red.js';
import { listar, muestras, jugables } from '../expedientes.js';
import { VistaJuicio } from './juicio.js';
import { retrato, boton, botonSonido, campo, selector, fichas, confirma, interruptor } from './piezas.js';
import { ajusta, ajustes, son } from '../sonido.js';

/** Nombre y litigante: los de esta pestaña o, si es nueva, los últimos que se usaron. */
const perfil = () => { let mio = {}; try { mio = JSON.parse(leePestana('perfil')) || {}; } catch { /* dañado */ } return { nombre: '', pj: 'zoila', ...lee('perfil', {}), ...mio }; };
const guardaPerfil = ({ nombre, pj }) => { guarda('perfil', { nombre, pj }); guardaPestana('perfil', JSON.stringify({ nombre, pj })); };

export function eligePersonaje(valor, alCambiar) {
  const g = h('div.personajes', { role: 'radiogroup', 'aria-label': 'Elige tu litigante' });
  const pinta = v => vaciar(g, PERSONAJES.map(p => h('button', {
    type: 'button', role: 'radio', 'aria-checked': String(p.id === v), title: p.lema, onclick: () => { pinta(p.id); alCambiar(p.id); g.querySelector('[aria-checked=true]').focus(); },
  }, retrato(p.id, { alto: 72, cerca: true, pose: p.id === v ? 'lista' : 'calma1' }), h('b', p.nombre.replace('Lic. ', '')))));
  pinta(valor);
  return g;
}

function cabecera(titulo, alSalir) {
  return h('header.barra', h('button.btn.chico.claro', { type: 'button', onclick: alSalir }, 'Salir'), h('h1', titulo), botonSonido());
}

// --- por internet ------------------------------------------------------------------
/** Sala en la que está esta pestaña, para volver sola si se recarga la página. */
export const dentroDe = () => leePestana('dentro');
const recuerda = c => guardaPestana('dentro', c);

export function unirse({ codigo, directo }, ir) {
  const yo = perfil();
  let s = null, vista = null, wake = null;
  const el = h('div.pantalla');
  const lema = h('p.lema', PERSONAJES.find(p => p.id === yo.pj)?.lema);
  const nombre = h('input', { id: 'alias', name: 'alias', maxlength: 18, value: yo.nombre, placeholder: 'Ana R.', autocomplete: 'nickname' });

  const formulario = h('form.hoja.angosta', {
    onsubmit: ev => {
      ev.preventDefault();
      yo.nombre = nombre.value.trim();
      if (!yo.nombre) { nombre.focus(); return; }
      guardaPerfil(yo);
      conecta();
    },
  },
  h('p.codigo', codigo),
  campo('Tu nombre o apodo', nombre, 'Lo verá toda la sala.'),
  h('div.campo', h('span', 'Tu litigante'), eligePersonaje(yo.pj, v => { yo.pj = v; lema.textContent = PERSONAJES.find(p => p.id === v).lema; }), lema),
  interruptor('Sonido en este aparato', ajustes.efectos, v => ajusta({ efectos: v, musica: v && ajustes.musica }), 'Apágalo si están todos en el mismo salón.'),
  h('button.btn.rosa.grande', { type: 'submit' }, 'Entrar al juicio'));

  async function conecta() {
    const estado = h('p.conexion', 'Conectando…');
    vaciar(el, cabecera('Sala ' + codigo, salir), h('main.hoja.angosta.centro-t', h('div.espera', retrato(yo.pj, { pose: 'piensa', alto: 120 })), h('h2', 'Buscando la sala'), estado,
      h('p.nota', 'Revisa que el código sea el mismo que ves en la pantalla del profesor y que su sala siga abierta.')));
    s = new Invitado({
      codigo, yo,
      alCambiar: (e, primera) => recibe(e, primera),
      alReac: r => vista?.escena.reaccion(r),
      alEstado: c => { estado.textContent = c.error || (c.vivas ? 'Con conexión. Tocando la puerta del juzgado…' : 'Sin conexión todavía. Reintentando…'); el.classList.toggle('sin-senal', !c.vivas && !!vista); },
      alFin: m => fin(m),
    });
    try { await s.abrir(); } catch (e) { estado.textContent = e.message; }
    (enClaude() ? null : navigator.wakeLock)?.request?.('screen').then(w => { wake = w; }).catch(() => {});
  }

  function recibe(e, primera) {
    if (!s.dentro()) return;
    if (!vista) {
      vista = new VistaJuicio({ papel: 'juega', fuente: s });
      vista.el.append(h('button.salir', { type: 'button', 'aria-label': 'Salir de la sala', onclick: () => salir() }, '×'));
      vaciar(el, vista.el, h('div.senal', 'Sin señal. Reconectando…'));
      recuerda(codigo);
      primera = true;
      son('entra');
    }
    const lado = s.lado();
    if (lado && lado !== s.antes && e.fase === 'sala') vibra([60, 40, 60]);
    s.antes = lado;
    vista.poner(e, primera);
    if (e.fase === 'sala') espera(e, lado);
  }

  function espera(e, lado) {
    const jurado = e.gente.filter(g => !g.ido && g.id !== e.A?.id && g.id !== e.B?.id).length;
    vaciar(vista.mesa, h('section.antesala',
      h('h2', lado ? `Estás en el estrado: ${e.cfg.partes[lado === 'A' ? 0 : 1].toLowerCase()}` : 'Eres parte del jurado'),
      h('p', lado ? 'Prepara tus argumentos. La audiencia empieza cuando el profesor lo indique.' : 'Vas a contestar las mismas preguntas. Con buenos puntos puedes subir al estrado.'),
      h('div.duo', ['A', 'B'].map(l => h('div', { class: l === lado ? 'gana' : '' }, e[l] ? retrato(e[l].pj, { alto: 84, voltea: l === 'B', pose: 'lista' }) : h('span.hueco', '?'), h('b', e[l]?.nombre || 'Lugar libre'), h('span', e.cfg.partes[l === 'A' ? 0 : 1])))),
      h('p.nota', e.cfg.titulo ? `Expediente: ${e.cfg.titulo}. ` : '', jurado ? plural(jurado, 'persona en el jurado.', 'personas en el jurado.') : '')));
  }

  function fin(m) {
    recuerda(null);
    vista?.cerrar();
    vista = null;
    vaciar(el, cabecera('Sala ' + codigo, () => ir('inicio')), h('main.hoja.angosta.centro-t', h('h2', m === 'fuera' ? 'El profesor te sacó de la sala' : 'La sala se cerró'), h('p', m === 'fuera' ? 'Si fue un error, vuelve a entrar con el código.' : 'Gracias por litigar. Nos vemos en la siguiente audiencia.'), boton('Volver al inicio', () => ir('inicio'), 'rosa')));
  }

  async function salir() {
    if (s && !s.cerrado && vista && !(await confirma('¿Salir de la sala?', 'Puedes volver a entrar con el mismo código.', 'Salir de la sala'))) return;
    recuerda(null);
    ir('inicio');
  }

  vaciar(el, cabecera('Entrar al juicio', () => ir('inicio')), formulario);
  return { el, alEntrar: () => { if (directo && yo.nombre) conecta(); else if (!yo.nombre) nombre.focus({ preventScroll: true }); }, salir() { vista?.cerrar(); s?.cerrar(); wake?.release?.(); } };
}

// --- practicar ------------------------------------------------------------------------
export function practicar({ exp: idExp } = {}, ir) {
  const yo = perfil(), todos = [...listar(), ...muestras()].filter(e => jugables(e).length);
  const op = { exp: todos[0]?.id, nivel: 2, fojas: 10, segundos: 30, ...lee('practica', {}) };
  if (idExp) op.exp = idExp;
  if (!todos.some(e => e.id === op.exp)) op.exp = todos[0].id;
  let s = null, vista = null;
  const el = h('div.pantalla');
  const lema = h('p.lema', PERSONAJES.find(p => p.id === yo.pj)?.lema);

  function formulario() {
    vaciar(el, cabecera('Practicar', () => ir('inicio')), h('main.hoja.angosta',
      campo('Expediente', selector(todos.map(e => [e.id, `${e.titulo} (${jugables(e).length})`]), op.exp, v => { op.exp = v; }, { id: 'expediente' })),
      h('div.campo', h('span', 'Tu litigante'), eligePersonaje(yo.pj, v => { yo.pj = v; lema.textContent = PERSONAJES.find(p => p.id === v).lema; }), lema),
      h('div.campo', h('span', 'Rival'), fichas([[1, 'Pasante'], [2, 'Litigante'], [3, 'Magistrada']], op.nivel, v => { op.nivel = v; }, 'Nivel del rival')),
      h('div.campo', h('span', 'Fojas'), fichas([[5, '5'], [10, '10'], [15, '15']], op.fojas, v => { op.fojas = v; }, 'Número de preguntas')),
      h('div.campo', h('span', 'Segundos por foja'), fichas([[20, '20'], [30, '30'], [45, '45'], [60, '60']], op.segundos, v => { op.segundos = v; }, 'Segundos por pregunta')),
      boton('Empezar audiencia', empieza, 'rosa grande')));
  }

  function empieza() {
    guarda('practica', op);
    guarda('perfil', { ...lee('perfil', {}), pj: yo.pj });
    const exp = todos.find(e => e.id === op.exp);
    s = new Practica({ preguntas: structuredClone(jugables(exp)), yo: { nombre: yo.nombre || 'Tú', pj: yo.pj }, nivel: op.nivel, cfg: { fojas: op.fojas, segundos: op.segundos, titulo: exp.titulo, materia: exp.materia, partes: partesDe(exp.materia) }, alCambiar: e => vista.poner(e) });
    vista = new VistaJuicio({ papel: 'juega', fuente: s, alSiguiente: () => s.siguiente() });
    vista.alSentencia = (e, zona) => {
      const malas = e.sentencia && s.juicio.e.acta.filter(a => a.A !== 1).map(a => s.juicio.preguntas[a.i]);
      zona.append(
        malas.length ? h('details.repaso', h('summary', `Repasa lo que fallaste (${malas.length})`), malas.map(p => h('div', h('p', h('b', p.pregunta)), h('p', `Respuesta: ${p.opciones[p.correcta]}`), h('small', p.fundamento)))) : h('p.nota', 'Audiencia perfecta: no fallaste ninguna.'),
        h('div.fila.centro-t', boton('Pedir la revancha', () => s.otra(op.nivel), 'rosa'), boton('Cambiar de caso', () => { vista.cerrar(); s.cerrar(); s = vista = null; formulario(); }, 'claro')));
    };
    vista.el.append(h('button.salir', { type: 'button', 'aria-label': 'Pausar o salir', onclick: async () => { s.pausar(); if (await confirma('Audiencia en pausa', '¿Quieres abandonar el juicio?', 'Abandonar', { peligro: true })) ir('inicio'); else s.seguir(); } }, '×'));
    vaciar(el, vista.el);
    s.abrir();
  }

  formulario();
  return { el, salir() { vista?.cerrar(); s?.cerrar(); } };
}

/** En penal las partes se llaman distinto. */
export const partesDe = materia => (/penal/i.test(materia || '') ? ['Fiscalía', 'Defensa'] : /amparo/i.test(materia || '') ? ['Parte quejosa', 'Autoridad responsable'] : ['Parte actora', 'Parte demandada']);
