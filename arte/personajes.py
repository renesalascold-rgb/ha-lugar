"""Dibuja a los seis litigantes (12 poses cada uno) y los guarda en img/litigantes.png.

Cuadro: 128 x 104 px, mirando a la derecha. El juego los voltea para la parte contraria.
"""
from lienzo import Capa, TINTA, rgb, oscuro, claro, hoja, guarda

W, H, CX = 128, 104, 52
POSES = ['calma1', 'calma2', 'parpadeo', 'habla', 'piensa', 'lista', 'toma', 'objeta',
         'golpe', 'gana1', 'gana2', 'pierde']

BLANCO = rgb('#fff8ea')
BOCA = rgb('#7a1f33')
LENGUA = rgb('#e8697a')


# --------------------------------------------------------------------------
# Cara
# --------------------------------------------------------------------------
def ojos(c, cx, cy, tipo, sep=(-6, 8), color=TINTA, blanco=BLANCO):
    for n, dx in enumerate(sep):
        x, y = cx + dx, cy
        if tipo in ('normal', 'furia', 'arriba', 'lado'):
            c.e(x - 3, y - 3, x + 2, y + 4, blanco)
            py = y - 2 if tipo == 'arriba' else y
            c.r(x - 1, py - 1, x + 1, py + 2, color)
            c.px(blanco, (x - 1, py - 1))
        elif tipo == 'cerrado':
            c.r(x - 3, y + 1, x + 2, y + 2, color)
        elif tipo == 'feliz':
            c.l([(x - 3, y + 2), (x - 1, y - 1), (x, y - 1), (x + 2, y + 2)], color)
            c.l([(x - 3, y + 1), (x - 1, y - 2), (x, y - 2), (x + 2, y + 1)], color)
        elif tipo == 'dolor':
            s = 1 if n == 0 else -1
            for k in (0, 1):
                c.l([(x - 3 * s, y - 3 + k), (x + 2 * s, y + k), (x - 3 * s, y + 3 + k)], color)
        elif tipo == 'triste':
            s = 1 if n == 0 else -1
            c.l([(x - 3 * s, y + 3), (x + 2 * s, y + 1)], color)
            c.l([(x - 3 * s, y + 2), (x + 2 * s, y)], color)


def cejas(c, cx, cy, tipo, color, sep=(-6, 8), grosor=2, alto=-7):
    for n, dx in enumerate(sep):
        x, y = cx + dx, cy + alto
        s = 1 if n == 0 else -1
        if tipo == 'furia':
            c.l([(x - 4 * s, y - 1), (x + 3 * s, y + 3)], color, grosor)
        elif tipo == 'pena':
            c.l([(x - 4 * s, y + 2), (x + 3 * s, y - 1)], color, grosor)
        elif tipo == 'alta':
            c.l([(x - 3, y - 2), (x + 3, y - 2)], color, grosor)
        else:
            c.l([(x - 3, y), (x + 3, y)], color, grosor)


def boca(c, cx, cy, tipo):
    x, y = cx + 1, cy
    if tipo == 'normal':
        c.l([(x - 3, y), (x + 3, y)], TINTA)
        c.px(TINTA, (x + 4, y - 1), (x - 4, y - 1))
    elif tipo == 'seria':
        c.l([(x - 3, y), (x + 3, y)], TINTA)
    elif tipo == 'habla':
        c.e(x - 4, y - 2, x + 4, y + 4, TINTA)
        c.e(x - 3, y - 1, x + 3, y + 3, BOCA)
        c.r(x - 2, y + 2, x + 2, y + 3, LENGUA)
    elif tipo == 'grito':
        c.e(x - 6, y - 4, x + 7, y + 8, TINTA)
        c.e(x - 5, y - 3, x + 6, y + 7, BOCA)
        c.r(x - 4, y - 2, x + 5, y - 1, BLANCO)
        c.e(x - 3, y + 3, x + 4, y + 7, LENGUA)
    elif tipo == 'sonrisa':
        c.p([(x - 6, y - 2), (x + 7, y - 2), (x + 4, y + 4), (x - 3, y + 4)], TINTA)
        c.p([(x - 5, y - 1), (x + 6, y - 1), (x + 3, y + 3), (x - 2, y + 3)], BLANCO)
    elif tipo == 'risa':
        c.p([(x - 7, y - 3), (x + 8, y - 3), (x + 4, y + 6), (x - 3, y + 6)], TINTA)
        c.p([(x - 6, y - 2), (x + 7, y - 2), (x + 3, y + 5), (x - 2, y + 5)], BOCA)
        c.r(x - 5, y - 2, x + 6, y - 1, BLANCO)
        c.r(x - 1, y + 3, x + 2, y + 5, LENGUA)
    elif tipo == 'mueca':
        c.l([(x - 6, y + 1), (x - 4, y - 1), (x - 2, y + 1), (x, y - 1), (x + 2, y + 1),
             (x + 4, y - 1), (x + 6, y + 1)], TINTA, 2)
    elif tipo == 'triste':
        c.l([(x - 4, y + 2), (x - 2, y), (x + 3, y), (x + 5, y + 2)], TINTA, 2)


