# ¿Sirve el Modelo OVA para el hándicap y el Más/Menos de la NBA? (17-dic-2026)
# Uso: python3 -I scripts/medicion/handicap_nba.py <carpeta>   con filas_nba.json (rama resultados-nba-6t), espn-pred-nba.json (rama
#   resultados-publicos) y liga-registro.json (rama liga).
# El modelo es el MISMO de la app: margen del modelo (V0, sin mirar el futuro) mezclado con el BPI de ESPN (peso 0.70) y pasado a margen.
# Regla fijada antes de correr: el peso de OVA en las líneas (hoy 0.35) se queda solo si baja la pérdida log contra peso 0 (solo mercado) en la
#   mayoría de las 6 temporadas y en las dos mitades. Mercado = normal centrada en la línea de la casa (las filas no traen el precio de cada lado).
import json, sys, numpy as np
from math import erf, sqrt
D = (sys.argv[1] if len(sys.argv) > 1 else '.').rstrip('/') + '/'
PhiV = np.vectorize(lambda x: 0.5 * (1 + erf(x / sqrt(2))))
lg = lambda p: np.log(p / (1 - p)); sig = lambda z: 1 / (1 + np.exp(-z))
def pML(pm, s): h = 1 - PhiV((0.5 - pm) / s); a = PhiV((-0.5 - pm) / s); return h / (h + a)
def margen(p, s):
    lo, hi = np.full(len(p), -45.), np.full(len(p), 45.)
    for _ in range(50):
        m = (lo + hi) / 2; b = pML(m, s) < p; lo = np.where(b, m, lo); hi = np.where(b, hi, m)
    return (lo + hi) / 2
z = lambda g, n: (g - n / 2) / sqrt(n / 4)
ll = lambda p, y: -(y * np.log(np.clip(p, 1e-4, 1)) + (1 - y) * np.log(np.clip(1 - p, 1e-4, 1)))
E = {str(x['id']): x['h'] for x in json.load(open(D + 'espn-pred-nba.json')) if x.get('h') is not None}
F = [f for f in json.load(open(D + 'filas_nba.json')) if f.get('spread') is not None and f.get('total') and 'Live' not in (f.get('prov') or '') and str(f['id']) in E and f.get('ty') == 2]
a = lambda g: np.array([g(f) for f in F], float)
sk, mar, tot, sp, T = a(lambda f: f['sk']), a(lambda f: f['mar']), a(lambda f: f['tot']), a(lambda f: f['spread']), a(lambda f: f['total'])
pm, sM, pt, sT = (a(lambda f, k=k: f['V0'][k]) for k in ('pm', 'sM', 'pt', 'sT'))
bpi = np.clip(a(lambda f: E[str(f['id'])]), .003, .997)
mz = margen(sig(.3 * lg(pML(pm, sM)) + .7 * lg(bpi)), sM)          # el de la app
S = sorted(set(sk)); print(f'{len(F):,} juegos, temporadas {int(S[0])}-{int(S[-1])}')
print('\n1) ¿De qué lado de la línea cae? (hándicap)')
y = mar + sp; ok = y != 0
for nom, m in (('OVA solo', pm), ('ESPN solo', margen(bpi, sM)), ('Modelo OVA de la app (con ESPN)', mz)):
    h = ((m + sp > 0) == (y > 0)) & ok
    print(f'  {nom:34s} {h.sum()}/{ok.sum()} = {100*h.sum()/ok.sum():.1f}% (z {z(h.sum(), ok.sum()):+.2f}) | ' + ' '.join(f'{int(s)}:{100*h[ok&(sk==s)].mean():.1f}' for s in S) + f' | va con el favorito {100*((m+sp>0)==(sp<0))[ok].mean():.0f}%')
