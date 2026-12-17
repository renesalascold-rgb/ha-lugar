// Sonidos y música hechos con código (sin archivos). Melodía original, en 6/8.
import { lee, guarda } from './almacen.js';

let ctx, salida, gMusica, musica = null, quiereMusica = false;
export const ajustes = { efectos: true, musica: true, ...lee('sonido', {}) };

/** Los navegadores solo dejan sonar después de un toque: se llama en cada clic. */
export function despierta() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      salida = ctx.createDynamicsCompressor();
      const v = ctx.createGain();
      v.gain.value = .5;
      salida.connect(v).connect(ctx.destination);
      gMusica = ctx.createGain();
      gMusica.gain.value = .32;
      gMusica.connect(salida);
    }
    if (ctx.state === 'suspended') ctx.resume();
    if (quiereMusica && !musica) tocaMusica();
  } catch { /* sin audio */ }
}

export function ajusta(cambios) {
  Object.assign(ajustes, cambios);
  guarda('sonido', { efectos: ajustes.efectos, musica: ajustes.musica });
  if (!ajustes.musica) callaMusica(true); else if (quiereMusica) tocaMusica();
}

// --- piezas ---
function tono(f, t, dur, { tipo = 'square', vol = .2, f2, a = .005, destino } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = tipo;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + a);
  g.gain.exponentialRampToValueAtTime(.0008, t + dur);
  o.connect(g).connect(destino || salida);
  o.start(t);
  o.stop(t + dur + .03);
}