EXPR = {  # pose: (ojos, cejas, boca)
    'calma1': ('normal', 'recta', 'normal'), 'calma2': ('normal', 'recta', 'normal'),
    'parpadeo': ('cerrado', 'recta', 'normal'), 'habla': ('normal', 'alta', 'habla'),
    'piensa': ('arriba', 'alta', 'seria'), 'lista': ('furia', 'furia', 'sonrisa'),
    'toma': ('furia', 'furia', 'seria'), 'objeta': ('furia', 'furia', 'grito'),
    'golpe': ('dolor', 'pena', 'mueca'), 'gana1': ('feliz', 'alta', 'risa'),
    'gana2': ('feliz', 'alta', 'risa'), 'pierde': ('triste', 'pena', 'triste'),
}


def cabeza_base(c, cx, cy, piel, rx=17, ry=18, orejas=True):
    s = oscuro(piel, .28)
    if orejas:
        for x in (cx - rx - 1, cx + rx - 3):
            c.e(x - 1, cy, x + 5, cy + 8, piel)
            c.px(s, (x + 1, cy + 4), (x + 2, cy + 4), (x + 2, cy + 5))
    c.e(cx - rx, cy - ry, cx + rx, cy + ry, s)
    c.dentro(lambda t: t.e(cx - rx, cy - ry - 1, cx + rx - 3, cy + ry - 3, piel))


def nariz(c, cx, cy, piel):
    s = oscuro(piel, .35)
    c.l([(cx + 3, cy + 5), (cx + 4, cy + 8)], s)
    c.px(s, (cx + 3, cy + 9), (cx + 2, cy + 9))


# --------------------------------------------------------------------------
# Cuerpo
# --------------------------------------------------------------------------
def brazo(pts, manga, piel, grosor=10, puno=BLANCO, dedo=None, fuerte=False):
    """Brazo de dos segmentos con mano. `pts`: hombro, codo, mano."""
    c = Capa(W, H)
    (hx, hy), (ex, ey), (mx, my) = pts
    g = grosor // 2
    som = oscuro(manga, .25)
    c.l([(hx, hy), (ex, ey)], manga, grosor)
    c.e(hx - g, hy - g, hx + g, hy + g, manga)
    c.e(ex - g, ey - g, ex + g, ey + g, manga)
    # antebrazo, termina antes de la mano
    qx, qy = ex + (mx - ex) * .72, ey + (my - ey) * .72
    c.l([(ex, ey), (qx, qy)], manga, grosor - 1)
    c.dentro(lambda t: t.l([(hx + 1, hy + g), (ex + 1, ey + g), (qx, qy + g - 1)], som, 3))
    c.contorno()
    m = Capa(W, H)
    px, py = ex + (mx - ex) * .8, ey + (my - ey) * .8
    if puno:
        m.l([(qx, qy), (px, py)], puno, grosor - 2)
    m.e(mx - 5, my - 5, mx + 4, my + 4, piel)
    m.dentro(lambda t: t.l([(mx - 3, my + 4), (mx + 3, my + 3)], oscuro(piel, .28), 2))
    if dedo == 'der':
        m.r(mx + 2, my - 4, mx + 12, my - 1, piel)
        m.px(oscuro(piel, .28), *[(mx + k, my - 1) for k in range(4, 13)])
    elif dedo == 'papel':
        # un escrito en alto, con sello
        h = Capa(W, H)
        h.p([(mx - 7, my - 3), (mx + 7, my - 6), (mx + 10, my - 24), (mx - 4, my - 21)], rgb('#fff6dc'))
        for k in (0, 4, 8):
            h.l([(mx - 2, my - 17 + k), (mx + 6, my - 19 + k)], rgb('#b9a68a'))
        h.r(mx + 3, my - 12, mx + 6, my - 9, rgb('#d8323c'))
        h.contorno()
        c.pega(h)
    m.contorno()
    if dedo == 'der':
        m.px(TINTA, (mx + 1, my + 1), (mx + 2, my + 1), (mx + 3, my + 1))
    c.pega(m)
    return c


