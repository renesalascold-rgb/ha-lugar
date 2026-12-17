"""Mini biblioteca para dibujar pixel art con código.

Cada `Capa` es una imagen pequeña sin suavizado. Las piezas (cabeza, brazo,
saco...) se dibujan en capas sueltas, se les pone contorno y se pegan.
"""
from PIL import Image, ImageDraw

TINTA = (43, 26, 46, 255)


def rgb(h, a=255):
    h = h.lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


def mezcla(c1, c2, t):
    return tuple(int(round(a + (b - a) * t)) for a, b in zip(c1[:3], c2[:3])) + (255,)


def oscuro(c, t=0.25):
    """Sombra con un toque morado, para que no se vea gris."""
    return mezcla(c, (58, 20, 66, 255), t)


def claro(c, t=0.3):
    return mezcla(c, (255, 244, 214, 255), t)


class Capa:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.im)

    # --- formas -----------------------------------------------------------
    def e(self, x0, y0, x1, y1, c):
        self.d.ellipse([x0, y0, x1, y1], fill=c)
        return self

    def r(self, x0, y0, x1, y1, c):
        self.d.rectangle([x0, y0, x1, y1], fill=c)
        return self

    def p(self, pts, c):
        self.d.polygon(pts, fill=c)
        return self

    def l(self, pts, c, w=1):
        self.d.line(pts, fill=c, width=w)
        return self

    def px(self, c, *pts):
        for x, y in pts:
            if 0 <= x < self.w and 0 <= y < self.h:
                self.im.putpixel((int(x), int(y)), c)
        return self

    # --- operaciones ------------------------------------------------------
    def dentro(self, fn):
        """Dibuja `fn(capa)` solo donde esta capa ya tiene color (para sombras)."""
        t = Capa(self.w, self.h)
        fn(t)
        a, b = self.im.load(), t.im.load()
        for y in range(self.h):
            for x in range(self.w):
                if a[x, y][3] and b[x, y][3]:
                    a[x, y] = b[x, y]
        return self

    def borrar(self, fn):
        t = Capa(self.w, self.h)
        fn(t)
        a, b = self.im.load(), t.im.load()
        for y in range(self.h):
            for x in range(self.w):
                if b[x, y][3]:
                    a[x, y] = (0, 0, 0, 0)
        return self

    def contorno(self, c=TINTA):
        """Contorno de 1 px por fuera de la silueta."""
        a = self.im.load()
        nuevos = []
        for y in range(self.h):
            for x in range(self.w):
                if a[x, y][3]:
                    continue
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    u, v = x + dx, y + dy
                    if 0 <= u < self.w and 0 <= v < self.h and a[u, v][3]:
                        nuevos.append((x, y))
                        break
        for x, y in nuevos:
            a[x, y] = c
        return self

    def pega(self, otra, dx=0, dy=0):
        im = otra.im if isinstance(otra, Capa) else otra
        self.im.alpha_composite(im, (max(dx, 0), max(dy, 0)),
                                (max(-dx, 0), max(-dy, 0)))
        return self

    def gira(self, grados, centro):
        self.im = self.im.rotate(grados, resample=Image.NEAREST, center=centro)
        self.d = ImageDraw.Draw(self.im)
        return self

    def sesga(self, k):
        """Inclina la figura moviendo cada renglón: k>0 hacia adelante."""
        n = Image.new('RGBA', (self.w, self.h), (0, 0, 0, 0))
        for y in range(self.h):
            dx = int(round((self.h - y) * k))
            n.paste(self.im.crop((0, y, self.w, y + 1)), (dx, y))
        self.im = n
        self.d = ImageDraw.Draw(self.im)
        return self

    def mueve(self, dx, dy):
        n = Image.new('RGBA', (self.w, self.h), (0, 0, 0, 0))
        n.paste(self.im, (dx, dy))
        self.im = n
        self.d = ImageDraw.Draw(self.im)
        return self


# --- letra diminuta de 4x5 para letreros ----------------------------------
GLIFOS = {
    'A': '0110 1001 1111 1001 1001', 'B': '1110 1001 1110 1001 1110',
    'C': '0111 1000 1000 1000 0111', 'D': '1110 1001 1001 1001 1110',
    'E': '1111 1000 1110 1000 1111', 'F': '1111 1000 1110 1000 1000',
    'G': '0111 1000 1011 1001 0111', 'H': '1001 1001 1111 1001 1001',
    'I': '111 010 010 010 111', 'J': '0011 0001 0001 1001 0110',
    'K': '1001 1010 1100 1010 1001', 'L': '1000 1000 1000 1000 1111',
    'M': '10001 11011 10101 10001 10001', 'N': '1001 1101 1011 1001 1001',
    'Ñ': '1111 0000 1101 1011 1001', 'O': '0110 1001 1001 1001 0110',
    'P': '1110 1001 1110 1000 1000', 'Q': '0110 1001 1001 1010 0101',
    'R': '1110 1001 1110 1010 1001', 'S': '0111 1000 0110 0001 1110',
    'T': '11111 00100 00100 00100 00100', 'U': '1001 1001 1001 1001 0110',
    'V': '10001 10001 01010 01010 00100', 'W': '10001 10001 10101 11011 10001',
    'X': '1001 1001 0110 1001 1001', 'Y': '10001 01010 00100 00100 00100',
    'Z': '1111 0001 0110 1000 1111', '0': '0110 1011 1101 1001 0110',
    '1': '010 110 010 010 111', '2': '1110 0001 0110 1000 1111',
    '3': '1110 0001 0110 0001 1110', '4': '1001 1001 1111 0001 0001',
    '5': '1111 1000 1110 0001 1110', '6': '0110 1000 1110 1001 0110',
    '7': '1111 0001 0010 0100 0100', '8': '0110 1001 0110 1001 0110',
    '9': '0110 1001 0111 0001 0110', '!': '1 1 1 0 1', '.': '0 0 0 0 1',
    ',': '00 00 00 01 10', '-': '000 000 111 000 000', ' ': '00 00 00 00 00',
    ':': '0 1 0 1 0', '?': '1110 0001 0110 0000 0100', '$': '0111 1010 0111 0011 1110',
    '¡': '1 0 1 1 1', '&': '0100 1010 0101 1010 0101', '/': '001 001 010 100 100',
}


def ancho_texto(t):
    return sum(len(GLIFOS[c].split()[0]) + 1 for c in t) - 1


def texto(capa, x, y, t, c):
    for ch in t:
        filas = GLIFOS[ch].split()
        for j, f in enumerate(filas):
            for i, b in enumerate(f):
                if b == '1':
                    capa.px(c, (x + i, y + j))
        x += len(filas[0]) + 1
    return x


def hoja(ims, columnas=None):
    """Junta cuadros del mismo tamaño en una sola imagen."""
    ims = [i.im if isinstance(i, Capa) else i for i in ims]
    w, h = ims[0].size
    columnas = columnas or len(ims)
    filas = (len(ims) + columnas - 1) // columnas
    s = Image.new('RGBA', (w * columnas, h * filas), (0, 0, 0, 0))
    for n, i in enumerate(ims):
        s.paste(i, ((n % columnas) * w, (n // columnas) * h))
    return s


def guarda(im, ruta, colores=96):
    """PNG chico: con paleta si alcanza sin perder nada."""
    im = im.im if isinstance(im, Capa) else im
    im.save(ruta)
