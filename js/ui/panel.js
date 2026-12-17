// Panel del profesor: expedientes, editor, generador con IA y compartir.
import { h, vaciar, plural, nombreArchivo, tokensAprox, hoy } from '../util.js';
import { Canal, codigoNuevo, leerCodigo, enClaude } from '../red.js';
import * as X from '../expedientes.js';
import { armaPrompt, TIPOS, MATERIAS } from '../prompt.js';
import { hazZip, leeZip } from '../zip.js';
import { lee, guarda } from '../almacen.js';
import { boton, botonSonido, campo, fichas, interruptor, selector, ventana, confirma, aviso, qr, copia, descarga, LETRA, nivelTexto } from './piezas.js';
import { liga } from './sala.js';
import { son, ambienta } from '../sonido.js';

const barra = (titulo, atras, textoAtras = 'Volver') => h('header.barra', boton(textoAtras, atras, 'chico claro'), h('h1', titulo), botonSonido());

// --- lista de expedientes --------------------------------------------------------------
export function panel(_, ir) {
  ambienta(false);
  const archivo = h('input', { type: 'file', accept: '.zip,.json,application/zip,application/json', hidden: true, onchange: () => { if (archivo.files[0]) importa(archivo.files[0]); archivo.value = ''; } });
  const el = h('div.pantalla');

  async function importa(f) {
    try {
      const buf = await f.arrayBuffer(), b = new Uint8Array(buf, 0, 2);
      let textos;
      if (b[0] === 0x50 && b[1] === 0x4b) textos = [...(await leeZip(buf)).values()]; else textos = [new TextDecoder().decode(buf)];
      let n = 0, error;
      for (const t of textos) { try { X.copiar(X.deArchivo(JSON.parse(t)), X.deArchivo(JSON.parse(t)).titulo); n++; } catch (e) { error = e; } }
      if (!n) throw error || new Error('El zip no trae ningún expediente.');
      aviso(`${plural(n, 'expediente importado', 'expedientes importados')}.`, 'bien');
      pinta();
    } catch (e) { aviso(e instanceof SyntaxError ? 'Ese archivo está dañado o no es un expediente.' : e.message, 'mal'); }
  }

  function nuevo() {
    const x = X.expediente({ titulo: 'Expediente nuevo', materia: 'Derecho Constitucional' });
    X.guardarExp(x);
    ir('editar', { id: x.id, nuevo: true });
  }

  const tarjeta = x => {
    const n = X.jugables(x).length, rev = x.preguntas.filter(p => p.revisar).length;
    return h('article.folder', { class: x.muestra ? 'muestra' : '' },
      h('div.ceja', h('span', x.materia || 'Sin materia')),
      h('div.papel',
        h('h3', x.titulo),
        h('p', plural(n, 'pregunta lista', 'preguntas listas'), x.preguntas.length > n ? `, ${x.preguntas.length - n} fuera` : '', rev ? h('em', ` · ${rev} por revisar`) : null),
        h('div.fila', boton('Abrir sala', () => ir('sala', { exp: x.id }), 'rosa chico', { disabled: !n }), boton(x.muestra ? 'Ver' : 'Editar', () => ir('editar', { id: x.id }), 'claro chico'), boton('Compartir', () => ir('compartir', { id: x.id }), 'claro chico', { disabled: !x.preguntas.length }), boton('Más', () => mas(x), 'claro chico'))));
  };

  function mas(x) {
    const v = ventana(x.titulo, h('div.menu',
      boton('Practicar con este expediente', () => ir('practicar', { exp: x.id }), 'claro', { disabled: !X.jugables(x).length }),
      boton('Hacer una copia', () => { X.copiar(x); v.cerrar(); pinta(); aviso('Copia creada.', 'bien'); }, 'claro'),
      boton('Descargar zip', () => bajarZip(x), 'claro'),
      x.muestra ? null : boton('Eliminar', async () => { v.cerrar(); if (await confirma(`¿Eliminar «${x.titulo}»?`, `Se borran sus ${plural(x.preguntas.length, 'pregunta', 'preguntas')} de este dispositivo. No se puede deshacer.`, 'Eliminar expediente', { peligro: true })) { X.eliminarExp(x.id); pinta(); } }, 'peligro')), { clase: 'chica' });
  }

  function pinta() {
    const mios = X.listar();
    vaciar(el, barra('Mis expedientes', () => ir('inicio'), 'Inicio'), archivo,
      h('main.hoja.ancha',
        h('div.acciones', boton('Nuevo expediente', nuevo, 'rosa'), boton('Generar con IA', () => ir('generar', {}), 'oro'), boton('Importar zip', () => archivo.click(), 'claro'), boton('Recibir por código', () => ir('recibir', {}), 'claro')),
        mios.length ? h('div.folders', mios.map(tarjeta)) : h('div.vacio', h('h2', 'Todavía no tienes expedientes propios'), h('p', 'Empieza con uno nuevo, pídele las preguntas a una IA o haz una copia de los de muestra.')),
        mios.length ? h('p.nota', 'Se guardan en este navegador. Descarga el zip de vez en cuando para tener respaldo.') : null,
        h('h2', 'De muestra'),
        h('p.nota', 'Los artículos se cotejaron con los textos oficiales el 17 de diciembre de 2026, salvo los que dicen «por revisar». Ajusta los conceptos doctrinales a tu bibliografía: haz una copia y cámbialos.'),
        h('div.folders', X.muestras().map(tarjeta))));
  }
  pinta();
  return { el };
}