def brazos(pose, f, an=21):
    """(brazo trasero, brazo delantero) para cada pose. `an`: ancho de hombros."""
    cx, y = CX, 64
    izq = [(cx - an, y), (cx - an - 4, 82), (cx - an + 2, 100)]
    der = [(cx + an, y), (cx + an + 4, 82), (cx + an - 2, 100)]
    kd = ki = None
    if pose == 'habla':
        der = [(cx + an, y), (cx + an + 9, 79), (cx + an + 17, 64)]
    elif pose == 'piensa':
        der = [(cx + an, y), (cx + an + 3, 82), (cx + 10, 56)]
    elif pose == 'lista':
        izq = [(cx - an, y), (cx - an - 3, 82), (cx + 12, 84)]
        der = [(cx + an, y), (cx + an + 3, 83), (cx - 12, 78)]
    elif pose == 'toma':
        der = [(cx + an, y), (cx + an + 14, 60), (cx + an + 9, 42)]
        kd = 'papel'
    elif pose == 'objeta':
        der = [(cx + an, y), (cx + an + 14, 64), (cx + an + 30, 61)]
        kd = 'der'
    elif pose == 'golpe':
        izq = [(cx - an, y), (cx - an - 11, 60), (cx - an - 12, 44)]
        der = [(cx + an, y), (cx + an + 11, 62), (cx + an + 15, 47)]
    elif pose in ('gana1', 'gana2'):
        s = 0 if pose == 'gana1' else 4
        izq = [(cx - an, y), (cx - an - 12, 52 - s), (cx - an - 8, 30 - s)]
        der = [(cx + an, y), (cx + an + 12, 52 - s), (cx + an + 8, 30 - s)]
    elif pose == 'pierde':
        izq = [(cx - an + 2, y + 3), (cx - an - 1, 86), (cx - an + 5, 103)]
        der = [(cx + an - 2, y + 3), (cx + an + 1, 86), (cx + an - 5, 103)]
    return (brazo(izq, f['saco'], f['piel'], f.get('grosor', 10), f.get('puno', BLANCO), ki),
            brazo(der, f['saco'], f['piel'], f.get('grosor', 10), f.get('puno', BLANCO), kd))


def torso(f, an=21):
    c = Capa(W, H)
    cx, s = CX, f['saco']
    som, luz = oscuro(s, .28), claro(s, .22)
    # cuello
    c.r(cx - 6, 44, cx + 7, 58, oscuro(f['piel'], .28))
    # saco
    c.p([(cx - 8, 54), (cx + 9, 54), (cx + an, 58), (cx + an + 4, 64), (cx + an + 1, 104),
         (cx - an - 1, 104), (cx - an - 4, 64), (cx - an, 58)], s)
    c.dentro(lambda t: t.p([(cx + 9, 60), (cx + an + 5, 60), (cx + an + 5, 104), (cx + 13, 104)], som))
    c.dentro(lambda t: t.l([(cx - an - 3, 63), (cx - an + 1, 58), (cx - 8, 55)], luz, 1))
    # camisa
    cam = f.get('camisa', BLANCO)
    c.p([(cx - 8, 53), (cx + 9, 53), (cx + 1, 84), (cx, 84)], cam)
    c.dentro(lambda t: t.p([(cx + 4, 53), (cx + 9, 53), (cx + 2, 80)], oscuro(cam, .14)))
    f['torso'](c, cx, s, som, luz)
    c.contorno()
    return c


def solapas(c, cx, color, linea=None):
    """Solapas del saco; `linea` les pone un bies."""
    izq = [(cx - 9, 54), (cx - 15, 62), (cx - 10, 66), (cx - 13, 69), (cx, 88)]
    der = [(cx + 10, 54), (cx + 16, 62), (cx + 11, 66), (cx + 14, 69), (cx + 1, 88)]
    for q in (izq, der):
        c.p(q, color)
        c.l(q + [q[0]], TINTA if linea is None else linea)
    c.l([(cx, 86), (cx, 104)], TINTA)
    c.r(cx + 2, 94, cx + 3, 95, rgb('#ffe78a'))


def corbata(c, cx, color, rayas=None):
    c.p([(cx - 3, 56), (cx + 4, 56), (cx + 2, 60), (cx - 1, 60)], color)
    c.p([(cx - 1, 60), (cx + 2, 60), (cx + 5, 80), (cx, 87), (cx - 4, 80)], color)
    c.px(TINTA, (cx - 1, 61), (cx, 61), (cx + 1, 61), (cx + 2, 61))
    if rayas:
        for k in (66, 71, 76, 81):
            c.l([(cx - 3, k + 2), (cx + 4, k - 1)], rayas)


