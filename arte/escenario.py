"""Dibuja el juzgado: fondo, estrado, atriles, jueza, secretario, público y extras."""
import os
import random
from lienzo import Capa, TINTA, rgb, oscuro, claro, mezcla, texto, ancho_texto, hoja, guarda
from personajes import ojos, cejas, boca, cabeza_base, nariz, BLANCO

random.seed(1917)
AW, AH, M = 480, 216, 240          # arte del fondo y su centro

CREMA, CREMA2 = rgb('#f6e4ba'), rgb('#ead19b')
VERDE, VERDE2, VERDE3 = rgb('#2f9683'), rgb('#26796b'), rgb('#1a574f')
MAD, MAD2, MAD3, MADL = rgb('#a8592d'), rgb('#7d3d22'), rgb('#552617'), rgb('#d18444')
ORO, ORO2 = rgb('#ffcf3a'), rgb('#c98a1e')
AZUL, AZUL2 = rgb('#2456b8'), rgb('#7fb2ee')
ROSA = rgb('#e6006f')


def balanza(c, x, y, k=1, col=ORO, som=ORO2):
    """Balanza de la justicia, centrada en x."""
    c.r(x - 1, y, x, y + 20 * k, col)
    c.e(x - 2, y - 3, x + 1, y, col)
    c.l([(x - 13 * k, y + 5), (x, y + 2), (x + 12 * k, y + 5)], col, 2)
    for s in (-1, 1):
        px = x + s * 12 * k
        c.l([(px, y + 5), (px - 5, y + 13)], som)
        c.l([(px, y + 5), (px + 5, y + 13)], som)
        c.p([(px - 6, y + 13), (px + 6, y + 13), (px + 3, y + 17), (px - 3, y + 17)], col)
    c.r(x - 6, y + 20 * k, x + 5, y + 21 * k, col)
    c.r(x - 4, y + 18 * k, x + 3, y + 19 * k, som)


def talavera(c, x0, y0, x1, y1):
    pat = ['WBWWWWBW', 'BWWBBWWB', 'WWBWWBWW', 'WBWYYWBW', 'WBWYYWBW', 'WWBWWBWW', 'BWWBBWWB', 'WBWWWWBW']
    col = {'W': rgb('#f7f3e6'), 'B': AZUL, 'Y': rgb('#ffb02e')}
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            c.px(col[pat[(y - y0) % 8][(x - x0) % 8]], (x, y))


def marco(c, x0, y0, x1, y1, col=MAD, g=3):
    c.r(x0, y0, x1, y1, MAD3)
    c.r(x0 + 1, y0 + 1, x1 - 1, y1 - 1, col)
    c.l([(x0 + 1, y1 - 1), (x0 + 1, y0 + 1), (x1 - 1, y0 + 1)], claro(col, .3))
    c.r(x0 + g, y0 + g, x1 - g, y1 - g, MAD3)


def ventana(c, x0, y0, tipo):
    x1, y1 = x0 + 50, y0 + 56
    marco(c, x0, y0, x1, y1, g=4)
    ix0, iy0, ix1, iy1 = x0 + 5, y0 + 5, x1 - 5, y1 - 5
    v = Capa(AW, AH)
    v.r(ix0, iy0, ix1, iy1, rgb('#8fd8f0'))
    v.r(ix0, iy0 + 22, ix1, iy1, rgb('#c5ecf2'))
    if tipo == 'volcan':
        v.p([(ix0 - 2, iy1 - 8), (ix0 + 17, iy0 + 14), (ix0 + 24, iy0 + 14), (ix1 + 2, iy1 - 8)], rgb('#7d7fb8'))
        v.p([(ix0 + 11, iy0 + 21), (ix0 + 17, iy0 + 14), (ix0 + 24, iy0 + 14), (ix0 + 30, iy0 + 21),
             (ix0 + 26, iy0 + 19), (ix0 + 23, iy0 + 23), (ix0 + 19, iy0 + 19), (ix0 + 15, iy0 + 22)], BLANCO)
        for k, (a, b, r) in enumerate(((21, 10, 2), (24, 7, 3), (29, 5, 4))):
            v.e(ix0 + a - r, iy0 + b - r, ix0 + a + r, iy0 + b + r, rgb('#f4efe6'))
        v.r(ix0, iy1 - 9, ix1, iy1, rgb('#5fae6b'))
        for nx in (ix0 + 6, ix1 - 8):
            v.e(nx - 3, iy1 - 15, nx + 3, iy1 - 4, rgb('#2d7d4f'))
            v.e(nx + 1, iy1 - 19, nx + 6, iy1 - 11, rgb('#2d7d4f'))
            v.px(rgb('#ff4f7d'), (nx + 4, iy1 - 20), (nx - 1, iy1 - 16))
    else:
        for k, (a, w, h, col) in enumerate(((0, 13, 22, '#f2789f'), (13, 12, 30, '#ffb84d'), (25, 15, 19, '#58b8a8'))):
            col = rgb(col)
            v.r(ix0 + a, iy1 - h, ix0 + a + w, iy1, col)
            v.r(ix0 + a, iy1 - h, ix0 + a + w, iy1 - h + 1, oscuro(col, .3))
            for wy in range(iy1 - h + 5, iy1 - 4, 8):
                for wx in (ix0 + a + 3, ix0 + a + 8):
                    v.r(wx, wy, wx + 2, wy + 3, oscuro(col, .55))
        v.l([(ix0, iy0 + 8), (ix0 + 20, iy0 + 11), (ix1, iy0 + 7)], TINTA)
        for a, cc in ((4, '#e6006f'), (12, '#fff3d6'), (21, '#2456b8'), (30, '#ffcf3a')):
            v.p([(ix0 + a, iy0 + 10), (ix0 + a + 6, iy0 + 10), (ix0 + a + 5, iy0 + 16), (ix0 + a + 1, iy0 + 16)], rgb(cc))
    c.pega(v)
    mx = (x0 + x1) // 2
    c.r(mx - 1, y0 + 4, mx + 1, y1 - 4, MAD)
    c.r(x0 + 4, y0 + 27, x1 - 4, y0 + 28, MAD)
    c.l([(ix0 + 3, iy0 + 10), (ix0 + 11, iy0 + 2)], rgb('#e8fbff'))
    c.r(x0 - 3, y1, x1 + 3, y1 + 3, MADL)
    c.r(x0 - 3, y1 + 4, x1 + 3, y1 + 4, MAD3)