let ruidoBuf;
function ruido(t, dur, { vol = .3, filtro = 'lowpass', f = 1200, f2, q = .7 } = {}) {
  if (!ruidoBuf) {
    ruidoBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = ruidoBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = ruidoBuf;
  s.loop = true;
  b.type = filtro;
  b.Q.value = q;
  b.frequency.setValueAtTime(f, t);
  if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(.0008, t + dur);
  s.connect(b).connect(g).connect(salida);
  s.start(t, Math.random() * .5);
  s.stop(t + dur + .02);
}

const notas = (t, lista, paso, op) => lista.forEach((f, i) => f && tono(f, t + i * paso, paso * 1.7, op));

const RECETAS = {
  mazo(t) { for (const d of [0, .17]) { ruido(t + d, .07, { f: 2400, vol: .5 }); tono(190, t + d, .12, { tipo: 'triangle', f2: 70, vol: .7 }); } },
  objecion(t) { notas(t, [392, 523, 659], .06, { vol: .16 }); tono(784, t + .18, .45, { vol: .2 }); tono(1046, t + .18, .45, { vol: .12 }); },
  lanza(t) { ruido(t, .28, { filtro: 'bandpass', f: 500, f2: 2600, vol: .25, q: 1.6 }); },
  golpe(t) { ruido(t, .18, { f: 1600, f2: 200, vol: .6 }); tono(150, t, .2, { tipo: 'sawtooth', f2: 45, vol: .35 }); },
  golpazo(t) { RECETAS.golpe(t); RECETAS.golpe(t + .09); tono(95, t, .5, { tipo: 'sawtooth', f2: 35, vol: .4 }); },
  escudo(t) { notas(t, [1318, 1760, 2093], .05, { tipo: 'triangle', vol: .25 }); },
  mal(t) { tono(233, t, .22, { vol: .18 }); tono(175, t + .2, .42, { vol: .18, f2: 150 }); },
  bien(t) { notas(t, [523, 659, 784, 1046], .07, { vol: .14 }); },
  poder(t) { notas(t, [659, 784, 988, 1318], .05, { tipo: 'triangle', vol: .24 }); },
  ataque(t) { tono(880, t, .25, { f2: 180, vol: .14 }); },
  sello(t) { ruido(t, .06, { f: 900, vol: .6 }); tono(110, t, .08, { tipo: 'triangle', vol: .5 }); },
  toque(t) { tono(660, t, .05, { vol: .08 }); },
  tic(t) { tono(1400, t, .035, { vol: .07 }); },
  tiempo(t) { tono(330, t, .16, { vol: .16 }); tono(330, t + .2, .3, { vol: .16 }); },
  entra(t) { notas(t, [587, 880], .08, { tipo: 'triangle', vol: .2 }); },
  publico(t) { for (let k = 0; k < 9; k++) ruido(t + k * .05 + Math.random() * .04, .12, { filtro: 'bandpass', f: 900 + Math.random() * 1200, vol: .09, q: 2 }); },
  apagon(t) { tono(220, t, .9, { tipo: 'sawtooth', f2: 28, vol: .22 }); },
  guau(t) { for (const d of [0, .2]) tono(420, t + d, .1, { f2: 210, vol: .2 }); },
  tamal(t) { notas(t, [523, 523, 659, 587], .16, { tipo: 'triangle', vol: .2 }); },
  fanfarria(t) {
    const m = [523, 523, 523, 698, 0, 659, 698, 784, 0, 880, 0, 1046];
    notas(t, m, .11, { vol: .17 });
    notas(t, m.map(f => f * .8), .11, { vol: .1 });
    ruido(t + 1.2, .5, { filtro: 'highpass', f: 5000, vol: .16 });
  },
  triste(t) { notas(t, [392, 370, 349, 311], .22, { vol: .15 }); },
};

export function son(nombre) {
  if (!ctx || ctx.state !== 'running' || !ajustes.efectos) return;
  try { RECETAS[nombre]?.(ctx.currentTime + .01); } catch { /* nada */ }
}

// --- música: son original de 16 compases ---
const N = { G3: 196, A3: 220, B3: 247, C4: 262, D4: 294, E4: 330, F4: 349, G4: 392, A4: 440, B4: 494, C5: 523, D5: 587, E5: 659, F5: 698, G5: 784, A5: 880, C6: 1046 };
const ARMONIA = 'C C G G G G C C F F C C G G C C'.split(' ');
const BAJO = { C: [131, 196], G: [98, 147], F: [87, 131] };
const ACORDE = { C: [N.E4, N.G4], G: [N.F4, N.B3], F: [N.F4, N.A4] };
const VOZ = [
  'G4 C5 E5 G5 . E5', 'C5 E5 C5 G4 . .', 'A4 B4 D5 F5 . D5', 'B4 D5 B4 G4 . .', 'F5 F5 E5 D5 . B4', 'G4 B4 D5 F5 . D5', 'E5 . D5 C5 . G4', 'C5 . . . G4 B4',
  'A5 . G5 F5 . C5', 'A4 C5 F5 A5 . F5', 'G5 . F5 E5 . C5', 'G4 C5 E5 G5 . E5', 'F5 E5 D5 B4 . D5', 'G5 F5 D5 B4 . G4', 'C5 E5 G5 C6 . G5', 'C5 . . . . .',
].map(c => c.split(' '));
const TERCERA = { G4: 'E4', A4: 'F4', B4: 'G4', C5: 'A4', D5: 'B4', E5: 'C5', F5: 'D5', G5: 'E5', A5: 'F5', C6: 'A5' };

function tocaMusica() {
  if (musica || !ctx || !ajustes.musica) return;
  const paso = .185;
  let n = 0, t = ctx.currentTime + .1, vuelta = 0;
  const agenda = () => {
    if (!musica) return;
    if (t < ctx.currentTime - .5) t = ctx.currentTime + .1;       // la pestaña estuvo dormida
    while (t < ctx.currentTime + .35) {
      const c = Math.floor(n / 6) % 16, k = n % 6, a = ARMONIA[c], op = { destino: gMusica };
      if (k === 0) tono(BAJO[a][0], t, .3, { ...op, tipo: 'triangle', vol: .8 });
      if (k === 4) tono(BAJO[a][1], t, .22, { ...op, tipo: 'triangle', vol: .6 });
      if (k === 2 || k === 3 || k === 5) for (const f of ACORDE[a]) tono(f, t, .07, { ...op, vol: k === 3 ? .16 : .1 });
      if (vuelta % 3 !== 2) {
        const v = VOZ[c][k];
        if (v !== '.') { tono(N[v], t, .26, { ...op, vol: .2, a: .015 }); if (vuelta % 3 === 1) tono(N[TERCERA[v]], t, .26, { ...op, vol: .11, a: .015 }); }
      }
      t += paso;
      if (++n % 96 === 0) vuelta++;
    }
  };
  musica = setInterval(agenda, 90);
  gMusica.gain.cancelScheduledValues(ctx.currentTime);
  gMusica.gain.setTargetAtTime(.32, ctx.currentTime, .2);
  agenda();
}

function callaMusica(ya) {
  if (!musica) return;
  clearInterval(musica);
  musica = null;
  if (ctx) gMusica.gain.setTargetAtTime(0, ctx.currentTime, ya ? .05 : .3);
}

/** Enciende o apaga la música de fondo (si la persona la tiene permitida). */
export function ambienta(si) {
  quiereMusica = si;
  if (!si) callaMusica(); else if (ctx?.state === 'running') tocaMusica();
}

/** Baja la música mientras hay que leer. */
export function suave(si) { if (ctx && musica) gMusica.gain.setTargetAtTime(si ? .14 : .32, ctx.currentTime, .4); }