# --------------------------------------------------------------------------
# Los litigantes
# --------------------------------------------------------------------------
def zoila(c, cx, cy, p, o, ce, b):
    """Lic. Zoila Defensa: trenzas con listones."""
    pelo, brillo = rgb('#2d1b2e'), rgb('#5b3a5e')
    rosa, nar = rgb('#ff4fa0'), rgb('#ffb02e')
    piel = p['piel']
    # trenzas detras de las orejas, caen al frente
    for s, x in ((-1, cx - 20), (1, cx + 20)):
        for k in range(4):
            y = cy + 8 + k * 8
            c.e(x - 5, y, x + 4, y + 9, pelo)
            c.px(brillo, (x - 2, y + 2), (x - 1, y + 2), (x, y + 3))
            if k % 2:
                c.l([(x - 4, y + 2), (x + 3, y + 6)], rosa, 2)
        y = cy + 40
        c.p([(x - 4, y), (x + 3, y), (x + 5, y + 6), (x - 6, y + 6)], nar)
        c.r(x - 3, y - 1, x + 2, y + 1, rosa)
    cabeza_base(c, cx, cy, piel)
    # pelo con raya en medio
    c.dentro(lambda t: t.p([(cx - 20, cy + 1), (cx - 18, cy - 20), (cx + 19, cy - 20), (cx + 20, cy + 1),
                            (cx + 14, cy - 5), (cx + 3, cy - 12), (cx - 10, cy - 5)], pelo))
    c.e(cx - 18, cy - 20, cx + 18, cy - 6, pelo)
    c.p([(cx - 17, cy - 12), (cx + 2, cy - 16), (cx - 15, cy + 1), (cx - 18, cy + 2)], pelo)
    c.p([(cx + 17, cy - 12), (cx + 2, cy - 16), (cx + 16, cy + 1), (cx + 18, cy + 2)], pelo)
    c.l([(cx + 2, cy - 20), (cx + 2, cy - 13)], oscuro(piel, .3))
    c.l([(cx - 12, cy - 15), (cx - 4, cy - 18)], brillo)
    c.l([(cx + 8, cy - 18), (cx + 14, cy - 14)], brillo)
    # flor
    for dx, dy in ((0, -3), (3, 0), (0, 3), (-3, 0)):
        c.e(cx - 15 + dx - 2, cy - 13 + dy - 2, cx - 15 + dx + 2, cy - 13 + dy + 2, rosa)
    c.e(cx - 16, cy - 14, cx - 14, cy - 12, nar)
    # aretes
    for x in (cx - 18, cx + 17):
        c.e(x - 2, cy + 8, x + 2, cy + 13, rgb('#ffcf3a'))
        c.px(piel, (x, cy + 10), (x, cy + 11))
    ojos(c, cx, cy + 1, o)
    cejas(c, cx, cy + 1, ce, pelo)
    nariz(c, cx, cy, piel)
    boca(c, cx, cy + 12, b)
    if b in ('normal', 'seria'):
        c.l([(cx - 1, cy + 13), (cx + 3, cy + 13)], rgb('#c8385a'))


def torso_zoila(c, cx, s, som, luz):
    solapas(c, cx, claro(s, .12))
    # bordado de flores
    for x, y, col in ((cx - 14, 76, '#ffb02e'), (cx - 12, 86, '#35c4b5'), (cx - 15, 96, '#ffe45c'),
                      (cx + 14, 78, '#35c4b5'), (cx + 13, 90, '#ffb02e')):
        k = rgb(col)
        c.px(k, (x, y - 1), (x - 1, y), (x + 1, y), (x, y + 1), (x - 2, y), (x + 2, y), (x, y - 2), (x, y + 2))
        c.px(BLANCO, (x, y))
    # collar
    for k, x in enumerate(range(cx - 6, cx + 9, 3)):
        c.r(x, 57 + (2 if 0 < k < 4 else 0), x + 1, 58 + (2 if 0 < k < 4 else 0), rgb('#e23b4e'))


def aquiles(c, cx, cy, p, o, ce, b):
    """Lic. Aquiles Demando: bigotón y copete."""
    pelo, brillo, piel = rgb('#2a1c22'), rgb('#6a4a4e'), p['piel']
    cabeza_base(c, cx, cy, piel)
    # patillas y copete
    c.dentro(lambda t: t.r(cx - 19, cy - 8, cx - 14, cy + 5, pelo))
    c.dentro(lambda t: t.r(cx + 15, cy - 8, cx + 19, cy + 5, pelo))
    c.e(cx - 18, cy - 21, cx + 12, cy - 6, pelo)
    c.e(cx - 6, cy - 27, cx + 20, cy - 8, pelo)
    c.l([(cx - 2, cy - 23), (cx + 8, cy - 25), (cx + 15, cy - 21)], brillo, 2)
    c.l([(cx - 13, cy - 15), (cx - 4, cy - 18)], brillo)
    ojos(c, cx, cy + 1, o)
    cejas(c, cx, cy + 1, ce, pelo, grosor=3)
    c.e(cx, cy + 3, cx + 7, cy + 9, oscuro(piel, .18))
    c.e(cx, cy + 2, cx + 6, cy + 8, piel)
    if b in ('habla', 'grito', 'risa'):
        boca(c, cx, cy + 14, 'grito' if b == 'grito' else 'habla')
    elif b == 'triste':
        boca(c, cx, cy + 15, 'triste')
    # bigote de manubrio
    d = 2 if b == 'triste' else (-1 if b in ('risa', 'sonrisa', 'grito') else 0)
    c.p([(cx + 3, cy + 8), (cx - 6, cy + 9), (cx - 14, cy + 12 + d), (cx - 17, cy + 8 + d * 2),
         (cx - 14, cy + 15 + d), (cx - 5, cy + 14), (cx + 3, cy + 12)], pelo)
    c.p([(cx + 3, cy + 8), (cx + 11, cy + 9), (cx + 18, cy + 12 + d), (cx + 21, cy + 8 + d * 2),
         (cx + 19, cy + 15 + d), (cx + 10, cy + 14), (cx + 3, cy + 12)], pelo)
    c.l([(cx - 7, cy + 11), (cx, cy + 10)], brillo)
    c.l([(cx + 7, cy + 10), (cx + 13, cy + 11)], brillo)