async function bajarZip(x) {
  const leeme = [`Expediente de ¡Ha lugar!: ${x.titulo}`, `Materia: ${x.materia || 'sin materia'}`, `Preguntas: ${x.preguntas.length}`, '',
    'Para usarlo: abre el juego, entra a «Soy profe», toca «Importar zip» y elige este archivo.', 'preguntas.csv es una copia para leer o imprimir desde una hoja de cálculo.'].join('\r\n');
  const z = hazZip([{ nombre: 'expediente.json', datos: JSON.stringify(X.aArchivo(x), null, 2) }, { nombre: 'preguntas.csv', datos: X.aCSV(x) }, { nombre: 'LEEME.txt', datos: '\ufeff' + leeme }]);
  if (await descarga(`${nombreArchivo(x.titulo)}.zip`, z)) aviso('Zip listo.', 'bien');
}

// --- editor ------------------------------------------------------------------------------
export function editar({ id, nuevo, filtro: f0 }, ir) {
  let x = X.buscar(id);
  if (!x) throw new Error('No encontré ese expediente.');
  const fijo = !!x.muestra;
  let filtro = f0 || 'todas', busca = '', abierta = null, demora;
  const el = h('div.pantalla'), lista = h('div.preguntas'), cuenta = h('p.nota');

  const guardaYa = () => { clearTimeout(demora); if (!fijo && !X.guardarExp(x)) aviso('No se pudo guardar: el navegador no tiene espacio o no da permiso. Descarga el zip.', 'mal'); };
  const cambio = () => { clearTimeout(demora); demora = setTimeout(guardaYa, 350); pintaCuenta(); };
  const pintaCuenta = () => { const n = X.jugables(x).length, r = x.preguntas.filter(p => p.revisar).length; cuenta.textContent = `${plural(n, 'lista', 'listas')} de ${x.preguntas.length}${r ? `, ${r} por revisar` : ''}.${fijo ? '' : ' Los cambios se guardan solos.'}`; };

  function renglon(p) {
    const f = X.faltas(p), a = X.avisos(p), art = h('article.pregunta', { class: (p.usar ? '' : 'fuera') + (f.length ? ' falta' : '') });
    const usar = h('input', { type: 'checkbox', checked: p.usar, disabled: fijo, 'aria-label': 'Usar esta pregunta' });
    usar.onchange = () => { p.usar = usar.checked; art.classList.toggle('fuera', !p.usar); cambio(); };
    art.append(
      h('label.usar', usar, h('i')),
      h('div.texto', h('b', p.pregunta || 'Pregunta sin texto'), h('p.buena', p.opciones[p.correcta] || 'Sin respuesta correcta'),
        h('small', [p.fundamento, p.tema, nivelTexto(p.dificultad)].filter(Boolean).join(' · ')),
        f.length || a.length ? h('div.marcas', f.map(t => h('span.mal', t)), a.map(t => h('span', t))) : null),
      fijo ? null : h('div.fila', p.revisar ? boton('Ya la revisé', () => { p.revisar = false; cambio(); art.replaceWith(renglon(p)); }, 'oro chico') : null, boton('Editar', () => { abierta = p.id; art.replaceWith(formulario(p)); }, 'claro chico')));
    return art;
  }

  function formulario(p) {
    const art = h('article.pregunta.abierta');
    const area = (v, filas, alCambiar, mas = {}) => h('textarea', { rows: filas, value: v, oninput: ev => { alCambiar(ev.target.value); cambio(); }, ...mas });
    while (p.opciones.length < 4) p.opciones.push('');
    const faltan = h('div.marcas');
    const revisa = () => vaciar(faltan, X.faltas(p).map(t => h('span.mal', t)));
    const ops = p.opciones.map((o, i) => h('div.opcion', h('label', { title: 'Marcar como correcta' }, h('input', { type: 'radio', name: 'c' + p.id, checked: p.correcta === i, onchange: () => { p.correcta = i; cambio(); revisa(); } }), h('i'), h('span', LETRA[i])),
      h('input', { value: o, maxlength: 160, 'aria-label': 'Opción ' + LETRA[i], placeholder: 'Opción ' + LETRA[i], oninput: ev => { p.opciones[i] = ev.target.value.trim(); cambio(); revisa(); } })));
    const cierra = () => {
      if (p.opciones.filter(Boolean).length >= 2) {                 // quita opciones vacías sin mover la correcta
        const buena = p.opciones[p.correcta];
        p.opciones = p.opciones.filter(Boolean);
        p.correcta = Math.max(0, p.opciones.indexOf(buena));
      }
      abierta = null;
      guardaYa();
      pintaCuenta();
      art.replaceWith(renglon(p));
    };
    revisa();
    art.append(
      campo('Pregunta', area(p.pregunta, 3, v => { p.pregunta = v.trim(); revisa(); }, { maxlength: 400 })),
      h('div.campo', h('span', 'Opciones (marca la correcta)'), ops),
      campo('Fundamento', h('input', { value: p.fundamento, maxlength: 160, placeholder: 'Art. 14, párr. 1, CPEUM', oninput: ev => { p.fundamento = ev.target.value.trim(); cambio(); } })),
      campo('Explicación', area(p.explicacion, 2, v => { p.explicacion = v.trim(); }, { maxlength: 400 })),
      h('div.par', campo('Tema', h('input', { value: p.tema, maxlength: 60, oninput: ev => { p.tema = ev.target.value.trim(); cambio(); } })),
        h('div.campo', h('span', 'Dificultad'), fichas([[1, 'Fácil'], [2, 'Media'], [3, 'Difícil']], p.dificultad, v => { p.dificultad = v; cambio(); }, 'Dificultad'))),
      faltan,
      h('div.fila', boton('Listo', cierra, 'rosa'), boton('Duplicar', () => { const n = X.pregunta({ ...structuredClone(p), id: null }); x.preguntas.splice(x.preguntas.indexOf(p) + 1, 0, n); cierra(); abierta = n.id; pintaLista(); cambio(); }, 'claro chico'),
        boton('Eliminar', async () => { if (!p.pregunta || await confirma('¿Eliminar esta pregunta?', p.pregunta, 'Eliminar pregunta', { peligro: true })) { x.preguntas = x.preguntas.filter(q => q !== p); abierta = null; cambio(); pintaLista(); } }, 'peligro chico')));
    return art;
  }

  function pintaLista() {
    const t = busca.toLowerCase();
    const v = x.preguntas.filter(p => (filtro === 'todas' || (filtro === 'revisar' ? p.revisar || X.faltas(p).length : filtro === 'fuera' ? !p.usar : p.dificultad === filtro)) && (!t || JSON.stringify([p.pregunta, p.opciones, p.tema, p.fundamento]).toLowerCase().includes(t)));
    vaciar(lista, v.length ? v.map(p => (p.id === abierta && !fijo ? formulario(p) : renglon(p))) : h('p.vacio', x.preguntas.length ? 'Ninguna pregunta coincide con el filtro.' : 'Aún no hay preguntas. Agrega una o pídeselas a una IA.'));
    pintaCuenta();
  }

  function agrega() {
    const p = X.pregunta({ opciones: ['', '', '', ''] });
    x.preguntas.unshift(p);
    filtro = 'todas';
    busca = '';
    abierta = p.id;
    pinta();
    lista.querySelector('textarea')?.focus();
  }

  function pinta() {
    vaciar(el, barra(fijo ? 'Expediente de muestra' : 'Editar expediente', () => ir('panel'), 'Expedientes'),
      h('main.hoja.ancha',
        fijo ? h('div.cabeza', h('h2', x.titulo), h('p', x.materia), h('p.nota', x.nota))
          : h('div.cabeza', h('div.par', campo('Título', h('input', { id: 'titulo', value: x.titulo, maxlength: 80, oninput: ev => { x.titulo = ev.target.value.trim() || 'Expediente sin título'; cambio(); } })),
            campo('Materia', h('input', { id: 'materia', value: x.materia, maxlength: 60, list: 'materias', oninput: ev => { x.materia = ev.target.value.trim(); cambio(); } }))), h('datalist#materias', MATERIAS.map(m => h('option', { value: m }))),
          campo('Autor o grupo (opcional)', h('input', { id: 'autor', value: x.autor, maxlength: 60, oninput: ev => { x.autor = ev.target.value.trim(); cambio(); } }))),
        h('div.acciones', fijo ? boton('Hacer mi copia para editar', () => ir('editar', { id: X.copiar(x, x.titulo).id }), 'rosa') : [boton('Agregar pregunta', agrega, 'rosa'), boton('Generar con IA', () => { guardaYa(); ir('generar', { id: x.id }); }, 'oro')],
          boton('Abrir sala', () => { guardaYa(); ir('sala', { exp: x.id }); }, 'claro', { disabled: !X.jugables(x).length }), boton('Practicar', () => { guardaYa(); ir('practicar', { exp: x.id }); }, 'claro', { disabled: !X.jugables(x).length })),
        h('div.filtros', h('input', { id: 'buscar', type: 'search', placeholder: 'Buscar en las preguntas', value: busca, 'aria-label': 'Buscar', oninput: ev => { busca = ev.target.value; pintaLista(); } }),
          selector([['todas', 'Todas'], ['revisar', 'Por revisar'], ['fuera', 'Fuera de juego'], [1, 'Fáciles'], [2, 'Medias'], [3, 'Difíciles']], filtro, v => { filtro = Number(v) || v; pintaLista(); }, { id: 'filtro', 'aria-label': 'Filtro' }),
          fijo ? null : boton('Usar todas', () => { x.preguntas.forEach(p => { p.usar = true; }); cambio(); pintaLista(); }, 'claro chico'), fijo ? null : boton('Quitar todas', () => { x.preguntas.forEach(p => { p.usar = false; }); cambio(); pintaLista(); }, 'claro chico')),
        cuenta, lista));
    pintaLista();
  }
  pinta();
  return { el, alEntrar() { if (nuevo) { const t = el.querySelector('#titulo'); t?.focus(); t?.select(); } }, salir: guardaYa };
}

