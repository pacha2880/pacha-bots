#!/usr/bin/env python3
"""Diagrama de arquitectura: img/diagrams/arquitectura-<idioma>-<tema>.svg.

Se dibuja a mano (posiciones fijas) en vez de con D2/TALA para garantizar la regla
de la casa: ninguna línea entre dos componentes se dobla. Cada conexión es un solo
segmento recto, horizontal o vertical. Textos y colores salen de vars/*.d2, igual
que los demás diagramas.

Uso: python3 diagrams/arquitectura.py   (solo biblioteca estándar)
"""
import os
import re
from xml.sax.saxutils import escape

AQUI = os.path.dirname(os.path.abspath(__file__))
SALIDA = os.path.join(AQUI, "..", "img", "diagrams")

FUENTE = "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
ALTO = 64          # alto de cada caja
PAD = 24           # margen del lienzo


def leer_vars(nombre):
    """Lee `clave: "valor"` de vars/<nombre>.d2 (formato simple, una por línea)."""
    vals = {}
    with open(os.path.join(AQUI, "vars", nombre + ".d2"), encoding="utf-8") as f:
        for linea in f:
            m = re.match(r'\s*(\w+):\s*"(.*)"\s*$', linea)
            if m:
                vals[m.group(1)] = m.group(2).replace("\\n", "\n")
    return vals


def ancho_texto(s, tam, negrita=False):
    """Ancho aproximado de un texto en px (fuentes de sistema sans-serif)."""
    f = 0.6 if negrita else 0.57
    estrecho = set("iljtfr.,·:;'|!()[]{} ")
    total = 0.0
    for ch in s:
        total += tam * (f * 0.55 if ch in estrecho else f)
    return total


# ---------------------------------------------------------------- disposición
# Cajas: clave -> (centro x, borde superior y, ancho, clase). La clase elige colores.
# Todo está alineado para que cada conexión sea un segmento vertical recto, y en filas
# para que el diagrama sea más alto que ancho en proporción (se lee bien en celular):
#   fila 1: Telegram
#   fila 2: pacha-hub (lo tocan coach y rag desde abajo)
#   fila 3: pacha-coach · pacha-rag (anchos: de cada uno bajan varias conexiones)
#   fila 4: contest-generator · Groq (lo tocan coach y rag) · Vectorize
#   fila 5: Codeforces (bajo contest-generator) · Workers AI (su línea pasa junto a Vectorize)
CAJAS = {
    "tg":    (440,  0,   180, "ext"),
    "hub":   (440,  190, 360, "hub"),
    "coach": (215,  360, 330, "coach"),
    "rag":   (640,  360, 380, "rag"),
    "cg":    (145,  560, 230, "cg"),
    "groq":  (400,  560, 200, "ext"),
    "vec":   (636,  560, 200, "ext"),
    "cf":    (145,  740, 230, "ext"),
    "cfai":  (735,  740, 250, "ext"),
}
GRUPO = (20, 140, 860, 448)   # x0, y0, x1, y1 de "Cloudflare Workers"

# Conexiones: (desde, hasta, etiqueta, doble sentido, tipo, coordenada fija)
#   tipo "v": vertical en x fija; "h": horizontal a la altura del centro de las cajas.
#   Opcional al final: (y0, y1) del tramo donde va la etiqueta.
CONEXIONES = [
    ("tg",    "hub",   "e_tg",      True,  "v", 440),
    ("hub",   "coach", "e_cb_send", True,  "v", 300),
    ("hub",   "rag",   "e_cb",      True,  "v", 580),
    ("coach", "cg",    "e_list",    False, "v", 145),
    ("cg",    "cf",    "e_solved",  False, "v", 145),
    ("coach", "groq",  "e_frase",   False, "v", 340),
    ("rag",   "groq",  "e_resp",    False, "v", 475),
    ("rag",   "vec",   "e_vec",     False, "v", 636),
    ("rag",   "cfai",  "e_cfai",    False, "v", 800, (624, 740)),
]


def caja(k):
    cx, y, w, _ = CAJAS[k]
    return cx - w / 2, y, cx + w / 2, y + ALTO


def dentro_del_grupo(x, y):
    x0, y0, x1, y1 = GRUPO
    return x0 < x < x1 and y0 < y < y1


