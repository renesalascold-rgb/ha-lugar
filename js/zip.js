// Zip mínimo: escribe sin comprimir y lee archivos guardados o comprimidos (deflate).
const enc = new TextEncoder(), dec = new TextDecoder();

const TABLA = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = b => { let c = 0xffffffff; for (const x of b) c = TABLA[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

/** archivos: [{nombre, datos: string|Uint8Array}] -> Blob */
export function hazZip(archivos, fecha = new Date()) {
  const partes = [], central = [];
  let pos = 0;
  const hora = (fecha.getHours() << 11) | (fecha.getMinutes() << 5) | (fecha.getSeconds() >> 1);
  const dia = ((fecha.getFullYear() - 1980) << 9) | ((fecha.getMonth() + 1) << 5) | fecha.getDate();
  for (const a of archivos) {
    const n = enc.encode(a.nombre), d = typeof a.datos === 'string' ? enc.encode(a.datos) : a.datos, crc = crc32(d);
    const cab = new DataView(new ArrayBuffer(30));
    [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, hora, 2], [12, dia, 2], [14, crc, 4], [18, d.length, 4], [22, d.length, 4], [26, n.length, 2], [28, 0, 2]]
      .forEach(([o, v, t]) => (t === 4 ? cab.setUint32(o, v, true) : cab.setUint16(o, v, true)));
    partes.push(new Uint8Array(cab.buffer), n, d);
    const c = new DataView(new ArrayBuffer(46));
    [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, hora, 2], [14, dia, 2], [16, crc, 4], [20, d.length, 4], [24, d.length, 4], [28, n.length, 2], [42, pos, 4]]
      .forEach(([o, v, t]) => (t === 4 ? c.setUint32(o, v, true) : c.setUint16(o, v, true)));
    central.push(new Uint8Array(c.buffer), n);
    pos += 30 + n.length + d.length;
  }
  const tam = central.reduce((s, x) => s + x.length, 0);
  const fin = new DataView(new ArrayBuffer(22));
  fin.setUint32(0, 0x06054b50, true);
  fin.setUint16(8, archivos.length, true);
  fin.setUint16(10, archivos.length, true);
  fin.setUint32(12, tam, true);
  fin.setUint32(16, pos, true);
  return new Blob([...partes, ...central, new Uint8Array(fin.buffer)], { type: 'application/zip' });
}

/** ArrayBuffer -> Map(nombre -> texto) con los .json que traiga. */
export async function leeZip(buf) {
  const v = new DataView(buf), b = new Uint8Array(buf), out = new Map();
  let f = b.length - 22;
  while (f >= 0 && v.getUint32(f, true) !== 0x06054b50) f--;
  if (f < 0) throw new Error('Ese archivo no es un zip válido.');
  let p = v.getUint32(f + 16, true);
  const n = v.getUint16(f + 10, true);
  for (let i = 0; i < n && v.getUint32(p, true) === 0x02014b50; i++) {
    const metodo = v.getUint16(p + 10, true), tam = v.getUint32(p + 20, true), real = v.getUint32(p + 24, true);
    const ln = v.getUint16(p + 28, true), lx = v.getUint16(p + 30, true), lc = v.getUint16(p + 32, true), loc = v.getUint32(p + 42, true);
    const nombre = dec.decode(b.subarray(p + 46, p + 46 + ln));
    p += 46 + ln + lx + lc;
    if (!/\.json$/i.test(nombre) || nombre.includes('__MACOSX') || real > 5e6) continue;
    const ini = loc + 30 + v.getUint16(loc + 26, true) + v.getUint16(loc + 28, true);
    let datos = b.subarray(ini, ini + tam);
    if (metodo === 8) datos = new Uint8Array(await new Response(new Blob([datos]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    else if (metodo !== 0) continue;
    out.set(nombre, dec.decode(datos));
  }
  return out;
}
