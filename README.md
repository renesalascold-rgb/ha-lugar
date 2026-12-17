# ¡Ha lugar!

Duelo de preguntas en un juzgado de pixel art. El profesor abre una sala, dos personas pelean su caso contestando preguntas de Derecho mexicano y el resto del grupo juega como jurado. Funciona en el navegador, en Android y en computadora, sin instalar nada y sin cuentas.

**Jugar:** https://renesalascold-rgb.github.io/ha-lugar/

En Android se puede instalar: menú ⋮ de Chrome › **Agregar a la pantalla principal**. El modo Practicar funciona sin internet después de la primera visita.

## Probarlo en tu computadora

```bash
python3 -m http.server 8000
```

Abre `http://localhost:8000`. No abras `index.html` con doble clic: el navegador bloquea los módulos si no hay servidor.

## Publicarlo gratis en GitHub Pages

1. Sube esta carpeta a un repositorio público, con `index.html` en la raíz.
2. En el repositorio: **Settings › Pages › Deploy from a branch**, rama `main`, carpeta `/ (root)`.
3. En uno o dos minutos queda en `https://TU-USUARIO.github.io/TU-REPOSITORIO/`. Los códigos QR usan esa dirección solos.

## Dónde está cada cosa

| Quiero cambiar… | Archivo |
| --- | --- |
| Las preguntas de muestra | `js/datos.js` |
| Reglas, daño y power-ups | `js/motor.js` |
| El prompt que arma preguntas | `js/prompt.js` |
| Personajes, frases y animaciones | `js/escena.js` |
| Sonidos y música | `js/sonido.js` |
| Colores y acomodo | `css/estilo.css` |
| Relevos, dirección del QR y palabras de los códigos | `js/config.js` |
| Pantallas del profesor y del jugador | `js/ui/` |
| Los dibujos | `arte/*.py` (Python con Pillow; corre cada uno desde `arte/` y reescribe `img/`) |

Formato de una pregunta (la primera opción es la correcta; el juego las revuelve):

```json
{
  "pregunta": "Texto de la pregunta",
  "opciones": ["Correcta", "Incorrecta", "Incorrecta", "Incorrecta"],
  "correcta": 0,
  "fundamento": "Art. 14, párr. 1, CPEUM",
  "explicacion": "Una o dos frases.",
  "tema": "Seguridad jurídica",
  "dificultad": 1
}
```

## Cómo se conecta

No hay servidor propio. El navegador del profesor lleva el juicio y manda el estado a los demás por relevos públicos de Nostr, los cinco de `js/config.js` a la vez: basta con que uno funcione.

- Los mensajes van cifrados con una llave que sale del código de la sala. Quien tenga el código puede entrar.
- La respuesta correcta no viaja a los celulares hasta que se cierra la pregunta.
- Nada se guarda en internet. Los expedientes viven en el navegador del profesor: haz respaldo en `.zip`.
- La ventana del profesor debe seguir abierta. Si se cierra por accidente, puede volver a la sala durante tres horas.
- Pide apodos en lugar de nombres completos.

## Pruebas

```bash
cd pruebas && node motor.mjs && node datos.mjs
```

## Licencias de terceros

Firma: `@noble/secp256k1` (MIT). Códigos QR: `uqr` (MIT). Letras: Jersey 15 y Rubik (OFL, ver `fuentes/LICENCIAS.txt`). Personajes, escenario y música son originales de este proyecto.
