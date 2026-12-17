"""Iconos de power-ups, símbolos de las opciones, proyectiles e icono de la app."""
import os
from PIL import Image
from lienzo import Capa, TINTA, rgb, oscuro, claro, texto, hoja, guarda
from escenario import dibuja_mazo, dibuja_chancla, balanza, ORO, ORO2, MAD, MAD2, MAD3, MADL, VERDE3

B = rgb('#fff8ea')
ROSA, AZUL, NAR, VER = rgb('#e6006f'), rgb('#2456b8'), rgb('#ff9a1f'), rgb('#2aa85a')


def amparo():
    c = Capa(24, 24)
    c.p([(3, 3), (12, 1), (20, 3), (20, 12), (17, 18), (12, 22), (11, 22), (6, 18), (3, 12)], AZUL)
    c.dentro(lambda t: t.p([(12, 0), (22, 2), (22, 13), (18, 19), (12, 23)], oscuro(AZUL, .3)))
    c.p([(6, 5), (12, 4), (17, 5), (17, 11), (15, 16), (12, 19), (11, 19), (8, 16), (6, 11)], ORO)
    c.l([(9, 15), (11, 8), (12, 8), (14, 15)], TINTA)
    c.l([(10, 13), (13, 13)], TINTA)
    return c.contorno()


def chancla():
    c = Capa(40, 40)
    r, r2, v = rgb('#ff4fa0'), rgb('#ff8fc2'), rgb('#12a0a8')
    c.e(15, 8, 25, 20, r)
    c.r(16, 14, 24, 25, r)
    c.e(16, 20, 24, 30, r)
    c.e(17, 10, 23, 18, r2)
    c.l([(15, 20), (20, 13), (25, 20)], v, 2)
    c.contorno()
    c.gira(-35, (20, 19))
    k = Capa(24, 24)
    k.im.paste(c.im.crop((8, 7, 32, 31)))
    return k


def torta():
    c = Capa(24, 24)
    pan, pan2 = rgb('#e8a24e'), rgb('#c07a30')
    c.e(1, 4, 22, 17, pan)
    c.dentro(lambda t: t.r(0, 12, 24, 18, pan2))
    c.l([(6, 7), (10, 5)], claro(pan, .5))
    c.l([(12, 5), (16, 7)], claro(pan, .5))
    c.r(2, 11, 21, 14, rgb('#f6ead0'))                      # tamal
    c.px(rgb('#2aa85a'), (4, 12), (9, 13), (14, 12), (18, 13), (7, 11), (16, 11))
    c.e(1, 12, 22, 21, pan2)
    c.r(2, 11, 21, 15, rgb('#f6ead0'))
    c.px(rgb('#2aa85a'), (4, 12), (5, 13), (9, 14), (14, 12), (18, 13), (11, 12))
    c.px(rgb('#d8323c'), (7, 13), (16, 14), (12, 14))
    return c.contorno()


def ventanilla():
    c = Capa(24, 24)
    c.r(2, 2, 21, 21, MAD)
    c.r(4, 4, 19, 17, MAD3)
    for y in range(4, 17, 3):
        c.r(4, y, 19, y + 1, rgb('#c3ccd0'))
        c.r(4, y + 2, 19, y + 2, rgb('#8d9aa0'))
    c.r(1, 18, 22, 21, MADL)
    c.r(5, 8, 18, 14, rgb('#d8323c'))
    c.l([(8, 9), (11, 13)], B, 1)
    c.l([(11, 9), (8, 13)], B, 1)
    c.l([(13, 9), (16, 13)], B, 1)
    c.l([(16, 9), (13, 13)], B, 1)
    return c.contorno()


def copias():
    c = Capa(24, 24)
    for k, (x, y) in enumerate(((7, 2), (5, 4), (3, 6))):
        h = Capa(24, 24)
        h.r(x, y, x + 13, y + 14, B if k == 2 else rgb('#f0dfb8'))
        if k == 2:
            for j in (3, 6):
                h.l([(x + 2, y + j), (x + 11, y + j)], rgb('#b9a68a'))
            h.l([(x + 2, y + 9), (x + 6, y + 9)], rgb('#b9a68a'))
            h.e(x + 6, y + 7, x + 12, y + 13, ROSA)
            h.e(x + 8, y + 9, x + 10, y + 11, B)
        h.contorno()
        c.pega(h)
    return c