h = ((mz + sp > 0) == (y > 0)) & ok; d = np.abs(mz + sp); fv = (mz + sp > 0) == (sp < 0)
for lo, hi in ((0, 1), (1, 2), (2, 4), (4, 6), (6, 40)): q = ok & (d >= lo) & (d < hi); print(f'  se aparta {lo}-{hi} puntos: {h[q].sum()}/{q.sum()} = {100*h[q].mean():.1f}%')
for n, q in (('escoge favorito', ok & fv), ('escoge no favorito', ok & ~fv)): print(f'  {n}: {100*h[q].mean():.1f}% de {q.sum()} (z {z(h[q].sum(), q.sum()):+.2f})')
print(f'  error medio en puntos: línea {np.abs(y).mean():.2f}, modelo {np.abs(mar-mz).mean():.2f}')
x = mz + sp; b = np.cov(x, y)[0, 1] / x.var(ddof=1); e = y - y.mean() - b * (x - x.mean()); se = sqrt((e**2).sum() / (len(x) - 2) / ((x - x.mean())**2).sum())
print(f'  de cada punto que el modelo se aparta de la línea, el margen real se mueve {b:+.2f} ± {1.96*se:.2f}')
yt = tot - T; okt = yt != 0; ht = ((pt - T > 0) == (yt > 0)) & okt
print(f'\n2) Más/Menos: {ht.sum()}/{okt.sum()} = {100*ht.sum()/okt.sum():.1f}% (z {z(ht.sum(), okt.sum()):+.2f}) | ' + ' '.join(f'{int(s)}:{100*ht[okt&(sk==s)].mean():.1f}' for s in S))
print('\n3) Peso de OVA en las líneas de «Lo más probable» (hoy 0.35). Pérdida log, milésimas contra peso 0; + = peor que solo mercado')
dog = np.where(sp < 0, -1, 1); l2 = sp + 6 * dog                                  # no favorito con 6 puntos más
G = {'hándicap alterno +6': (1 - PhiV((-l2 + sp) / sM), 1 - PhiV((-l2 - mz) / sM), (mar + l2 > 0).astype(float), mar + l2 != 0),
     'hándicap de la casa': (np.full(len(F), .5), 1 - PhiV((-sp - mz) / sM), (y > 0).astype(float), ok),
     'total alterno -7': (1 - PhiV(-7 / sT), 1 - PhiV((T - 7 - pt) / sT), (tot > T - 7).astype(float), tot != T - 7),
     'total de la casa': (np.full(len(F), .5), 1 - PhiV((T - pt) / sT), (yt > 0).astype(float), okt)}
for n, (m, o, r, k) in G.items():
    base = ll(m, r)
    for w in (.1, .35, 1.):
        di = (ll((1 - w) * m + w * o, r) - base)[k]; s_ = sk[k]
        print(f'  {n:22s} peso {w:.2f}: {1000*di.mean():+6.2f} (z {di.mean()/(di.std(ddof=1)/sqrt(len(di))):+.1f}) | peor en {sum(di[s_==s].mean()>0 for s in S)} de {len(S)} | mitades {1000*di[s_<=S[2]].mean():+.2f} / {1000*di[s_>S[2]].mean():+.2f}')
print('  ¿pega lo que dice? (alternas)')
for n in ('hándicap alterno +6', 'total alterno -7'):
    m, o_, r, k = G[n]; dg = n[0] == 'h'
    f = (lambda q: np.where(sp < 0, 1 - q, q)) if dg else (lambda q: q)
    print(f'  {n:22s} pegó {100*f(r)[k].mean():.1f}% | solo mercado decía {100*f(m)[k].mean():.1f}% | con 35% de OVA {100*f(.65*m+.35*o_)[k].mean():.1f}%')
print('\n4) ¿Es normal una racha como la de ahora?')
o = np.argsort([f['ts'] for f in F]); hh = h[o][ok[o]].astype(int); c = np.r_[0, np.cumsum(hh)]; v = c[161:] - c[:-161]
print(f'  en {len(v):,} tramos de 161 juegos seguidos, 65 aciertos o menos: {(v<=65).sum()} ({100*(v<=65).mean():.1f}%); el peor, {v.min()}')
R = [i for i in json.load(open(D + 'liga-registro.json'))['items'].values() if i['dep'] == 'nba' and i.get('mk', {}).get('han', {}).get('res') in ('H', 'A') and i['mk']['han']['p'].get('modelo')]
g = [((i['mk']['han']['p']['modelo'] > .5) == (i['mk']['han']['res'] == 'H'), (i['mk']['han']['p']['modelo'] > .5) == (i['mk']['han']['l'] < 0), (i['mk']['han']['res'] == 'H') == (i['mk']['han']['l'] < 0)) for i in R]
print(f'  liga en vivo: {sum(q[0] for q in g)}/{len(g)}; con el favorito {sum(q[0] for q in g if q[1])}/{sum(q[1] for q in g)}, con el no favorito {sum(q[0] for q in g if not q[1])}/{sum(not q[1] for q in g)}; el favorito cubrió {sum(q[2] for q in g)}/{len(g)}')