def torso_aquiles(c, cx, s, som, luz):
    hilo = rgb('#ffe9b8')
    solapas(c, cx, oscuro(s, .12), None)
    # grecas tipo charro
    for x0, sg in ((cx - 16, 1), (cx + 17, -1)):
        for k in range(3):
            y = 74 + k * 10
            c.l([(x0, y), (x0 + 4 * sg, y + 3), (x0, y + 6)], hilo)
            c.px(hilo, (x0 - 2 * sg, y + 3))
    # moño
    r1, r2 = rgb('#d8323c'), rgb('#8e1f34')
    c.p([(cx, 58), (cx - 12, 53), (cx - 11, 66)], r1)
    c.p([(cx + 1, 58), (cx + 13, 53), (cx + 12, 66)], r1)
    c.p([(cx - 1, 60), (cx - 6, 76), (cx - 1, 72)], r2)
    c.p([(cx + 2, 60), (cx + 7, 76), (cx + 2, 72)], r2)
    c.r(cx - 2, 56, cx + 3, 62, r2)
    c.l([(cx - 11, 54), (cx - 3, 58)], claro(r1, .4))
    c.l([(cx + 12, 54), (cx + 5, 58)], claro(r1, .4))


def armando(c, cx, cy, p, o, ce, b):
    """Lic. Armando Pleitos: el litigante enmascarado."""
    m, m2, cr = rgb('#1fa36b'), rgb('#137a55'), rgb('#fff0c9')
    cabeza_base(c, cx, cy, m, rx=18, ry=19, orejas=False)
    c.dentro(lambda t: t.e(cx - 18, cy - 20, cx + 14, cy + 15, m))
    # antifaz crema con picos
    c.dentro(lambda t: t.p([(cx - 15, cy - 1), (cx - 12, cy - 8), (cx - 3, cy - 5), (cx + 1, cy - 2),
                            (cx + 5, cy - 5), (cx + 14, cy - 8), (cx + 17, cy - 1), (cx + 13, cy + 7),
                            (cx + 4, cy + 5), (cx + 1, cy + 8), (cx - 2, cy + 5), (cx - 11, cy + 7)], cr))
    # boca
    c.e(cx - 8, cy + 8, cx + 11, cy + 18, cr)
    c.e(cx - 6, cy + 9, cx + 9, cy + 17, p['piel'])
    # signo § en la frente
    for x, y in ((1, -17), (2, -17), (3, -17), (0, -16), (1, -15), (2, -14), (0, -13), (3, -13),
                 (1, -12), (2, -11), (3, -10), (0, -9), (1, -9), (2, -9)):
        c.px(cr, (cx + x, cy + y))
        c.px(cr, (cx + x + 1, cy + y))
    # costura
    for k in range(-14, -8, 2):
        c.px(m2, (cx - 10, cy + k), (cx + 13, cy + k))
    ojos(c, cx, cy, o)
    if ce == 'furia':
        c.l([(cx - 12, cy - 6), (cx - 2, cy - 2)], TINTA, 2)
        c.l([(cx + 14, cy - 6), (cx + 4, cy - 2)], TINTA, 2)
    boca(c, cx, cy + 12, 'habla' if b == 'grito' else b)


def torso_armando(c, cx, s, som, luz):
    solapas(c, cx, claro(s, .15))
    corbata(c, cx, rgb('#ffb02e'), rgb('#d8323c'))
    # cinturón de campeón asomando
    c.r(cx - 27, 97, cx + 27, 104, rgb('#ffcf3a'))
    c.e(cx - 8, 93, cx + 9, 107, rgb('#ffe78a'))
    c.r(cx - 1, 96, cx + 2, 102, rgb('#d8323c'))