def juris():
    c = Capa(24, 24)
    lib = rgb('#b32237')
    c.r(3, 2, 19, 20, lib)
    c.r(3, 2, 5, 20, oscuro(lib, .4))
    c.r(5, 19, 20, 21, B)
    c.r(3, 21, 20, 22, oscuro(lib, .4))
    for x, y in ((12, 6), (13, 6), (11, 7), (14, 7), (11, 8), (12, 9), (13, 10), (11, 11), (14, 11), (12, 12),
                 (13, 13), (14, 14), (11, 15), (14, 15), (12, 16), (13, 16)):
        c.px(ORO, (x, y))
    c.l([(7, 4), (18, 4)], ORO)
    c.l([(7, 18), (18, 18)], ORO)
    return c.contorno()


def salsa():
    c = Capa(24, 24)
    pi, pi2 = rgb('#6d6672'), rgb('#4a4350')
    c.e(2, 7, 21, 19, pi)
    c.dentro(lambda t: t.r(0, 14, 24, 20, pi2))
    for x in (5, 11, 16):
        c.r(x, 17, x + 2, 21, pi2)
    c.e(3, 6, 20, 13, oscuro(pi, .2))
    c.e(4, 7, 19, 12, rgb('#e2341d'))
    c.px(rgb('#ffcf3a'), (7, 9), (12, 10), (15, 8), (10, 8))
    c.px(rgb('#2aa85a'), (9, 10), (14, 10), (16, 10), (6, 10))
    c.px(claro(pi, .35), (5, 15), (9, 16), (14, 15), (17, 14))
    c.l([(14, 7), (19, 1)], rgb('#8b8492'), 3)
    f = rgb('#ff9a1f')
    c.l([(5, 4), (6, 2), (5, 1)], f)
    c.l([(9, 4), (10, 2), (9, 0)], f)
    return c.contorno()


def cafe():
    c = Capa(24, 24)
    ba, ba2 = rgb('#c4622d'), rgb('#8f3f1c')
    c.e(4, 8, 18, 22, ba)
    c.r(6, 7, 16, 11, ba)
    c.dentro(lambda t: t.p([(13, 6), (20, 6), (20, 23), (14, 23)], ba2))
    c.e(5, 5, 17, 10, ba2)
    c.e(6, 6, 16, 9, rgb('#3a1c14'))
    for q in range(5, 18, 4):
        c.px(B, (q, 14), (q + 1, 13), (q + 2, 14))
    c.l([(18, 12), (21, 13), (21, 17), (17, 18)], ba2, 2)
    c.contorno()
    s = rgb('#fffaf0')
    c.px(s, (9, 4), (9, 3), (10, 2), (10, 1), (13, 3), (13, 2), (12, 1), (12, 0))
    return c


# --- símbolos de las opciones (16x16) ---
def sol():
    c = Capa(16, 16)
    a = rgb('#ffe27a')
    for p in (((7, 0), (8, 3)), ((7, 12), (8, 15)), ((0, 7), (3, 8)), ((12, 7), (15, 8))):
        c.r(*p[0], *p[1], a)
    for x, y in ((2, 2), (3, 3), (12, 12), (13, 13), (13, 2), (12, 3), (3, 12), (2, 13)):
        c.px(a, (x, y))
    c.e(4, 4, 11, 11, a)
    c.px(TINTA, (6, 7), (9, 7), (6, 9), (7, 10), (8, 10), (9, 9))
    return c


def luna():
    c = Capa(16, 16)
    c.e(2, 1, 14, 14, rgb('#fff3d6'))
    c.borrar(lambda t: t.e(6, 0, 17, 11, TINTA))
    c.px(TINTA, (5, 8), (6, 11), (7, 11))
    c.px(rgb('#fff3d6'), (11, 3), (12, 4), (10, 4), (11, 5), (11, 4))
    return c


def nopal():
    c = Capa(16, 16)
    v = rgb('#d8f5c0')
    c.e(4, 5, 11, 15, v)
    c.e(0, 3, 6, 10, v)
    c.e(9, 2, 15, 9, v)
    c.px(TINTA, (6, 8), (9, 9), (7, 11), (8, 13), (3, 6), (12, 5), (6, 13))
    c.px(rgb('#ffcf3a'), (3, 2), (2, 2), (12, 1), (13, 1), (7, 4), (8, 4))
    return c


def chile():
    c = Capa(16, 16)
    r = rgb('#ffd9c7')
    c.p([(3, 5), (8, 4), (12, 7), (14, 12), (15, 15), (11, 13), (6, 11), (3, 8)], r)
    c.l([(4, 5), (2, 2), (0, 2)], rgb('#d8f5c0'), 2)
    c.l([(3, 5), (8, 4)], rgb('#d8f5c0'), 2)
    c.l([(7, 7), (11, 10)], rgb('#ffffff'))
    return c