# ---------------------------------------------------------------- dibujo
def flecha(x, y, dx, dy, color):
    """Punta de flecha con la punta en (x, y) apuntando en la dirección (dx, dy)."""
    largo, medio = 10, 5
    bx, by = x - dx * largo, y - dy * largo
    px, py = -dy * medio, dx * medio
    return (f'<path d="M{x:.1f},{y:.1f} L{bx + px:.1f},{by + py:.1f} '
            f'L{bx - px:.1f},{by - py:.1f} Z" fill="{color}"/>')


def etiqueta(cx, cy, lineas, c, fondo):
    """Etiqueta tipo píldora centrada en (cx, cy), con fondo para tapar la línea."""
    tam, inter = 13, 17
    w = max(ancho_texto(s, tam) for s in lineas) + 16
    h = inter * len(lineas) + 8
    out = [f'<rect x="{cx - w / 2:.1f}" y="{cy - h / 2:.1f}" width="{w:.1f}" height="{h:.1f}" '
           f'rx="6" fill="{fondo}"/>']
    y0 = cy - inter * (len(lineas) - 1) / 2
    for i, s in enumerate(lineas):
        out.append(f'<text x="{cx:.1f}" y="{y0 + i * inter:.1f}" dy="0.35em" text-anchor="middle" '
                   f'font-size="{tam}" fill="{c["muted"]}">{escape(s)}</text>')
    return out, (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2)