def clara(c, cx, cy, p, o, ce, b):
    """Lic. Clara Evidencia: lentes redondos y fleco."""
    pelo, brillo, piel = rgb('#7b3b25'), rgb('#b8643a'), p['piel']
    # melena
    c.e(cx - 22, cy - 22, cx + 22, cy + 16, pelo)
    c.r(cx - 22, cy - 2, cx + 22, cy + 14, pelo)
    c.p([(cx - 22, cy + 12), (cx - 24, cy + 18), (cx - 12, cy + 17), (cx - 12, cy + 8)], pelo)
    c.p([(cx + 22, cy + 12), (cx + 24, cy + 18), (cx + 13, cy + 17), (cx + 13, cy + 8)], pelo)
    c.dentro(lambda t: t.r(cx + 17, cy - 4, cx + 24, cy + 18, oscuro(pelo, .3)))
    k = Capa(W, H)
    cabeza_base(k, cx, cy, piel, rx=16, ry=17, orejas=False)
    c.pega(k)
    # fleco recto
    c.p([(cx - 17, cy - 6), (cx - 15, cy - 19), (cx + 15, cy - 19), (cx + 17, cy - 6)], pelo)
    for x in range(cx - 14, cx + 16, 6):
        c.l([(x, cy - 7), (x + 1, cy - 14)], oscuro(pelo, .3))
    c.l([(cx - 14, cy - 15), (cx - 5, cy - 18), (cx + 6, cy - 18)], brillo, 2)
    # pasador
    c.r(cx + 10, cy - 13, cx + 17, cy - 11, rgb('#ffe45c'))
    ojos(c, cx, cy + 2, o, sep=(-6, 9))
    if ce in ('furia', 'pena'):
        cejas(c, cx, cy + 2, ce, oscuro(pelo, .4), sep=(-6, 9), alto=-8)
    # lentes
    a = rgb('#12a0a8')
    for x in (cx - 6, cx + 9):
        for q, col in ((8, a),):
            t = Capa(W, H)
            t.e(x - q, cy + 2 - q, x + q - 1, cy + 3 + q - 1, col)
            t.borrar(lambda z: z.e(x - q + 2, cy + 4 - q, x + q - 3, cy + 1 + q - 1, TINTA))
            c.pega(t)
        c.px(BLANCO, (x + 4, cy - 3), (x + 5, cy - 2))
    c.r(cx + 1, cy + 1, cx + 2, cy + 2, a)
    nariz(c, cx, cy + 1, piel)
    boca(c, cx, cy + 13, b)


def torso_clara(c, cx, s, som, luz):
    solapas(c, cx, claro(s, .14))
    corbata(c, cx, rgb('#e6006f'))
    # gafete
    c.r(cx - 18, 78, cx - 9, 89, BLANCO)
    c.r(cx - 18, 78, cx - 9, 80, rgb('#e6006f'))
    c.r(cx - 16, 82, cx - 13, 86, rgb('#c98a5a'))
    c.l([(cx - 11, 83), (cx - 11, 83)], TINTA)
    c.l([(cx - 12, 85), (cx - 10, 85)], TINTA)


def maximo(c, cx, cy, p, o, ce, b):
    """Lic. Máximo Recurso: colmillo retorcido y sombrero."""
    cano, gris, piel = rgb('#f3ead8'), rgb('#c9b9a8'), p['piel']
    cabeza_base(c, cx, cy, piel)
    c.e(cx - 20, cy - 8, cx - 12, cy + 6, cano)
    c.e(cx + 13, cy - 8, cx + 20, cy + 6, cano)
    # barba
    c.dentro(lambda t: t.p([(cx - 18, cy + 4), (cx - 11, cy + 8), (cx - 3, cy + 7), (cx + 8, cy + 7),
                            (cx + 14, cy + 8), (cx + 19, cy + 4), (cx + 19, cy + 22), (cx - 18, cy + 22)], cano))
    c.p([(cx - 12, cy + 13), (cx + 14, cy + 13), (cx + 6, cy + 24), (cx + 1, cy + 26), (cx - 5, cy + 23)], cano)
    c.l([(cx - 2, cy + 21), (cx + 1, cy + 24)], gris)
    c.l([(cx + 6, cy + 20), (cx + 4, cy + 23)], gris)
    ojos(c, cx, cy + 1, o)
    cejas(c, cx, cy + 1, ce, cano, grosor=3, alto=-6)
    c.e(cx, cy + 3, cx + 7, cy + 9, oscuro(piel, .22))
    c.e(cx, cy + 2, cx + 6, cy + 8, claro(piel, .1))
    c.l([(cx - 12, cy + 6), (cx - 10, cy + 8)], oscuro(piel, .3))
    boca(c, cx, cy + 13, b if b != 'grito' else 'habla')
    # bigote
    c.p([(cx + 3, cy + 8), (cx - 7, cy + 12), (cx - 3, cy + 12), (cx + 3, cy + 11),
         (cx + 9, cy + 12), (cx + 14, cy + 12)], gris)
    # sombrero de palma
    paja, pajas = rgb('#f6d58a'), rgb('#c9974a')
    s = Capa(W, H)
    s.e(cx - 29, cy - 15, cx + 31, cy - 5, paja)
    s.dentro(lambda t: t.e(cx - 29, cy - 11, cx + 31, cy - 3, pajas))
    s.dentro(lambda t: t.e(cx - 29, cy - 15, cx + 31, cy - 8, paja))
    s.p([(cx - 14, cy - 10), (cx - 12, cy - 26), (cx - 4, cy - 29), (cx + 2, cy - 26), (cx + 8, cy - 29),
         (cx + 15, cy - 26), (cx + 17, cy - 10)], paja)
    s.dentro(lambda t: t.p([(cx + 9, cy - 10), (cx + 9, cy - 30), (cx + 18, cy - 26), (cx + 18, cy - 10)], oscuro(paja, .2)))
    s.r(cx - 14, cy - 15, cx + 17, cy - 11, rgb('#b32237'))
    for k in range(cx - 11, cx + 15, 5):
        s.px(pajas, (k, cy - 20), (k + 1, cy - 19), (k + 2, cy - 22))
    s.contorno()
    c.pega(s)