// --- generar con IA --------------------------------------------------------------------------
export function generar({ id } = {}, ir) {
  const destino = id ? X.buscar(id) : null;
  const op = { materia: destino?.materia || 'Derecho Constitucional', tema: '', cantidad: 10, tipo: 'mixto', dificultad: 'mixta', humor: true, apuntes: '', ...(destino ? {} : lee('prompt', {})) };
  let revision = null, control = null;
  const el = h('div.pantalla');
  const atras = () => (destino ? ir('editar', { id }) : ir('panel'));
  const texto = h('pre.prompt', { tabindex: 0, 'aria-label': 'Prompt' }), tam = h('span.nota');
  const arma = () => armaPrompt({ ...op, evitar: destino ? destino.preguntas.slice(-40).map(p => p.pregunta) : [] });
  const cambia = (k, v) => { op[k] = v; guarda('prompt', { ...op, apuntes: '' }); refresca(); };
  const refresca = () => { const t = arma(); texto.textContent = t; tam.textContent = `Alrededor de ${tokensAprox(t)} tokens.`; };
  const respuesta = h('textarea', { id: 'respuesta', rows: 6, placeholder: 'Pega aquí la respuesta completa de la IA' });
  const directo = h('div');

  function revisa(txt) {
    let r;
    try { r = X.leerIA(txt); } catch (e) { aviso(e.message, 'mal'); respuesta.focus(); return; }
    const rep = X.repetidas(r.preguntas, destino?.preguntas || []);
    revision = { titulo: r.titulo || op.tema || op.materia, materia: r.materia || op.materia, items: r.preguntas.map((p, i) => ({ p, rep: rep[i], si: !rep[i] && !X.faltas(p).length })) };
    pintaRevision();
    scrollTo(0, 0);
  }

  function pintaRevision() {
    const r = revision, boton1 = boton('', agregar, 'rosa grande');
    const cuenta = () => { const n = r.items.filter(i => i.si).length; boton1.textContent = n ? `Agregar ${plural(n, 'pregunta', 'preguntas')}` : 'Elige al menos una'; boton1.disabled = !n; };
    const carta = it => {
      const { p } = it, f = X.faltas(p), a = X.avisos(p);
      const c = h('input', { type: 'checkbox', checked: it.si, onchange: () => { it.si = c.checked; art.classList.toggle('fuera', !it.si); cuenta(); } });
      const art = h('article.pregunta', { class: it.si ? '' : 'fuera' }, h('label.usar', c, h('i')),
        h('div.texto', h('b', p.pregunta), h('ul.ops-lista', p.opciones.map((o, i) => h('li', { class: i === p.correcta ? 'buena' : '' }, o))), p.explicacion ? h('p', p.explicacion) : null, h('small', [p.fundamento, p.tema, nivelTexto(p.dificultad)].filter(Boolean).join(' · ')),
          h('div.marcas', it.rep ? h('span.mal', 'Ya la tienes') : null, f.map(t => h('span.mal', t)), a.map(t => h('span', t)))));
      return art;
    };
    cuenta();
    vaciar(el, barra('Revisa las preguntas', () => { revision = null; pinta(); }, 'Regresar'), h('main.hoja.ancha',
      h('p', 'Una IA puede equivocarse con artículos, plazos y reformas. Coteja cada respuesta con la ley vigente antes de usarla en clase; después de agregarlas puedes corregirlas en el editor.'),
      h('div.preguntas', r.items.map(carta)), h('div.pegado', boton1)));
  }

  function agregar() {
    const nuevas = revision.items.filter(i => i.si).map(i => i.p);
    const x = destino || X.expediente({ titulo: revision.titulo, materia: revision.materia });
    x.preguntas = [...nuevas, ...x.preguntas];
    X.guardarExp(x);
    son('bien');
    aviso(`${plural(nuevas.length, 'pregunta agregada', 'preguntas agregadas')} a «${x.titulo}».`, 'bien');
    ir('editar', { id: x.id, filtro: nuevas.some(p => p.revisar) ? 'revisar' : 'todas' });
  }

  async function conClaude(sample, web) {
    control = new AbortController();
    const estado = h('p.conexion', 'Claude está leyendo el caso…');
    const b = boton('Detener', () => control.abort(), 'claro chico');
    vaciar(directo, estado, b);
    try {
      const r = await sample(arma(), { signal: control.signal, cache: false, ...(web ? { webSearch: true } : {}), onText: ({ text }) => { const n = (text.match(/"pregunta"\s*:/g) || []).length; estado.textContent = n ? `Escribiendo la pregunta ${n} de ${op.cantidad}…` : 'Claude está leyendo el caso…'; } });
      if (r.truncated) aviso('La respuesta salió cortada. Pide menos preguntas.', 'mal');
      revisa(r.text);
    } catch (e) {
      if (!control.signal.aborted) aviso(e.code === 'rate_limited' ? 'Llegaste a tu límite de uso por ahora. Puedes copiar el prompt y usarlo en otra IA.' : `Claude no pudo contestar (${e.message || e.code}).`, 'mal');
    }
    botonClaude();
  }

  async function botonClaude() {
    if (!enClaude()) return;
    const sample = await globalThis.claude.use('sample');
    if (!sample) return;
    let web = false;
    try { web = !!(await sample.limits()).webSearch; } catch { /* sin búsqueda */ }
    let usaWeb = web;
    vaciar(directo, h('div.fila', boton('Generar aquí con Claude', () => conClaude(sample, usaWeb), 'rosa')), web ? interruptor('Buscar en internet para cotejar artículos', usaWeb, v => { usaWeb = v; }, 'Tarda más y gasta más de tu uso.') : null);
  }

  function pinta() {
    vaciar(el, barra('Generar con IA', atras), h('main.hoja.ancha.generador',
      h('section',
        h('h2', '1. Qué quieres preguntar'),
        destino ? h('p.nota', `Se agregan a «${destino.titulo}» sin repetir las que ya tiene.`) : null,
        h('div.par', campo('Materia', h('input', { id: 'g-materia', value: op.materia, list: 'materias', maxlength: 60, oninput: ev => cambia('materia', ev.target.value.trim()) })), h('datalist#materias', MATERIAS.map(m => h('option', { value: m }))),
          campo('Tema', h('input', { id: 'g-tema', value: op.tema, maxlength: 200, placeholder: 'Artículos 14 y 16', oninput: ev => cambia('tema', ev.target.value.trim()) }))),
        h('div.campo', h('span', 'Cuántas'), fichas([[5, '5'], [10, '10'], [15, '15'], [20, '20'], [30, '30']], op.cantidad, v => cambia('cantidad', v), 'Cuántas preguntas')),
        h('div.campo', h('span', 'Tipo'), fichas([['mixto', 'Mezcla'], ['articulo', 'Artículos'], ['concepto', 'Conceptos'], ['caso', 'Casos']].filter(([k]) => TIPOS[k]), op.tipo, v => cambia('tipo', v), 'Tipo de pregunta')),
        h('div.campo', h('span', 'Dificultad'), fichas([['mixta', 'Mezcla'], [1, 'Fácil'], [2, 'Media'], [3, 'Difícil']], op.dificultad, v => cambia('dificultad', v), 'Dificultad')),
        interruptor('Con situaciones mexicanas chuscas', op.humor, v => cambia('humor', v)),
        campo('Tus apuntes o el texto del artículo (opcional)', h('textarea', { id: 'g-apuntes', rows: 4, value: op.apuntes, placeholder: 'Si pegas algo aquí, la IA pregunta solo sobre esto.', oninput: ev => cambia('apuntes', ev.target.value) }))),
      h('section',
        h('h2', '2. Pídeselas a la IA'),
        directo,
        h('p', enClaude() ? 'O copia el prompt y úsalo en otra IA:' : 'Copia el prompt y pégalo en la IA que uses:'),
        texto,
        h('div.fila', boton('Copiar prompt', () => copia(arma(), 'Prompt copiado'), 'oro'), tam),
        enClaude() ? null : h('p.nota', 'Abrir: ', [['Claude', 'https://claude.ai/new'], ['ChatGPT', 'https://chatgpt.com/'], ['Gemini', 'https://gemini.google.com/app']].flatMap(([n, u], i) => [i ? ', ' : '', h('a', { href: u, target: '_blank', rel: 'noopener' }, n)]))),
      h('section',
        h('h2', '3. Trae la respuesta'),
        respuesta,
        h('div.fila', boton('Revisar preguntas', () => revisa(respuesta.value), 'rosa')))));
    refresca();
    botonClaude();
  }
  pinta();
  return { el, salir: () => control?.abort() };
}