# --- proyectiles 28x28 ---
def libro_vuela():
    c = Capa(28, 28)
    c.p([(3, 8), (13, 11), (13, 24), (3, 20)], B)
    c.p([(24, 8), (14, 11), (14, 24), (24, 20)], rgb('#f0dfb8'))
    c.l([(2, 7), (13, 10), (25, 7)], VER, 2)
    c.l([(2, 20), (13, 24), (25, 20)], VER, 2)
    for k in (12, 15, 18):
        c.l([(5, k), (11, k + 2)], rgb('#b9a68a'))
        c.l([(16, k + 2), (22, k)], rgb('#c9a877'))
    return c.contorno()


def folder_vuela():
    c = Capa(28, 28)
    c.p([(3, 9), (11, 7), (13, 9), (24, 7), (25, 20), (4, 22)], rgb('#f0cf8e'))
    c.p([(5, 11), (23, 9), (24, 19), (6, 21)], B)
    c.p([(3, 13), (24, 11), (25, 20), (4, 22)], rgb('#e9bf74'))
    c.r(12, 12, 14, 21, rgb('#d8323c'))
    return c.contorno()


def chancla_vuela():
    c = Capa(28, 28)
    dibuja_chancla(c, 14, 25, 0)
    return c


def destello():
    import math
    c = Capa(28, 28)
    pts = []
    for k in range(16):
        r = 13 if k % 2 == 0 else 6
        pts.append((14 + r * math.cos(k * math.pi / 8 + .2), 14 + r * math.sin(k * math.pi / 8 + .2)))
    c.p(pts, rgb('#ffcf3a'))
    c.p([(14 + (x - 14) * .6, 14 + (y - 14) * .6) for x, y in pts], B)
    return c.contorno()


def icono():
    """Icono de la app, 64x64."""
    c = Capa(64, 64)
    c.r(0, 0, 63, 63, ROSA)
    for k, col in enumerate(('#ffcf3a', '#12a0a8', '#ff9a1f', '#7a3fb0')):
        x = k * 16
        c.r(x + 1, 0, x + 14, 10, rgb(col))
        for j in range(x + 1, x + 14, 4):
            c.p([(j, 11), (j + 2, 11), (j + 1, 13)], rgb(col))
        c.borrar(lambda t, x=x: t.e(x + 5, 3, x + 10, 8, TINTA))
    f = Capa(64, 64)
    f.r(0, 0, 63, 63, ROSA)
    f.pega(c)
    # base y mazo grande
    g = Capa(64, 64)
    g.r(10, 52, 54, 58, MAD2)
    g.r(14, 47, 50, 52, MAD)
    g.r(14, 47, 50, 48, MADL)
    g.contorno()
    f.pega(g)
    m = Capa(64, 64)
    m.l([(12, 45), (36, 29)], MAD2, 6)
    m.l([(12, 43), (36, 27)], MADL, 2)
    m.contorno()
    f.pega(m)
    h = Capa(64, 64)
    h.p([(27, 20), (41, 12), (54, 34), (40, 43)], MAD)
    h.p([(27, 20), (31, 18), (44, 40), (40, 43)], MADL)
    h.p([(29, 18), (41, 12), (43, 15), (30, 23)], ORO)
    h.p([(38, 40), (52, 31), (54, 34), (40, 43)], ORO)
    h.contorno()
    f.pega(h)
    return f


if __name__ == '__main__':
    guarda(hoja([x() for x in (amparo, chancla, torta, ventanilla, copias, juris, salsa, cafe)]), '../img/poderes.png')
    guarda(hoja([x() for x in (sol, luna, nopal, chile)]), '../img/opciones.png')
    guarda(hoja([x() for x in (libro_vuela, folder_vuela, chancla_vuela, destello)]), '../img/vuela.png')
    i = icono().im
    os.makedirs('../iconos', exist_ok=True)
    for n in (192, 512):
        i.resize((n, n), Image.NEAREST).convert('RGB').save(f'../iconos/icono-{n}.png')
    # enmascarable: con margen de seguridad
    m = Image.new('RGB', (80, 80), (230, 0, 111))
    m.paste(i.convert('RGB').crop((0, 14, 64, 64)), (8, 18))
    m.resize((512, 512), Image.NEAREST).save('../iconos/icono-enmascarable-512.png')
    i.resize((64, 64), Image.NEAREST).convert('RGB').save('../iconos/favicon.png')
    print('ok')