def torso_maximo(c, cx, s, som, luz):
    """Guayabera."""
    c.p([(cx - 8, 53), (cx + 9, 53), (cx + 2, 104), (cx - 1, 104)], s)
    g = oscuro(s, .2)
    c.p([(cx - 9, 54), (cx - 1, 60), (cx - 7, 67), (cx - 14, 58)], claro(s, .2))
    c.p([(cx + 10, 54), (cx + 2, 60), (cx + 8, 67), (cx + 15, 58)], claro(s, .2))
    c.l([(cx - 14, 58), (cx - 7, 67), (cx - 1, 60)], TINTA)
    c.l([(cx + 15, 58), (cx + 8, 67), (cx + 2, 60)], TINTA)
    for x in (cx - 13, cx - 11, cx - 9, cx + 9, cx + 11, cx + 13):
        c.l([(x, 68), (x, 104)], g)
    c.l([(cx, 62), (cx, 104)], g)
    for y in (70, 80, 90, 100):
        c.r(cx - 1, y, cx + 1, y + 1, rgb('#b98a52'))
    c.r(cx - 19, 80, cx - 15, 81, g)
    # corbata de bolo
    c.e(cx - 3, 58, cx + 3, 64, rgb('#12a0a8'))
    c.px(BLANCO, (cx - 1, 60))
    c.l([(cx - 1, 64), (cx - 3, 76)], rgb('#5a2d1c'))
    c.l([(cx + 1, 64), (cx + 3, 76)], rgb('#5a2d1c'))


def axel(c, cx, cy, p, o, ce, b):
    """Lic. Axel Olote: un ajolote con cédula profesional."""
    piel, rosa, fu = p['piel'], rgb('#ff5f9e'), rgb('#d92c7a')
    caen = b == 'triste'
    alza = b in ('risa', 'grito')
    for s in (-1, 1):
        bx = cx + s * 15
        for k, (dx, dy) in enumerate(((15, -16), (19, -5), (16, 6))):
            if caen:
                dy += 12
            if alza:
                dy -= 4
            x2, y2 = bx + s * dx, cy + dy
            by = cy - 6 + k * 6
            c.l([(bx, by), (x2, y2)], rosa, 5)
            c.e(x2 - 3, y2 - 3, x2 + 3, y2 + 3, rosa)
            for q in (.35, .6, .85):
                x3, y3 = bx + s * dx * q, by + (y2 - by) * q
                c.l([(x3, y3 + 3), (x3 + s * 2, y3 + 6)], fu, 2)
    cabeza_base(c, cx, cy, piel, rx=21, ry=17, orejas=False)
    # cachetes
    for x in (cx - 13, cx + 15):
        c.dentro(lambda t, x=x: t.e(x - 4, cy + 5, x + 4, cy + 10, rgb('#ff8fb4')))
    for x, y in ((cx - 6, cy - 12), (cx + 7, cy - 13), (cx, cy - 9), (cx + 12, cy - 9)):
        c.px(rosa, (x, y), (x + 1, y))
    sep = (-11, 13)
    if o in ('normal', 'furia', 'arriba'):
        for dx in sep:
            y = cy + (-2 if o == 'arriba' else 0)
            c.e(cx + dx - 3, y - 3, cx + dx + 2, y + 3, TINTA)
            c.px(BLANCO, (cx + dx - 1, y - 2), (cx + dx - 2, y - 1), (cx + dx - 1, y - 1))
    else:
        ojos(c, cx, cy, o, sep=sep)
    if ce == 'furia':
        c.l([(cx - 16, cy - 7), (cx - 7, cy - 3)], fu, 2)
        c.l([(cx + 18, cy - 7), (cx + 9, cy - 3)], fu, 2)
    elif ce == 'pena':
        c.l([(cx - 15, cy - 4), (cx - 8, cy - 7)], fu, 2)
        c.l([(cx + 17, cy - 4), (cx + 10, cy - 7)], fu, 2)
    if b in ('normal', 'seria'):
        c.l([(cx - 7, cy + 7), (cx - 4, cy + 9), (cx + 6, cy + 9), (cx + 9, cy + 7)], TINTA)
    elif b == 'sonrisa':
        c.l([(cx - 10, cy + 5), (cx - 5, cy + 10), (cx + 7, cy + 10), (cx + 12, cy + 5)], TINTA, 2)
    else:
        boca(c, cx, cy + 8, b)


