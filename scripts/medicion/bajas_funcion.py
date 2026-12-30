"""¿Qué pasa según la FUNCIÓN del que falta, y según quién entra por él? NBA (29-dic-2026, pregunta de Osvaldo). Uso: python3 bajas_funcion.py carpeta (la misma de bajas_posicion.py)
Función, entre los 5 de más minutos (24+): el que más anota, el que más reparte, el que más rebotea (uno puede ser varias). Contra el modelo sin bajas (V0) y contra la línea de cierre."""
import json, sys, collections, numpy as np
D = sys.argv[1].rstrip('/') + '/'; J = lambda f: json.load(open(D + f)); POS = J('pos.json'); G3 = {'PG': 'G', 'SG': 'G', 'G': 'G', 'SF': 'F', 'PF': 'F', 'F': 'F', 'C': 'C'}
def reg(y, X):
    X = np.c_[np.ones(len(y)), X]; b, *_ = np.linalg.lstsq(X, y, rcond=None); e = y - X @ b; iv = np.linalg.inv(X.T @ X); V = iv @ (X.T * e ** 2) @ X @ iv; return b[1:], np.sqrt(np.diag(V))[1:]
mod = {str(r['id']): r for r in J('f6.json')}; H = collections.defaultdict(list); F = []; RE = collections.defaultdict(list); FN = ['anota', 'reparte', 'rebotea']; PR = lambda p: p[3] + .7 * p[4] + .7 * p[5]
for g in sorted(J('nba.json')['g'], key=lambda z: z['ts']):
    f = {}
    for l in 'ha':
        t = (g['sk'], g[l]); hoy = {p[1]: p for p in g['p'] if p[0] == g[l] and (p[2] or 0) > 0}; h = H[t]
        if len(h) >= 10 and len(hoy) >= 7:
            m = collections.defaultdict(list)
            for x in h:
                for i, p in x.items(): m[i].append(p)
            rec = set().union(*[set(x) for x in h[-12:]]); av = {i: np.mean([[p[2], p[3], p[4], p[5], PR(p)] for p in v], axis=0) for i, v in m.items() if len(v) >= 5 and i in rec}
            top = sorted([i for i in av if av[i][0] >= 24], key=lambda i: -av[i][0])[:5]
            if len(top) >= 3:
                lid = {k: max(top, key=lambda i: av[i][c]) for k, c in zip(FN, (1, 3, 2))}; fal = [i for i in top if i not in hoy]; sup = None
                if len(fal) == 1:   # el que entra: el de su misma posición, fuera de los 5, que más minutos jugó HOY
                    s = [i for i in hoy if i not in top and i in av and G3.get(POS.get('nba' + i)) == G3.get(POS.get('nba' + fal[0]))]
                    if s:
                        s = max(s, key=lambda i: hoy[i][2]); sup = av[s][4]; RE['min'].append((av[s][0], hoy[s][2])); RE['pts'].append((av[s][1], hoy[s][3])); RE['prod'].append((av[s][4], PR(hoy[s]))); RE['fal'].append(av[fal[0]][4]); RE['porte'].append((av[fal[0]][1], av[fal[0]][0]))
                        ot = [i for i in top if i in hoy]; RE['otros'].append((np.mean([av[i][1] for i in ot]), np.mean([hoy[i][3] for i in ot])))
                f[l] = ({k: int(lid[k] not in hoy) for k in FN}, len(fal), sup)
        H[t].append(hoy)
    r = mod.get(str(g['id']))
    if len(f) == 2 and r and r.get('spread') is not None and r.get('total') and r.get('V0'):
        v = r['V0']; F.append((f['h'], f['a'], g['hs'], g['as'], (v['pt'] + v['pm']) / 2, (v['pt'] - v['pm']) / 2, (r['total'] - r['spread']) / 2, (r['total'] + r['spread']) / 2, g['sk']))
print(len(F), 'juegos')
for tit, a, b in (('CONTRA EL MODELO SIN BAJAS', 4, 5), ('ENCIMA DE LA LÍNEA', 6, 7)):
    Z, yo, el = [], [], []
    for x in F:
        for m, o, s, c, em, eo in ((x[0], x[1], x[2], x[3], x[a], x[b]), (x[1], x[0], x[3], x[2], x[b], x[a])):
            ot = lambda q: q[1] - max(q[0].values()); Z.append([m[0][k] for k in FN] + [ot(m)] + [o[0][k] for k in FN] + [ot(o)]); yo.append(s - em); el.append(c - eo)
    Z = np.array(Z, float); print('\n' + tit); b1, s1 = reg(np.array(yo), Z); b2, s2 = reg(np.array(el), Z); b3, s3 = reg(np.array(yo) - np.array(el), Z)
    for i, k in enumerate(['el que más ' + k for k in FN]): print(f'  falta {k:20s} anota {b1[i]:+.1f} (z {b1[i]/s1[i]:+.1f})   le anotan {b2[i]:+.1f} (z {b2[i]/s2[i]:+.1f})   margen {b3[i]:+.1f} (z {b3[i]/s3[i]:+.1f})   veces {int(Z[:, i].sum())}')
