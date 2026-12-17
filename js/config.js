// Ajustes que puedes cambiar sin tocar el resto del juego.

// Relevos públicos que llevan los mensajes entre el profesor y los celulares (puerto 443,
// sin cuentas). El juego usa todos a la vez: basta con que uno funcione. Si un día quieres
// usar uno propio, ponlo aquí.
export const RELEVOS = globalThis.HL_RELEVOS || [
  'wss://nos.lol',
  'wss://relay.primal.net',
  'wss://relay.snort.social',
  'wss://nostr.mom',
  'wss://offchain.pub',
];

// Dirección pública del juego para los códigos QR. Vacío = la dirección donde está abierto.
export const SITIO = globalThis.HL_SITIO || '';

// Versión pública, la que se recomienda cuando alguien abre una sala desde la versión de Claude.
export const PUBLICO = 'https://renesalascold-rgb.github.io/ha-lugar/';

// Con estas palabras se arman los códigos de sala (por ejemplo, TAMAL-4821).
export const PALABRAS = ('TAMAL NOPAL PLEITO AMPARO TACO CHISME MAZO POZOLE ELOTE ATOLE MOLE COMAL SELLO FOJA TOGA MANGO '
  + 'LIMON PALETA CHURRO BOLILLO LUCHA RELAJO PETATE SALSA ESQUITE QUESO TUNA JICAMA METRO CANICA BALERO TROMPO PALOMA '
  + 'COYOTE VENADO COLIBRI JAGUAR CACTUS AJOLOTE CEDULA').split(' ');