def torso_axel(c, cx, s, som, luz):
    solapas(c, cx, claro(s, .14))
    corbata(c, cx, rgb('#ffe45c'), rgb('#1fa36b'))
    c.p([(cx - 17, 76), (cx - 9, 76), (cx - 11, 70), (cx - 13, 74), (cx - 15, 70)], rgb('#ff8fb4'))


PERSONAJES = [
    dict(id='zoila', cabeza=zoila, torso=torso_zoila, piel=rgb('#c98a5a'), saco=rgb('#d6106c'), an=20),
    dict(id='aquiles', cabeza=aquiles, torso=torso_aquiles, piel=rgb('#d9a06b'), saco=rgb('#a65a24'), an=23, grosor=11),
    dict(id='armando', cabeza=armando, torso=torso_armando, piel=rgb('#bf7d4e'), saco=rgb('#2f4fa8'), an=26, grosor=13),
    dict(id='clara', cabeza=clara, torso=torso_clara, piel=rgb('#e8b58a'), saco=rgb('#14897f'), an=19),
    dict(id='maximo', cabeza=maximo, torso=torso_maximo, piel=rgb('#b97a4c'), saco=rgb('#f7ecd4'), an=22, puno=None),
    dict(id='axel', cabeza=axel, torso=torso_axel, piel=rgb('#ffb3cb'), saco=rgb('#5c3a86'), an=19, grosor=9),
]


def cuadro(f, pose):
    c = Capa(W, H)
    an = f.get('an', 21)
    bi, bd = brazos(pose, f, an)
    t = torso(f, an)
    dx = dy = 0          # movimiento de cabeza
    if pose == 'calma2':
        dy = 1
    elif pose in ('habla',):
        dx, dy = 1, -1
    elif pose == 'piensa':
        dx, dy = 1, 0
    elif pose == 'toma':
        dx, dy = -4, 0
    elif pose == 'objeta':
        dx, dy = 5, 1
    elif pose == 'golpe':
        dx, dy = -6, 1
    elif pose == 'gana1':
        dy = -1
    elif pose == 'gana2':
        dy = -4
    elif pose == 'pierde':
        dx, dy = 2, 9
    cab = Capa(W, H)
    o, ce, b = EXPR[pose]
    f['cabeza'](cab, CX + 1 + dx, 32 + dy, f, o, ce, b)
    cab.contorno()
    if pose == 'calma2':
        t.mueve(0, 1)
    if pose == 'gana2':
        t.mueve(0, -2)
    if pose in ('golpe', 'gana1', 'gana2'):
        c.pega(bi).pega(bd).pega(t).pega(cab)
    elif pose == 'lista':
        c.pega(t).pega(bi).pega(cab).pega(bd)
    elif pose == 'objeta':
        c.pega(bi).pega(t).pega(cab).pega(bd)
    else:
        c.pega(t).pega(bi).pega(cab).pega(bd)
    if pose == 'golpe':
        c.sesga(-.13)
        for x, y in ((CX - 30, 14), (CX + 20, 8), (CX + 27, 18)):
            g = Capa(W, H)
            g.e(x - 2, y, x + 2, y + 5, rgb('#8fe3ff'))
            g.p([(x, y - 3), (x - 2, y + 2), (x + 2, y + 2)], rgb('#8fe3ff'))
            g.contorno()
            c.pega(g)
    elif pose == 'toma':
        c.sesga(-.07)
    elif pose == 'objeta':
        c.sesga(.08)
    elif pose == 'pierde':
        g = Capa(W, H)
        x, y = CX + 24, 22
        g.e(x - 3, y, x + 3, y + 7, rgb('#8fe3ff'))
        g.p([(x, y - 4), (x - 3, y + 3), (x + 3, y + 3)], rgb('#8fe3ff'))
        g.contorno()
        c.pega(g)
    return c


if __name__ == '__main__':
    import os
    os.makedirs('../img', exist_ok=True)
    cuadros = [cuadro(f, p) for f in PERSONAJES for p in POSES]
    guarda(hoja(cuadros, len(POSES)), '../img/litigantes.png')
    print('ok', len(cuadros), os.path.getsize('../img/litigantes.png'))