def pila(c, x, y, n, w=22):
    """Pila de expedientes cosidos, de abajo hacia arriba."""
    cols = [rgb(k) for k in ('#f0cf8e', '#e9bf74', '#f5dca6', '#dfb068')]
    for k in range(n):
        dx = random.randint(-2, 2)
        h = random.choice((5, 6, 7))
        col = cols[k % 4]
        c.r(x + dx - 1, y - h - 1, x + dx + w + 1, y, TINTA)
        c.r(x + dx, y - h, x + dx + w, y - 1, col)
        c.l([(x + dx, y - 2), (x + dx + w, y - 2)], oscuro(col, .25))
        c.l([(x + dx, y - h + 2), (x + dx + w, y - h + 2)], BLANCO)
        if k % 2:
            c.r(x + dx + 8, y - h, x + dx + 9, y - 1, rgb('#d8323c'))
        y -= h + 1
    return y


def fondo():
    c = Capa(AW, AH)
    # --- muro de oficina de gobierno: crema arriba, verde abajo ---
    c.r(0, 0, AW, 150, CREMA)
    for _ in range(260):
        x, y = random.randrange(AW), random.randrange(100)
        c.px(CREMA2, (x, y), (x + 1, y))
    for x, y, w in ((34, 14, 26), (398, 20, 18), (120, 8, 12)):       # humedades, claro
        c.l([(x, y), (x + w // 2, y + 2), (x + w, y)], CREMA2)
    c.r(0, 100, AW, 150, VERDE)
    c.r(0, 98, AW, 100, VERDE3)
    c.r(0, 101, AW, 101, claro(VERDE, .35))
    for _ in range(120):
        x, y = random.randrange(AW), random.randrange(104, 146)
        c.px(VERDE2, (x, y), (x, y + 1))
    c.r(0, 144, AW, 150, VERDE3)
    c.r(0, 145, AW, 145, VERDE2)
    # --- piso de mosaico en perspectiva ---
    ter, ter2 = rgb('#cf6b42'), rgb('#f0cd94')
    fy = [151, 157, 165, 176, 191, 217]
    for f in range(5):
        y0, y1 = fy[f], fy[f + 1]
        for y in range(y0, min(y1, AH)):
            esc = 1 + (y - 151) / 52
            for x in range(AW):
                u = int(((x - M) / esc) // 22)
                col = ter if (u + f) % 2 else ter2
                c.px(col, (x, y))
        c.l([(0, y0), (AW, y0)], rgb('#a94f30'))
    c.r(0, 150, AW, 151, rgb('#7c3521'))
    # --- ventanas ---
    ventana(c, M - 178, 36, 'volcan')
    ventana(c, M + 128, 36, 'ciudad')
    # --- puerta y archivero en las orillas ---
    marco(c, 2, 44, 46, 150, col=MAD, g=4)
    c.r(7, 49, 41, 150, MAD2)
    for y0, y1 in ((54, 92), (100, 144)):
        c.r(12, y0, 36, y1, MAD3)
        c.r(13, y0 + 1, 36, y1, MAD)
    c.e(35, 94, 39, 98, ORO)
    s = 'VUELVA MAÑANA'
    c.r(5, 62, 43, 80, TINTA)
    c.r(6, 63, 42, 79, BLANCO)
    texto(c, 9, 65, 'VUELVA', ROSA)
    texto(c, 9, 72, 'MAÑANA', ROSA)
    ax = 438
    for k in range(4):
        y = 72 + k * 20
        c.r(ax, y, ax + 38, y + 19, TINTA)
        c.r(ax + 1, y + 1, ax + 37, y + 18, rgb('#9aa7a6'))
        c.r(ax + 1, y + 1, ax + 37, y + 2, rgb('#c6d0cc'))
        c.r(ax + 12, y + 6, ax + 26, y + 10, BLANCO)
        c.r(ax + 14, y + 13, ax + 24, y + 14, rgb('#5d6b6c'))
    pila(c, ax + 7, 72, 6)
    # --- cuadros entre ventana y estrado ---
    # reloj detenido
    rx, ry = M - 100, 46
    c.e(rx - 11, ry - 11, rx + 11, ry + 11, TINTA)
    c.e(rx - 10, ry - 10, rx + 10, ry + 10, rgb('#d8323c'))
    c.e(rx - 8, ry - 8, rx + 8, ry + 8, BLANCO)
    for a, b in ((0, -7), (0, 7), (7, 0), (-7, 0)):
        c.px(TINTA, (rx + a, ry + b))
    c.l([(rx, ry), (rx + 4, ry + 3)], TINTA)
    c.l([(rx, ry), (rx - 1, ry - 6)], ROSA)
    # calendario
    kx, ky = M - 110, 64
    c.r(kx, ky, kx + 21, ky + 28, TINTA)
    c.r(kx + 1, ky + 1, kx + 20, ky + 12, rgb('#ffb02e'))
    c.e(kx + 7, ky + 3, kx + 14, ky + 10, rgb('#d8323c'))
    c.r(kx + 1, ky + 13, kx + 20, ky + 27, BLANCO)
    for j in range(4):
        for i in range(6):
            c.px(rgb('#8a7a86'), (kx + 3 + i * 3, ky + 16 + j * 3))
    # retrato del primer juez, que era un perro
    qx, qy = M + 88, 38
    marco(c, qx, qy, qx + 28, qy + 36, col=ORO, g=3)
    c.r(qx + 4, qy + 4, qx + 24, qy + 32, rgb('#7a3550'))
    p1, p2 = rgb('#d9a35f'), rgb('#f2dbb0')
    c.p([(qx + 7, qy + 10), (qx + 6, qy + 19), (qx + 10, qy + 15)], oscuro(p1, .3))
    c.p([(qx + 21, qy + 10), (qx + 22, qy + 19), (qx + 18, qy + 15)], oscuro(p1, .3))
    c.e(qx + 8, qy + 8, qx + 20, qy + 22, p1)
    c.e(qx + 11, qy + 15, qx + 17, qy + 22, p2)
    c.r(qx + 11, qy + 12, qx + 12, qy + 13, TINTA)
    c.r(qx + 16, qy + 12, qx + 17, qy + 13, TINTA)
    c.r(qx + 13, qy + 16, qx + 15, qy + 17, TINTA)
    c.p([(qx + 5, qy + 32), (qx + 9, qy + 23), (qx + 19, qy + 23), (qx + 23, qy + 32)], TINTA)
    c.p([(qx + 12, qy + 23), (qx + 16, qy + 23), (qx + 14, qy + 31)], BLANCO)
    c.r(qx + 13, qy + 24, qx + 15, qy + 29, rgb('#d8323c'))
    c.r(qx + 4, qy + 39, qx + 24, qy + 46, ORO2)
    c.r(qx + 5, qy + 40, qx + 23, qy + 45, ORO)
    c.l([(qx + 8, qy + 42), (qx + 20, qy + 42)], MAD3)
    c.l([(qx + 10, qy + 44), (qx + 18, qy + 44)], MAD3)
    # --- respaldo del estrado ---
    x0, x1 = M - 58, M + 57
    c.r(x0 - 4, 24, x1 + 4, 150, TINTA)
    c.r(x0 - 3, 25, x1 + 3, 150, MAD2)
    c.r(x0 - 3, 25, x0, 150, MADL)
    c.r(x1, 25, x1 + 3, 150, MAD3)
    talavera(c, x0 + 6, 37, x1 - 6, 112)
    c.l([(x0 + 5, 112), (x0 + 5, 36), (x1 - 5, 36), (x1 - 5, 112)], TINTA)
    # sombra del arco
    for k in range(3):
        c.l([(x0 + 6, 37 + k), (x1 - 6, 37 + k)], mezcla(AZUL, rgb('#f7f3e6'), .25))
    # cornisa con letrero
    c.r(x0 - 12, 19, x1 + 12, 35, TINTA)
    c.r(x0 - 11, 20, x1 + 11, 34, MAD)
    c.r(x0 - 11, 20, x1 + 11, 21, MADL)
    c.r(x0 - 11, 34, x1 + 11, 34, MAD3)
    c.r(x0 - 5, 23, x1 + 5, 32, MAD3)
    t = 'JUZGADO 1 DE LO CHUSCO'
    w = ancho_texto(t)
    texto(c, M - w // 2, 25, t, ORO)
    return c


def estrado():
    """Frente del estrado (tapa a la jueza de la cintura para abajo). 176 x 76."""
    c = Capa(176, 76)
    x0, x1 = 10, 165
    c.r(x0 - 6, 0, x1 + 6, 9, TINTA)
    c.r(x0 - 5, 1, x1 + 5, 8, MAD)
    c.r(x0 - 5, 1, x1 + 5, 3, MADL)
    c.r(x0 - 5, 8, x1 + 5, 8, MAD3)
    c.r(x0, 10, x1, 62, TINTA)
    c.r(x0 + 1, 10, x1 - 1, 61, MAD)
    c.r(x0 + 1, 10, x1 - 1, 12, MAD3)
    c.r(x1 - 8, 12, x1 - 1, 61, MAD2)
    c.r(x0 + 1, 12, x0 + 4, 61, MADL)
    for a, b in ((x0 + 10, x0 + 46), (x1 - 46, x1 - 10)):
        c.r(a, 18, b, 55, MAD3)
        c.r(a + 1, 19, b, 55, MADL)
        c.r(a + 2, 20, b - 1, 54, MAD2)
        c.p([((a + b) // 2, 25), (b - 8, 37), ((a + b) // 2, 49), (a + 8, 37)], MAD)
        c.p([((a + b) // 2, 29), (b - 12, 37), ((a + b) // 2, 45), (a + 12, 37)], ORO2)
        c.p([((a + b) // 2, 32), (b - 15, 37), ((a + b) // 2, 42), (a + 15, 37)], ORO)
    a, b = 60, 115
    c.r(a, 15, b, 58, MAD3)
    c.r(a + 1, 16, b, 58, MADL)
    c.r(a + 2, 17, b - 1, 57, VERDE3)
    balanza(c, 88, 26)
    c.r(0, 62, 175, 75, TINTA)
    c.r(1, 63, 174, 68, MADL)
    c.r(1, 69, 174, 74, MAD2)
    for x in range(8, 170, 14):
        c.px(MAD3, (x, 66), (x + 5, 65))
    return c


def atril():
    """Mesa de cada parte. 84 x 66. El letrero lo escribe el juego."""
    c = Capa(84, 66)
    c.r(2, 8, 81, 18, TINTA)
    c.r(3, 9, 80, 17, MAD)
    c.r(3, 9, 80, 11, MADL)
    c.r(3, 17, 80, 17, MAD3)
    c.r(7, 19, 76, 65, TINTA)
    c.r(8, 19, 75, 65, MAD)
    c.r(8, 19, 75, 21, MAD3)
    c.r(8, 22, 11, 65, MADL)
    c.r(70, 22, 75, 65, MAD2)
    c.r(15, 27, 67, 40, MAD3)
    c.r(16, 28, 67, 40, MADL)
    c.r(17, 29, 66, 39, rgb('#3a1c14'))
    for x in (20, 36, 52):
        c.r(x, 46, x + 11, 65, MAD2)
        c.r(x + 1, 47, x + 11, 65, MAD3)
        c.r(x + 2, 48, x + 10, 65, MAD2)
    # micrófono y papeles
    c.l([(66, 9), (66, 3), (62, 0)], TINTA, 2)
    c.r(59, 0, 63, 3, rgb('#5d6b6c'))
    c.r(9, 3, 25, 8, TINTA)
    c.r(10, 4, 24, 5, rgb('#f5dca6'))
    c.r(10, 6, 24, 7, rgb('#e9bf74'))
    c.r(16, 4, 17, 8, rgb('#d8323c'))
    return c


# --------------------------------------------------------------------------
# La jueza
# --------------------------------------------------------------------------
JW, JH, JX = 120, 92, 54
J_POSES = ['calma1', 'calma2', 'parpadeo', 'habla', 'mazo1', 'mazo2', 'chancla', 'lanza', 'risa', 'enojo']


def dibuja_mazo(c, x, y, horizontal=True):
    m1, m2, m3 = rgb('#b4632f'), rgb('#7d3d22'), rgb('#e09a5a')
    k = Capa(c.w, c.h)
    if horizontal:
        k.r(x - 14, y + 3, x, y + 5, m2)
        k.r(x, y - 3, x + 9, y + 11, m1)
        k.r(x, y - 3, x + 9, y - 1, m3)
        k.r(x, y + 1, x + 9, y + 2, ORO)
        k.r(x, y + 9, x + 9, y + 11, m2)
    else:
        k.l([(x, y), (x + 6, y - 16)], m2, 3)
        k.p([(x - 3, y - 21), (x + 12, y - 15), (x + 8, y - 6), (x - 7, y - 12)], m1)
        k.l([(x - 3, y - 20), (x + 11, y - 15)], m3, 2)
        k.l([(x, y - 18), (x - 4, y - 10)], ORO, 2)
    k.contorno()
    c.pega(k)


def dibuja_chancla(c, x, y, ang=0):
    k = Capa(c.w, c.h)
    k.e(x - 5, y - 24, x + 5, y - 10, rgb('#ff4fa0'))
    k.r(x - 4, y - 18, x + 4, y - 5, rgb('#ff4fa0'))
    k.e(x - 4, y - 10, x + 4, y, rgb('#ff4fa0'))
    k.e(x - 3, y - 22, x + 3, y - 12, rgb('#ff8fc2'))
    k.l([(x - 5, y - 11), (x, y - 18), (x + 5, y - 11)], rgb('#35c4b5'), 2)
    k.contorno()
    if ang:
        k.gira(ang, (x, y - 10))
    c.pega(k)


def cabeza_jueza(c, cx, cy, o, ce, b):
    piel, cano, cano2 = rgb('#c08052'), rgb('#e9e2ea'), rgb('#b9aabf')
    # chongo con lápiz
    c.e(cx - 10, cy - 33, cx + 10, cy - 15, cano)
    c.dentro(lambda t: t.e(cx - 7, cy - 30, cx + 13, cy - 11, cano2))
    c.dentro(lambda t: t.e(cx - 10, cy - 33, cx + 7, cy - 18, cano))
    c.l([(cx - 16, cy - 20), (cx + 15, cy - 30)], rgb('#ffb02e'), 2)
    c.r(cx + 14, cy - 31, cx + 16, cy - 29, rgb('#ff8fb4'))
    c.px(TINTA, (cx - 17, cy - 20), (cx - 17, cy - 19))
    cabeza_base(c, cx, cy, piel, rx=17, ry=17)
    # pelo
    c.dentro(lambda t: t.p([(cx - 20, cy + 2), (cx - 18, cy - 20), (cx + 19, cy - 20), (cx + 20, cy + 2),
                            (cx + 13, cy - 7), (cx + 2, cy - 11), (cx - 11, cy - 7)], cano))
    c.l([(cx - 12, cy - 12), (cx - 5, cy - 16)], cano2)
    c.l([(cx + 5, cy - 16), (cx + 13, cy - 11)], cano2)
    c.l([(cx - 2, cy - 12), (cx, cy - 16)], cano2)
    # aretes
    for x in (cx - 18, cx + 17):
        c.e(x - 1, cy + 8, x + 2, cy + 12, ORO)
    ojos(c, cx, cy, o)
    cejas(c, cx, cy, ce, rgb('#8a7a94'), grosor=2, alto=-6)
    # arrugas y chapitas
    s = oscuro(piel, .28)
    c.l([(cx - 13, cy + 7), (cx - 10, cy + 9)], s)
    c.l([(cx + 15, cy + 7), (cx + 12, cy + 9)], s)
    for x in (cx - 11, cx + 13):
        c.dentro(lambda t, x=x: t.e(x - 3, cy + 4, x + 3, cy + 8, rgb('#d9755c')))
    # lentes de media luna
    a = rgb('#d8323c')
    for x in (cx - 6, cx + 8):
        c.l([(x - 5, cy + 3), (x + 5, cy + 3), (x + 4, cy + 7), (x + 2, cy + 8), (x - 2, cy + 8), (x - 4, cy + 7), (x - 5, cy + 3)], a)
    c.l([(cx - 1, cy + 4), (cx + 3, cy + 4)], a)
    c.l([(cx - 11, cy + 3), (cx - 17, cy + 1)], a)
    c.l([(cx + 13, cy + 3), (cx + 17, cy + 1)], a)
    boca(c, cx, cy + 12, b)


J_EXPR = {'calma1': ('normal', 'recta', 'seria'), 'calma2': ('normal', 'recta', 'seria'),
          'parpadeo': ('cerrado', 'recta', 'seria'), 'habla': ('normal', 'alta', 'habla'),
          'mazo1': ('furia', 'furia', 'habla'), 'mazo2': ('furia', 'furia', 'grito'),
          'chancla': ('furia', 'furia', 'mueca'), 'lanza': ('furia', 'furia', 'grito'),
          'risa': ('feliz', 'alta', 'risa'), 'enojo': ('furia', 'furia', 'triste')}


def jueza(pose):
    c = Capa(JW, JH)
    cx = JX
    toga, toga2, luz = rgb('#3b2350'), rgb('#26143a'), rgb('#5f3d7d')
    piel = rgb('#c08052')
    t = Capa(JW, JH)
    t.r(cx - 5, 46, cx + 6, 60, oscuro(piel, .28))
    t.p([(cx - 9, 55), (cx + 10, 55), (cx + 25, 61), (cx + 31, 92), (cx - 30, 92), (cx - 24, 61)], toga)
    t.dentro(lambda q: q.p([(cx + 10, 60), (cx + 32, 60), (cx + 32, 92), (cx + 15, 92)], toga2))
    for x in (cx - 18, cx - 12, cx + 14, cx + 20):
        t.l([(x, 64), (x + (x - cx) // 8, 92)], luz if x < cx else toga)
    # cuello de encaje
    t.p([(cx - 10, 54), (cx + 11, 54), (cx + 7, 63), (cx + 1, 78), (cx - 6, 63)], BLANCO)
    for k in range(3):
        t.l([(cx - 5 + k, 61 + k * 5), (cx + 6 - k, 61 + k * 5)], rgb('#cdbcc8'))
    t.px(rgb('#cdbcc8'), (cx - 8, 57), (cx - 5, 57), (cx + 5, 57), (cx + 8, 57))
    t.contorno()
    dy = 1 if pose == 'calma2' else 0
    c.pega(t, 0, dy) if dy else c.pega(t)
    cab = Capa(JW, JH)
    o, ce, b = J_EXPR[pose]
    mx = {'mazo2': 2, 'lanza': 4, 'chancla': -2}.get(pose, 0)
    cabeza_jueza(cab, cx + mx, 36 + dy + (2 if pose == 'mazo2' else 0), o, ce, b)
    cab.contorno()
    c.pega(cab)

    def brazo(pts, mano=True):
        k = Capa(JW, JH)
        (hx, hy), (ex, ey), (px, py) = pts
        k.l([(hx, hy), (ex, ey)], toga, 11)
        k.e(hx - 5, hy - 5, hx + 5, hy + 5, toga)
        k.e(ex - 5, ey - 5, ex + 5, ey + 5, toga)
        qx, qy = ex + (px - ex) * .7, ey + (py - ey) * .7
        k.l([(ex, ey), (qx, qy)], toga, 12)
        k.dentro(lambda q: q.l([(hx, hy + 5), (ex, ey + 5), (qx, qy + 5)], toga2, 3))
        k.contorno()
        m = Capa(JW, JH)
        m.e(px - 4, py - 4, px + 4, py + 4, piel)
        m.contorno()
        return k, m
    hom = (cx + 22, 66)
    if pose == 'mazo1':
        k, m = brazo([hom, (cx + 37, 62), (cx + 36, 44)])
        c.pega(k)
        dibuja_mazo(c, cx + 36, 42, False)
        c.pega(m)
    elif pose == 'mazo2':
        k, m = brazo([hom, (cx + 33, 74), (cx + 41, 80)])
        c.pega(k)
        dibuja_mazo(c, cx + 53, 76)
        c.pega(m)
    elif pose == 'chancla':
        k, m = brazo([hom, (cx + 37, 62), (cx + 34, 42)])
        c.pega(k)
        dibuja_chancla(c, cx + 35, 40, -18)
        c.pega(m)
    elif pose == 'lanza':
        k, m = brazo([hom, (cx + 37, 66), (cx + 52, 72)])
        c.pega(k).pega(m)
    else:
        k, m = brazo([hom, (cx + 30, 84), (cx + 34, 87)])
        c.pega(k)
        dibuja_mazo(c, cx + 48, 80)
        c.pega(m)
    return c


def secretario(pose):
    """El secretario de acuerdos, dormido sobre los expedientes. 56 x 50."""
    c = Capa(56, 50)
    piel, pelo = rgb('#cf9560'), rgb('#3a2430')
    random.seed(7)
    d = 1 if pose == 'duerme2' else 0
    cuerpo = Capa(56, 50)
    if pose == 'despierto':
        cuerpo.p([(16, 49), (17, 34), (24, 30), (33, 30), (40, 34), (41, 49)], rgb('#8fb7d9'))
        cuerpo.p([(26, 30), (31, 30), (29, 42), (28, 42)], rgb('#d8323c'))
        cuerpo.contorno()
        h = Capa(56, 50)
        h.e(17, 8, 39, 31, piel)
        h.e(16, 5, 40, 17, pelo)
        h.r(16, 11, 19, 20, pelo)
        h.r(37, 11, 40, 20, pelo)
        ojos(h, 27, 20, 'normal', sep=(-5, 7))
        h.l([(20, 14), (25, 13)], pelo, 2)
        h.l([(32, 13), (37, 14)], pelo, 2)
        boca(h, 27, 26, 'habla')
        h.contorno()
        c.pega(cuerpo).pega(h)
        pila(c, 2, 49, 2, 13)
        pila(c, 42, 49, 3, 12)
    else:
        cuerpo.p([(22, 49), (24, 36 + d), (33, 32 + d), (45, 36 + d), (49, 49)], rgb('#8fb7d9'))
        cuerpo.contorno()
        h = Capa(56, 50)
        h.e(12, 20 + d, 36, 40 + d, piel)
        h.e(16, 16 + d, 39, 31 + d, pelo)
        h.l([(15, 32 + d), (19, 33 + d)], TINTA, 2)
        h.l([(25, 33 + d), (29, 32 + d)], TINTA, 2)
        h.e(19, 35 + d, 23, 38 + d, BOCA_S)
        h.px(rgb('#8fe3ff'), (23, 38 + d), (24, 39 + d), (24, 40 + d))
        h.contorno()
        c.pega(cuerpo)
        c.pega(h)
        pila(c, 5, 49, 2, 33)
    return c


BOCA_S = rgb('#7a1f33')


def publico():
    """Cabezas del público, de espaldas. 8 cuadros de 34 x 34."""
    out = []
    def base(piel, pelo, ropa):
        c = Capa(34, 34)
        c.p([(2, 34), (5, 26), (12, 23), (22, 23), (29, 26), (32, 34)], ropa)
        c.e(8, 6, 26, 27, piel)
        c.e(7, 3, 27, 22, pelo)
        return c
    n = lambda h: oscuro(rgb(h), .35)
    a = base(n('#b97a4c'), n('#2d1b2e'), n('#2456b8'))                    # sombrero
    a.e(0, 9, 33, 17, n('#f6d58a')); a.e(8, 1, 25, 14, n('#f6d58a')); a.r(8, 9, 25, 11, n('#d8323c'))
    b = base(n('#d9a06b'), n('#5a2d1c'), n('#e6006f'))                    # trenzas
    b.l([(8, 18), (5, 31)], n('#5a2d1c'), 5); b.l([(26, 18), (29, 31)], n('#5a2d1c'), 5)
    b.r(3, 28, 7, 30, n('#ffcf3a')); b.r(27, 28, 31, 30, n('#ffcf3a'))
    d = base(n('#c08052'), n('#2d1b2e'), n('#1fa36b'))                    # gorra
    d.e(7, 2, 27, 18, n('#d8323c')); d.r(13, 14, 21, 17, n('#2d1b2e')); d.r(14, 12, 20, 13, n('#fff3d6'))
    e = base(n('#e8b58a'), n('#7b3b25'), n('#ffb02e'))                    # chongo
    e.e(11, -3, 23, 8, n('#7b3b25')); e.r(12, 5, 22, 6, n('#ff4fa0'))
    f = base(n('#b97a4c'), n('#e9e2ea'), n('#7a3550'))                    # canas y calva
    f.e(11, 3, 23, 13, n('#b97a4c'))
    g = base(n('#1fa36b'), n('#1fa36b'), n('#2f4fa8'))                    # mascara con agujetas
    for y in range(7, 25, 4):
        g.l([(14, y), (20, y + 3)], n('#fff0c9')); g.l([(20, y), (14, y + 3)], n('#fff0c9'))
    h = base(n('#c98a5a'), n('#2d1b2e'), n('#35c4b5'))                    # chinos
    for k in range(40):
        x, y = random.randint(5, 28), random.randint(2, 20)
        h.e(x - 2, y - 2, x + 2, y + 2, n('#2d1b2e') if k % 3 else n('#5b3a5e'))
    i = base(n('#d9a06b'), n('#2d1b2e'), n('#fff3d6'))                    # audífonos
    i.l([(7, 14), (9, 5), (17, 1), (25, 5), (27, 14)], n('#ff4fa0'), 2)
    i.r(4, 12, 8, 20, n('#ff4fa0')); i.r(26, 12, 30, 20, n('#ff4fa0'))
    for k in (a, b, d, e, f, g, h, i):
        k.contorno()
        out.append(k)
    return out


def perrito():
    """El perrito que se mete al juzgado. 4 cuadros de 34 x 26."""
    out = []
    p, p2 = rgb('#d99a52'), rgb('#f4dcae')
    for k in range(4):
        c = Capa(34, 26)
        a = (0, 2, 0, -2)[k]
        for x, s in ((9, 1), (13, -1), (20, 1), (24, -1)):
            c.r(x + a * s // 1, 16, x + 2 + a * s // 1, 23, oscuro(p, .15 if s > 0 else .35))
        c.e(6, 9, 27, 19, p)
        c.e(9, 13, 24, 19, p2)
        c.l([(7, 12), (3, 7 - (k % 2) * 2), (4, 4 - (k % 2) * 2)], p, 3)
        y = (0, 1, 0, 1)[k]
        c.e(21, 3 + y, 32, 13 + y, p)
        c.p([(22, 5 + y), (21, 12 + y), (25, 8 + y)], oscuro(p, .35))
        c.e(28, 7 + y, 33, 12 + y, p2)
        c.r(32, 7 + y, 33, 8 + y, TINTA)
        c.r(27, 6 + y, 28, 7 + y, TINTA)
        c.r(20, 12 + y, 24, 13 + y, ROSA)
        c.contorno()
        out.append(c)
    return out


def tamalero():
    """Triciclo de los tamales. 2 cuadros de 78 x 70."""
    out = []
    for k in range(2):
        c = Capa(78, 70)
        # sombrilla
        s = Capa(78, 70)
        for n, col in enumerate(('#e6006f', '#ffcf3a', '#12a0a8', '#ffcf3a', '#e6006f')):
            s.p([(29, 4), (6 + n * 9, 20), (15 + n * 9, 20)], rgb(col))
        s.r(28, 18, 29, 34, MAD3)
        s.contorno()
        c.pega(s)
        # caja y bote
        b = Capa(78, 70)
        b.r(8, 42, 50, 56, rgb('#12a0a8'))
        b.r(8, 42, 50, 44, rgb('#6fd6d6'))
        texto(b, 13, 47, 'TAMALES', BLANCO)
        b.r(15, 24, 42, 41, rgb('#c3ccd0'))
        b.r(15, 24, 21, 41, rgb('#eef3f3'))
        b.r(37, 24, 42, 41, rgb('#8d9aa0'))
        b.e(14, 20, 43, 28, rgb('#dfe6e8'))
        b.e(26, 18, 31, 22, rgb('#5d6b6c'))
        b.contorno()
        c.pega(b)
        for q in range(3):
            c.e(20 + q * 8, 12 - q * 2 + k * 2, 25 + q * 8, 16 - q * 2 + k * 2, rgb('#fffdf4', 190))
        # señor
        m = Capa(78, 70)
        m.l([(62, 52), (58, 60 - k * 4), (63, 64 - k * 2)], rgb('#2f4fa8'), 5)
        m.l([(62, 52), (66, 58 + k * 3), (62, 64)], rgb('#22397c'), 5)
        m.p([(55, 34), (68, 34), (69, 54), (57, 54)], rgb('#fff3d6'))
        m.l([(58, 38), (50, 42)], rgb('#fff3d6'), 5)
        m.e(54, 20, 68, 35, rgb('#b97a4c'))
        m.e(48, 18, 74, 24, rgb('#f6d58a'))
        m.e(55, 11, 67, 22, rgb('#f6d58a'))
        m.r(55, 18, 67, 19, rgb('#d8323c'))
        m.r(56, 26, 57, 28, TINTA)
        m.l([(55, 31), (60, 31)], TINTA, 2)
        m.contorno()
        c.pega(m)
        # ruedas
        for x, r in ((15, 8), (43, 8), (64, 7)):
            w = Capa(78, 70)
            w.e(x - r, 60 - r, x + r, 60 + r, TINTA)
            w.e(x - r + 2, 62 - r, x + r - 2, 58 + r, rgb('#c3ccd0'))
            w.l([(x - 5, 60), (x + 5, 60)] if k else [(x - 4, 56), (x + 4, 64)], TINTA)
            w.l([(x, 55), (x, 65)] if k else [(x + 4, 56), (x - 4, 64)], TINTA)
            c.pega(w)
        out.append(c)
    return out


def papel_picado():
    """6 colores x 2 diseños, 26 x 22."""
    out = []
    for n, col in enumerate(('#e6006f', '#12a0a8', '#ff9a1f', '#7a3fb0', '#ffcf3a', '#2aa85a')):
        for dis in range(2):
            c = Capa(26, 22)
            k = rgb(col)
            c.r(1, 0, 24, 17, k)
            for x in range(1, 25, 4):
                c.p([(x, 17), (x + 3, 17), (x + 2, 20), (x + 1, 20)], k)
            c.r(1, 0, 24, 1, oscuro(k, .25))
            hoyos = Capa(26, 22)
            t = TINTA
            if dis == 0:                       # balanza
                hoyos.l([(13, 4), (13, 14)], t)
                hoyos.l([(6, 6), (19, 6)], t)
                hoyos.p([(4, 10), (9, 10), (7, 12), (6, 12)], t)
                hoyos.p([(17, 10), (22, 10), (20, 12), (19, 12)], t)
                hoyos.l([(10, 14), (16, 14)], t)
            else:                              # flor
                for a, b in ((13, 5), (13, 12), (8, 8), (18, 8)):
                    hoyos.e(a - 2, b - 2, a + 2, b + 2, t)
                hoyos.px(t, (4, 4), (5, 4), (21, 4), (20, 4), (4, 14), (5, 14), (21, 14), (20, 14))
            c.borrar(lambda z: z.im.paste(hoyos.im))
            out.append(c)
    return out


if __name__ == '__main__':
    os.makedirs('../img', exist_ok=True)
    guarda(fondo(), '../img/fondo.png')
    guarda(estrado(), '../img/estrado.png')
    guarda(atril(), '../img/atril.png')
    guarda(hoja([jueza(p) for p in J_POSES]), '../img/jueza.png')
    guarda(hoja([secretario(p) for p in ('duerme1', 'duerme2', 'despierto')]), '../img/secretario.png')
    guarda(hoja(publico()), '../img/publico.png')
    guarda(hoja(perrito()), '../img/perrito.png')
    guarda(hoja(tamalero()), '../img/tamalero.png')
    guarda(hoja(papel_picado()), '../img/papel.png')
    print({f: os.path.getsize('../img/' + f) for f in sorted(os.listdir('../img'))})
