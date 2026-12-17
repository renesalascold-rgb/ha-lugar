// Utilerías chiquitas que usa todo el juego.

/** Crea un elemento: h('div.clase#id', {attrs}, ...hijos). El texto siempre entra como texto, nunca como HTML. */
export function h(sel, attrs, ...hijos) {
  const [, etq, resto] = /^([a-z0-9]*)(.*)$/i.exec(sel);
  const el = document.createElement(etq || 'div');
  for (const m of resto.matchAll(/([.#])([\w-]+)/g)) {
    if (m[1] === '.') el.classList.add(m[2]); else el.id = m[2];
  }
  if (attrs && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) {
    hijos.unshift(attrs); attrs = null;
  }
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className += ' ' + v;
    else if (k === 'style') typeof v === 'string' ? (el.style.cssText = v) : Object.assign(el.style, v);
    else if (k in el && typeof v !== 'string' && k !== 'list') el[k] = v;
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const x of hijos.flat(9)) {
    if (x == null || x === false || x === true) continue;
    el.append(x instanceof Node ? x : document.createTextNode(String(x)));
  }
  return el;
}

export const $ = (s, r = document) => r.querySelector(s);
export const vaciar = (el, ...hijos) => { el.replaceChildren(...hijos.flat(9).filter(x => x != null && x !== false)); return el; };
export const espera = ms => new Promise(r => setTimeout(r, ms));
export const tope = (n, a, b) => Math.max(a, Math.min(b, n));
export const elige = (arr, azar = Math.random) => arr[Math.floor(azar() * arr.length)];

export function baraja(arr, azar = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function idCorto(n = 8) {
  const abc = 'abcdefghijkmnpqrstuvwxyz23456789';
  return [...crypto.getRandomValues(new Uint8Array(n))].map(b => abc[b % abc.length]).join('');
}

/** Fecha local AAAA-MM-DD (no UTC). */
export function hoy(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

export const sinAcentos = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export const nombreArchivo = t =>
  sinAcentos(t).replace(/[^A-Za-z0-9 ._-]+/g, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'expediente';

/** Aproximación de tokens en español (sirve para comparar, no para facturar). */
export const tokensAprox = t => Math.round(t.length / 3.7);

export const pocaAnimacion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

export const vibra = p => { try { navigator.vibrate?.(p); } catch { /* no pasa nada */ } };