// --- compartir -----------------------------------------------------------------------------------
export function compartir({ id }, ir) {
  const x = X.buscar(id);
  if (!x) throw new Error('No encontré ese expediente.');
  const codigo = codigoNuevo(), url = liga('exp', codigo);
  const estado = h('p.conexion', 'Conectando…');
  let n = 0, red = { vivas: 0 };
  const dice = () => { estado.textContent = red.error ? red.error : n ? `Entregado a ${plural(n, 'persona', 'personas')}. Puedes seguir compartiendo.` : red.vivas ? 'Listo: esperando a quien lo reciba.' : 'Conectando…'; estado.classList.toggle('bien', n > 0); };
  const quienes = new Set();
  const canal = new Canal({
    nombre: 'exp:' + codigo, rol: 'h',
    alMensaje: ({ de, tipo }) => {
      if (tipo === 'pide') canal.enviar('exp', X.aArchivo(x));
      if (tipo === 'gracias' && !quienes.has(de)) { quienes.add(de); n++; son('bien'); dice(); }
    },
    alEstado: c => { red = c; dice(); },
  });
  const el = h('div.pantalla', barra('Compartir expediente', () => ir('panel'), 'Expedientes'), h('main.hoja.ancha',
    h('h2', x.titulo), h('p', `${x.materia} · ${plural(x.preguntas.length, 'pregunta', 'preguntas')}`),
    h('div.dos-col',
      h('section.tarjeta.invita', h('h3', 'Con QR o código'), qr(url, 230), h('p.codigo', codigo), estado,
        h('p.nota', enClaude() ? 'Dentro de Claude solo lo reciben tus dispositivos y la gente que invites a este artefacto.' : 'La otra persona lo escanea con la cámara, o entra a «Soy profe», «Recibir por código». Deja esta pantalla abierta hasta que se entregue.'),
        boton('Copiar liga', () => copia(url, 'Liga copiada'), 'claro chico')),
      h('section.tarjeta', h('h3', 'Con un archivo'), h('p', 'Descarga un zip y mándalo por correo, WhatsApp o memoria USB. Se abre con «Importar zip».'), h('ul.texto', h('li', 'expediente.json: lo que lee el juego'), h('li', 'preguntas.csv: para leerlo en una hoja de cálculo'), h('li', 'LEEME.txt: instrucciones')),
        boton('Descargar zip', () => bajarZip(x), 'rosa')))));
  return { el, alEntrar: () => canal.abrir().then(dice), salir: () => canal.cerrar() };
}

