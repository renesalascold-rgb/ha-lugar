// Portada.
import { h, espera, elige, baraja } from '../util.js';
import { Escena, PERSONAJES } from '../escena.js';
import { leerCodigo, enClaude } from '../red.js';
import { salaPendiente } from '../sesion.js';
import { borra, ocupado } from '../almacen.js';
import { boton, botonSonido, aviso, ventana } from './piezas.js';
import { ayudaPoderes } from './juicio.js';

export function inicio(_, ir) {
  const escena = new Escena({ ambiente: true });
  const codigo = h('input', { id: 'codigo', name: 'codigo', placeholder: 'TAMAL-4821', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', maxlength: 16, 'aria-label': 'Código de la sala' });
  const entrar = h('form.entrar', {
    onsubmit: ev => {
      ev.preventDefault();
      const c = leerCodigo(codigo.value);
      if (c) ir('unirse', { codigo: c }); else { aviso('El código es una palabra y cuatro números, como TAMAL-4821.', 'mal'); codigo.focus(); }
    },
  }, h('label', { for: 'codigo' }, 'Entrar con código'), h('div', codigo, h('button.btn.oro', { type: 'submit' }, 'Entrar')));

  // Sala que se quedó abierta. Si sigue viva en otra pestaña, se ofrece entrar a jugar desde aquí.
  const pendiente = salaPendiente();
  const avisoSala = pendiente ? h('div.pendiente', { hidden: true }) : null;
  if (pendiente) {
    ocupado('sala:' + pendiente.codigo).then(viva => {
      avisoSala.append(...(viva
        ? [h('span', `Tu sala ${pendiente.codigo} está abierta en otra pestaña.`), boton('Entrar a jugar', () => ir('unirse', { codigo: pendiente.codigo }), 'oro chico')]
        : [h('span', `Dejaste abierta la sala ${pendiente.codigo}.`), boton('Volver a la sala', () => ir('sala', { pendiente }), 'oro chico'), boton('Cerrarla', () => { borra('sala'); avisoSala.remove(); }, 'claro chico')]));
      avisoSala.hidden = false;
    });
  }
  const el = h('main.inicio',
    h('div.portada', escena.el, h('div.logo', h('h1', '¡Ha lugar!'), h('p', 'Duelo de preguntas en el juzgado'))),
    h('div.puertas',
      avisoSala,
      entrar,
      h('div.dos',
        h('button.puerta.profe', { type: 'button', onclick: () => ir('panel') }, h('b', 'Soy profe'), h('span', 'Arma preguntas y abre una sala')),
        h('button.puerta.solo', { type: 'button', onclick: () => ir('practicar') }, h('b', 'Practicar'), h('span', 'Tú contra la máquina'))),
      h('div.fila.pies', boton('Cómo se juega', () => comoSeJuega(), 'claro chico'), boton('Power-ups', () => ayudaPoderes(), 'claro chico'), botonSonido(), enClaude() ? h('claude-share') : null)));

  let vivo = true;
  (async function muestra() {                       // pleito de muestra en la portada
    while (vivo) {
      const [a, b] = baraja(PERSONAJES);
      escena.poner({ A: a.id, B: b.id, partes: ['Parte actora', 'Parte demandada'] });
      await espera(1500);
      for (const l of baraja(['A', 'B', 'A'])) {
        if (!vivo) return;
        const paso = elige([{ a: 'ataque', de: l, dano: 18, hp: 80 }, { a: 'ataque', de: l, dano: 36, doble: true, hp: 60 }, { a: 'rebeldia', de: l, dano: 8, hp: 90 }, { a: 'nohalugar', de: l, dano: 5, hp: 90 }]);
        await escena.animar([paso]);
        await espera(900);
      }
      if (vivo && Math.random() < .5) { escena.gag(elige(['perrito', 'tamalero'])); await espera(5000); }
    }
  }());
  return { el, salir() { vivo = false; escena.cerrar(); } };
}

export function comoSeJuega() {
  ventana('Cómo se juega', h('div.texto',
    h('p', 'Dos litigantes pelean su caso ante la jueza Doña Chonita. Cada quien empieza con 100 puntos de credibilidad.'),
    h('ul',
      h('li', h('b', 'Aciertas: '), 'objetas y le bajas credibilidad al rival. Entre más rápido y más racha, más fuerte.'),
      h('li', h('b', 'Fallas: '), 'la jueza dice «no ha lugar» y pierdes un poco.'),
      h('li', h('b', 'No contestas: '), 'te acusan la rebeldía, con todo y chancla.'),
      h('li', h('b', 'Jurado: '), 'los demás contestan las mismas preguntas desde su celular, juntan puntos y pueden subir al estrado.')),
    h('p', 'Gana quien deje al otro sin credibilidad, o quien tenga más al acabar las fojas. Después de cada foja se explica la respuesta y su fundamento.'),
    h('p', 'En computadora también puedes contestar con las teclas A, B, C y D.')));
}