print('\nCUANDO FALTA UN SOLO TITULAR, según quién entra (margen contra el modelo)')
for n, c in (('suplente bueno', 1), ('suplente flojo', 0)):
    al = [(m[2], (x[2] - x[3] - (x[4] - x[5])) * s, (x[2] - x[3] - (x[6] - x[7])) * s, x[1 if s > 0 else 0][1]) for x in F for m, s in ((x[0], 1), (x[1], -1)) if m[1] == 1 and m[2] is not None]; md = np.median([q[0] for q in al]); w = np.array([q[1:3] for q in al if (q[0] >= md) == bool(c) and q[3] <= 1])
    print(f'  {n}: {len(w)} juegos, contra el modelo {w[:, 0].mean():+.1f} ± {2 * w[:, 0].std() / len(w) ** .5:.1f}, contra la línea {w[:, 1].mean():+.1f} ± {2 * w[:, 1].std() / len(w) ** .5:.1f}')
a = lambda k: np.array(RE[k], float).mean(0); print('\nEL QUE ENTRA (promedio normal → esa noche)', len(RE['min']), 'veces\n  minutos', a('min').round(1), ' puntos', a('pts').round(1), ' producción', a('prod').round(1), '\n  el que falta: puntos y minutos', a('porte').round(1), ' producción', a('fal').round(1), '\n  cada uno de los otros titulares, puntos', a('otros').round(1))
# ---------------- ¿Metida en la cuenta acierta más? Pesos con las temporadas anteriores, prueba en la siguiente
import math
Phi = np.vectorize(lambda x: .5 * (1 + math.erf(x / 2 ** .5))); T = np.array([x[8] for x in F]); mar = np.array([x[2] - x[3] for x in F], float); gana = mar > 0
fn = np.array([[x[0][0][k] - x[1][0][k] for k in FN] for x in F], float); nu = np.array([[x[0][1] - x[1][1]] for x in F], float)
VJ = {}   # producción que falta entre los 5, como la cuenta de la app
def prueba(nom, base, sd, X):
    a0 = a1 = n = 0; l0 = l1 = 0.; tt = []
    for q in sorted(set(T))[1:]:
        e, m = T < q, T == q; b, *_ = np.linalg.lstsq(X[e], (mar - base)[e], rcond=None); p0, p1 = Phi(base[m] / sd), Phi((base[m] + X[m] @ b) / sd); y = gana[m]; L = lambda p: -np.log(np.clip(np.where(y, p, 1 - p), 1e-6, 1))
        a0 += ((p0 > .5) == y).sum(); a1 += ((p1 > .5) == y).sum(); n += m.sum(); l0 += L(p0).sum(); l1 += L(p1).sum(); tt.append(((p1 > .5) == y).sum() - ((p0 > .5) == y).sum())
    print(f'  {nom:44s} aciertos {100 * a0 / n:.2f}% → {100 * a1 / n:.2f}%   pérdida {l0 / n:.4f} → {l1 / n:.4f}   por temporada {[int(z) for z in tt]}  ({n} juegos)')
mo = np.array([x[4] - x[5] for x in F]); li = np.array([x[6] - x[7] for x in F]); print('\n¿SUBE LOS ACIERTOS?  Quién gana')
prueba('modelo + cuántos titulares faltan', mo, 13., nu); prueba('modelo + cuántos + función', mo, 13., np.c_[nu, fn]); prueba('PRECIO + cuántos titulares faltan', li, 12.75, nu); prueba('PRECIO + cuántos + función', li, 12.75, np.c_[nu, fn])
print('Puntos de un equipo, más o menos que la línea (sin ajuste es 50%)'); A, Y, TT = [], [], []
for x in F:
    for m, o, s, e in ((x[0], x[1], x[2], x[6]), (x[1], x[0], x[3], x[7])): A.append([1] + [m[0][k] for k in FN] + [m[1]] + [o[0][k] for k in FN] + [o[1]]); Y.append(s - e); TT.append(x[8])
A, Y, TT = np.array(A, float), np.array(Y), np.array(TT); D_ = []
for q in sorted(set(TT))[1:]: b, *_ = np.linalg.lstsq(A[TT < q], Y[TT < q], rcond=None); D_ += [(d, y, q) for d, y in zip(A[TT == q] @ b, Y[TT == q]) if y]
for c in (0, .5, 1, 1.5): w = [((d > 0) == (y > 0), q) for d, y, q in D_ if abs(d) >= c]; h = np.mean([z[0] for z in w]); print(f'  si el ajuste mueve {c}+ puntos: {len(w)} veces, acierta {100 * h:.1f}% (z {(h - .5) * 2 * len(w) ** .5:+.1f})  por temporada', [round(100 * float(np.mean([z[0] for z in w if z[1] == q])), 1) for q in sorted({z[1] for z in w})])
