"""Puntos de un equipo de NBA: ¿las bajas mueven más de lo que cuenta la línea? (29-dic-2026). Uso: python3 puntos_bajas.py carpeta (con cierres-nba.json)
Sale de bajas_funcion.py (52% fuera de muestra). Aquí se busca la trampa: 1) ¿es solo que la línea se queda corta siempre? 2) ¿vive de bajas que no se sabían? 3) temporada 2026-27, no usada."""
import json, sys, collections, numpy as np
D = sys.argv[1].rstrip('/') + '/'; J = lambda f: json.load(open(D + f)); mod = {str(r['id']): (r['spread'], r['total']) for r in J('f6.json') if r.get('spread') is not None and r.get('total')}
for sk, t in J('cierres-nba.json')['temps'].items():
    for g in t['juegos']:
        L = g.get('linea') or {}
        if L.get('sp') is not None and L.get('tot') and 'ive' not in str(L.get('prov')): mod.setdefault(str(g['id']), (L['sp'], L['tot']))
FN = ['anota', 'reparte', 'rebotea']; H = collections.defaultdict(list); R = []
for g in sorted(J('nba.json')['g'], key=lambda z: z['ts']):
    f = {}
    for l in 'ha':
        t = (g['sk'], g[l]); hoy = {p[1]: p for p in g['p'] if p[0] == g[l] and (p[2] or 0) > 0}; h = H[t]
        if len(h) >= 10 and len(hoy) >= 7:
            m = collections.defaultdict(list)
            for x in h:
                for i, p in x.items(): m[i].append(p)
            rec = set().union(*[set(x) for x in h[-12:]]); av = {i: np.mean([[p[2], p[3], p[4], p[5]] for p in v], axis=0) for i, v in m.items() if len(v) >= 5 and i in rec}; top = sorted([i for i in av if av[i][0] >= 24], key=lambda i: -av[i][0])[:5]
            if len(top) >= 3:
                lid = [max(top, key=lambda i: av[i][c]) for c in (1, 3, 2)]; f[l] = [[int(i not in s) for i in lid] + [sum(i not in s for i in top)] for s in (hoy, h[-1])] + [[int(i not in hoy and i not in h[-1]) for i in lid] + [sum(i not in hoy and i not in h[-1] for i in top)]]
        H[t].append(hoy)
    L = mod.get(str(g['id']))
    if len(f) == 2 and L: s, t = L; R += [(f['h'], f['a'], g['hs'] - (t - s) / 2, g['sk'], g['id']), (f['a'], f['h'], g['as'] - (t + s) / 2, g['sk'], g['id'])]
T = np.array([r[3] for r in R]); Y = np.array([r[2] for r in R], float); G = np.array([r[4] for r in R]); print({int(k): int((T == k).sum()) for k in set(T)}, 'filas (2 por juego)')
def z_juego(ok, g):   # los dos equipos de un juego van juntos
    d = collections.defaultdict(float)
    for o, i in zip(ok, g): d[i] += o - .5
    v = np.array(list(d.values())); return v.sum() / np.sqrt((v ** 2).sum())
def corre(nom, k, entr=None, cs=(0, 1, 1.5, 2)):
    A = np.array([[1] + ([] if k is None else r[0][k] + r[1][k]) for r in R], float); print('\n' + nom); O = []
    E = A if entr is None else np.array([[1] + r[0][entr] + r[1][entr] for r in R], float)
    for q in sorted(set(T))[1:]:
        e = T < q; b, *_ = np.linalg.lstsq(E[e], Y[e], rcond=None); m = (T == q) & (Y != 0); O += list(zip(A[m] @ b, Y[m], T[m], G[m]))
    for c in cs:
        w = [((d > 0) == (y > 0), q, i) for d, y, q, i in O if abs(d) >= c]
        if len(w) < 40: continue
        print(f'  mueve {c}+: {len(w)} veces, {100 * np.mean([x[0] for x in w]):.1f}% (z {z_juego([x[0] for x in w], [x[2] for x in w]):+.1f})', {int(q): f"{100 * np.mean([x[0] for x in w if x[1] == q]):.0f}% de {sum(x[1] == q for x in w)}" for q in sorted({x[1] for x in w})})
corre('0) Control: solo «la línea se queda corta», sin mirar bajas', None, cs=(0,)); corre('1) Con quién jugó de verdad', 0); corre('2) Solo bajas que ya venían del juego anterior (se saben seguro antes)', 2); corre('3) Con las del juego anterior, juegue o no hoy (se sabe el día antes)', 1)
b, *_ = np.linalg.lstsq(np.array([[1] + r[0][0] + r[1][0] for r in R], float), Y, rcond=None); print('\npesos (todas):', dict(zip(['fijo', 'suyo anota', 'suyo reparte', 'suyo rebotea', 'suyos cuántos', 'rival anota', 'rival reparte', 'rival rebotea', 'rival cuántos'], b.round(2))))