export function recibir({ codigo } = {}, ir) {
  const el = h('div.pantalla');
  let canal = null, reloj = null;
  const entrada = h('input', { id: 'r-codigo', placeholder: 'MOLE-2210', autocomplete: 'off', autocapitalize: 'characters', maxlength: 16 });

  function forma() {
    vaciar(el, barra('Recibir expediente', () => ir('panel'), 'Expedientes'), h('form.hoja.angosta', { onsubmit: ev => { ev.preventDefault(); const c = leerCodigo(entrada.value); if (c) busca(c); else aviso('El código es una palabra y cuatro números, como MOLE-2210.', 'mal'); } },
      campo('Código del expediente', entrada, 'Te lo da quien lo comparte; su pantalla debe seguir abierta.'), h('button.btn.rosa.grande', { type: 'submit' }, 'Recibir expediente')));
  }

  function busca(c) {
    const estado = h('p.conexion', 'Conectando…');
    vaciar(el, barra('Recibir expediente', () => ir('panel'), 'Cancelar'), h('main.hoja.angosta.centro-t', h('p.codigo', c), h('h2', 'Pidiendo el expediente'), estado, h('p.nota', 'La otra persona debe tener abierta su pantalla de compartir.')));
    canal = new Canal({
      nombre: 'exp:' + c, rol: 'p',
      alMensaje: ({ tipo, datos }) => {
        if (tipo !== 'exp') return;
        let x;
        try { x = X.deArchivo(datos); } catch (e) { estado.textContent = e.message; return; }
        clearInterval(reloj);
        canal.enviar('gracias', {});
        setTimeout(() => canal.cerrar(), 700);
        son('bien');
        muestra(x);
      },
      alEstado: s => { estado.textContent = s.error || (s.vivas ? 'Con conexión. Esperando la entrega…' : 'Conectando…'); },
    });
    canal.abrir().then(() => { const pide = () => canal.enviar('pide', {}); pide(); reloj = setInterval(pide, 2500); });
  }

  function muestra(x) {
    const raiz = x.origen || x.id, ya = X.listar().some(e => e.id === x.id || e.origen === raiz);
    vaciar(el, barra('Recibir expediente', () => ir('panel'), 'Expedientes'), h('main.hoja.angosta.centro-t',
      h('h2', x.titulo), h('p', [x.materia, plural(x.preguntas.length, 'pregunta', 'preguntas'), x.autor].filter(Boolean).join(' · ')),
      ya ? h('p.nota', 'Ya tienes un expediente con el mismo origen. Se guarda aparte para no pisar tus cambios.') : null,
      h('div.fila.centro-t', boton('Guardar en mis expedientes', () => { const n = X.copiar(x, x.titulo); aviso('Expediente guardado.', 'bien'); ir('editar', { id: n.id }); }, 'rosa'), boton('Descartar', () => ir('panel'), 'claro'))));
  }

  if (codigo) busca(codigo); else forma();
  return { el, alEntrar: () => entrada.isConnected && entrada.focus(), salir() { clearInterval(reloj); canal?.cerrar(); } };
}

export { hoy };
