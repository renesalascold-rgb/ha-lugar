// Guardado en este dispositivo. Si el navegador no deja (modo privado), se queda en memoria.
const PRE = 'ha-lugar:';
const memoria = new Map();

export function lee(clave, defecto = null) {
  try {
    const s = localStorage.getItem(PRE + clave);
    if (s != null) return JSON.parse(s);
  } catch { /* sin permiso o dañado */ }
  return memoria.has(clave) ? memoria.get(clave) : defecto;
}

export function guarda(clave, valor) {
  memoria.set(clave, valor);
  try { localStorage.setItem(PRE + clave, JSON.stringify(valor)); return true; } catch { return false; }
}

/** Como lee() y guarda(), pero solo para esta pestaña (sobrevive si se recarga). */
export const leePestana = clave => { try { return sessionStorage.getItem(PRE + clave); } catch { return null; } };
export const guardaPestana = (clave, valor) => { try { if (valor == null) sessionStorage.removeItem(PRE + clave); else sessionStorage.setItem(PRE + clave, valor); } catch { /* sin permiso */ } };

/**
 * Aparta un nombre entre las pestañas de este navegador.
 * Devuelve la función que lo suelta, o null si otra pestaña ya lo tiene.
 */
export async function aparta(nombre) {
  if (!navigator.locks?.request) return () => {};
  for (let i = 0; i < 4; i++) {                       // al recargar, la página vieja tarda un instante en soltarlo
    const suelta = await new Promise(ok => {
      navigator.locks.request(PRE + nombre, { ifAvailable: true }, l => l && new Promise(fin => ok(fin))).then(() => ok(null), () => ok(() => {}));
    });
    if (suelta) return suelta;
    await new Promise(r => setTimeout(r, 180));
  }
  return null;
}

/** ¿Otra pestaña de este navegador tiene apartado ese nombre? */
export async function ocupado(nombre) {
  try { return (await navigator.locks.query()).held.some(l => l.name === PRE + nombre); } catch { return false; }
}

export function borra(clave) {
  memoria.delete(clave);
  try { localStorage.removeItem(PRE + clave); } catch { /* nada */ }
}