def dibujar(l, c):
    partes = []
    cajas_etq = []

    # Grupo "Cloudflare Workers".
    x0, y0, x1, y1 = GRUPO
    partes.append(f'<rect x="{x0}" y="{y0}" width="{x1 - x0}" height="{y1 - y0}" rx="12" '
                  f'fill="{c["box"]}" stroke="{c["muted"]}" stroke-width="1"/>')
    partes.append(f'<text x="{x0 + 18}" y="{y0 + 28}" font-size="14" font-weight="600" '
                  f'letter-spacing="0.02em" fill="{c["muted"]}">{escape(l["workers"])}</text>')

    # Conexiones (debajo de las cajas).
    for a, b, clave, doble, tipo, fija, *alto_etq in CONEXIONES:
        ax0, ay0, ax1, ay1 = caja(a)
        bx0, by0, bx1, by1 = caja(b)
        if tipo == "v":
            x = fija
            assert ax0 < x < ax1 and bx0 < x < bx1, f"{a}-{b}: x={x} fuera de las cajas"
            if ay1 <= by0:
                p, q, d = (x, ay1), (x, by0), (0, 1)
            else:
                p, q, d = (x, ay0), (x, by1), (0, -1)
        else:
            ya, yb = (ay0 + ay1) / 2, (by0 + by1) / 2
            assert ya == yb, f"{a}-{b}: cajas a distinta altura"
            if ax1 <= bx0:
                p, q, d = (ax1, ya), (bx0, ya), (1, 0)
            else:
                p, q, d = (ax0, ya), (bx1, ya), (-1, 0)
        # La línea no atraviesa ninguna otra caja.
        lx0, lx1 = sorted((p[0], q[0]))
        ly0, ly1 = sorted((p[1], q[1]))
        for k in CAJAS:
            if k in (a, b):
                continue
            k0, k1, k2, k3 = caja(k)
            assert lx1 < k0 - 8 or lx0 > k2 + 8 or ly1 <= k1 or ly0 >= k3, f"{a}-{b} pasa por {k}"
        partes.append(f'<line x1="{p[0]:.1f}" y1="{p[1]:.1f}" x2="{q[0]:.1f}" y2="{q[1]:.1f}" '
                      f'stroke="{c["muted"]}" stroke-width="1.6"/>')
        partes.append(flecha(q[0], q[1], d[0], d[1], c["muted"]))
        if doble:
            partes.append(flecha(p[0], p[1], -d[0], -d[1], c["muted"]))

        # Etiqueta: en el tramo libre de la línea (fuera de cajas y sin pisar el borde del grupo).
        lineas = l[clave].split(" · /") if clave == "e_cb_send" else [l[clave]]
        if len(lineas) == 2:
            lineas[1] = "/" + lineas[1]
        if tipo == "v":
            gy = [y for y in (GRUPO[1], GRUPO[3]) if min(p[1], q[1]) < y < max(p[1], q[1])]
            lo, hi = min(p[1], q[1]), max(p[1], q[1])
            if gy:  # la línea cruza el borde del grupo: usar el tramo libre más largo
                tramos = [(lo, gy[0]), (gy[0], hi)]
                lo, hi = max(tramos, key=lambda t: t[1] - t[0])
            cx, cy = p[0], (lo + hi) / 2
            if alto_etq:  # tramo elegido a mano (p. ej. para no quedar junto a otra caja)
                lo, hi = alto_etq[0]
                cy = (lo + hi) / 2
        else:
            lo, hi = min(p[0], q[0]), max(p[0], q[0])
            gx = [x for x in (GRUPO[0], GRUPO[2]) if lo < x < hi]
            if gx:
                tramos = [(lo, gx[0]), (gx[0], hi)]
                lo, hi = max(tramos, key=lambda t: t[1] - t[0])
            cx, cy = (lo + hi) / 2, p[1]
        fondo = c["box"] if dentro_del_grupo(cx, cy) else c["bg"]
        e, r = etiqueta(cx, cy, lineas, c, fondo)
        largo = (r[3] - r[1]) if tipo == "v" else (r[2] - r[0])
        assert largo + 2 * 16 <= hi - lo, f"{a}-{b}: la etiqueta no entra en el tramo libre"
        partes.extend(e)
        cajas_etq.append((clave, r))

    # Cajas.
    for k, (cx, y, w, clase) in CAJAS.items():
        x = cx - w / 2
        if clase == "ext":
            relleno, borde, extra = c["extbg"], c["ext"], ' stroke-width="1.2" stroke-dasharray="5 4"'
        else:
            relleno, borde, extra = c[clase + "bg"], c[clase], ' stroke-width="2"'
        partes.append(f'<rect x="{x:.1f}" y="{y}" width="{w}" height="{ALTO}" rx="10" '
                      f'fill="{relleno}" stroke="{borde}"{extra}/>')
        titulo, _, sub = l[k].partition("\n")
        assert ancho_texto(titulo, 16.5, True) < w - 20, f"{k}: título no entra"
        if sub:
            assert ancho_texto(sub, 13) < w - 20, f"{k}: subtítulo no entra"
            partes.append(f'<text x="{cx}" y="{y + 26}" text-anchor="middle" font-size="16.5" '
                          f'font-weight="600" fill="{c["fg"]}">{escape(titulo)}</text>')
            partes.append(f'<text x="{cx}" y="{y + 46}" text-anchor="middle" font-size="13" '
                          f'fill="{c["muted"]}">{escape(sub)}</text>')
        else:
            partes.append(f'<text x="{cx}" y="{y + ALTO / 2}" dy="0.35em" text-anchor="middle" '
                          f'font-size="16.5" font-weight="600" fill="{c["fg"]}">{escape(titulo)}</text>')

    # Ninguna etiqueta pisa otra ni una caja.
    rects = [(k, caja(k)) for k in CAJAS] + cajas_etq
    for i in range(len(rects)):
        for j in range(i + 1, len(rects)):
            (n1, (a0, b0, a1, b1)), (n2, (c0, d0, c1, d1)) = rects[i], rects[j]
            if n1 in CAJAS and n2 in CAJAS:
                continue
            assert a1 <= c0 or c1 <= a0 or b1 <= d0 or d1 <= b0, f"se pisan {n1} y {n2}"

    # Lienzo ajustado al contenido.
    xs = [caja(k)[0] for k in CAJAS] + [GRUPO[0]]
    xe = [caja(k)[2] for k in CAJAS] + [GRUPO[2]]
    ys = [caja(k)[1] for k in CAJAS]
    ye = [caja(k)[3] for k in CAJAS] + [GRUPO[3]]
    vx, vy = min(xs) - PAD, min(ys) - PAD
    vw, vh = max(xe) + PAD - vx, max(ye) + PAD - vy
    cab = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vx:.0f} {vy:.0f} {vw:.0f} {vh:.0f}" '
           f'width="{vw:.0f}" height="{vh:.0f}" font-family="{FUENTE}">\n'
           f'<rect x="{vx:.0f}" y="{vy:.0f}" width="{vw:.0f}" height="{vh:.0f}" fill="{c["bg"]}"/>\n')
    return cab + "\n".join(partes) + "\n</svg>\n", (vw, vh)


def main():
    os.makedirs(SALIDA, exist_ok=True)
    for lang in ("es", "en"):
        for tema in ("light", "dark"):
            svg, (w, h) = dibujar(leer_vars(lang), leer_vars(tema))
            ruta = os.path.join(SALIDA, f"arquitectura-{lang}-{tema}.svg")
            with open(ruta, "w", encoding="utf-8") as f:
                f.write(svg)
    print(f"arquitectura: {w:.0f}x{h:.0f}")


if __name__ == "__main__":
    main()
