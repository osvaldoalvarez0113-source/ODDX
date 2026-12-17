"""¿El valor de mercado de los jugadores mejora el modelo de fútbol? (17-dic-2026, pedido de Osvaldo)
Uso: python3 valor_futbol.py preds.json valor_once.csv
REGLA FIJADA ANTES DE CORRER: pesos escogidos en 2020-21 a 2022-23 y probados en 2023-24 a 2025-26, y al revés. Pasa si la pérdida 1X2
baja con t >= 2 en las DOS direcciones y no pierde aciertos. Dos versiones:
  A) el once DE SIEMPRE (promedio de los 10 partidos anteriores, se sabe días antes)      B) el once CONFIRMADO (1 hora antes)
Se suma a la probabilidad del modelo: puntaje local = b·ln(pL) + c·dV + l, empate = b·ln(pE) + e, visita = b·ln(pV) − c·dV. dV = ln(valor local / valor visita)."""
import json, sys, collections, datetime, numpy as np, pandas as pd
from scipy.optimize import minimize
P = json.load(open(sys.argv[1])); V = pd.read_csv(sys.argv[2])
LG = {'E0': 'GB1', 'SP1': 'ES1', 'I1': 'IT1', 'D1': 'L1', 'F1': 'FR1'}
idx = collections.defaultdict(list)
for r in V.to_dict('records'): idx[(r['competition_id'], r['date'][:10])].append(r)
dia = lambda ms, k: (datetime.datetime.fromtimestamp(ms / 1000, datetime.timezone.utc) + datetime.timedelta(days=k)).strftime('%Y-%m-%d')
co = collections.Counter()
for x in P:
    for k in (0, 1, -1):
        for r in idx[(LG[x['lg']], dia(x['d'], k))]:
            if r['home_club_goals'] == x['gh'] and r['away_club_goals'] == x['ga']: co[(x['h'], r['home_club_id'])] += 1; co[(x['a'], r['away_club_id'])] += 1
nom = {}
for (n, c), k in co.most_common(): nom.setdefault(n, c)
assert len(set(nom.values())) == len(nom), [n for n, c in nom.items() if list(nom.values()).count(c) > 1]
F = []
for x in P:
    r = next((r for k in (0, 1, -1, 2, -2) for r in idx[(LG[x['lg']], dia(x['d'], k))] if r['home_club_id'] == nom.get(x['h']) and r['away_club_id'] == nom.get(x['a'])), None)
    if r is not None and r['home_club_goals'] == x['gh'] and r['away_club_goals'] == x['ga']: F.append({**x, **{k: r[k] for k in r if k.endswith('_h') or k.endswith('_a')}})
print('partidos', len(P), 'cruzados', len(F))
D = pd.DataFrame(F); D = D[(D.once_h > 0) & (D.once_a > 0) & (D.hab_h > 0) & (D.hab_a > 0) & (D.n_h >= 9) & (D.n_a >= 9) & (D.t <= '2526')].reset_index(drop=True)
print('con valor de los dos', len(D), dict(D.groupby('t').size()))
p = np.array(D.p.tolist()); L = np.log(np.clip(p, 1e-6, 1)); y = D.y.values; mk = np.array([m if m else [np.nan] * 3 for m in D.mk])
dl = lambda a: np.log(D[a + '_h'] / D[a + '_a']).values
once, hab, tipo = dl('once'), dl('hab'), dl('tipo')
def puntaje(th, cols, base):
    z = th[0] * base; z = z.copy(); s = sum(t * c for t, c in zip(th[3:], cols)); z[:, 0] += th[1] + s; z[:, 1] += th[2]; z[:, 2] -= s; return z
def lp(z): return z - np.logaddexp.reduce(z, axis=1)[:, None]
def ajusta(ix, cols, base): return minimize(lambda th: -lp(puntaje(th, cols, base))[ix, y[ix]].mean() + 1e-5 * (th[1:] ** 2).sum(), np.r_[1, 0, 0, np.zeros(len(cols))], method='BFGS').x
X = D.t.isin(['2021', '2122', '2223']).values
def prueba(nombre, cols, base=L, ref=None):
    ref = lp(L) if ref is None else ref; ds = []; o = ''; tot = []
    for e, m, n in ((X, ~X, '20-23 → 23-26'), (~X, X, '23-26 → 20-23')):
        th = ajusta(np.where(e)[0], cols, base); z = lp(puntaje(th, cols, base)); i = np.where(m)[0]
        d = z[i, y[i]] - ref[i, y[i]]; a0 = (ref[i].argmax(1) == y[i]).sum(); a1 = (z[i].argmax(1) == y[i]).sum(); ds.append((d, i)); tot.append((a0, a1, len(i)))
        o += f'\n   {n}: {len(i)} partidos, pérdida {-ref[i, y[i]].mean():.4f} → {-z[i, y[i]].mean():.4f} ({1000 * d.mean():+.1f}, t {d.mean() / (d.std() / len(d) ** .5):.1f}), aciertos {a0} → {a1} ({100 * a0 / len(i):.1f} → {100 * a1 / len(i):.1f}%), pesos {np.round(th, 2)}'
    dd = np.concatenate([d for d, _ in ds]); ii = np.concatenate([i for _, i in ds]); tt = D.t.values[ii]; lg = D.lg.values[ii]
    print(f'\n{nombre}{o}\n   TODO {1000 * dd.mean():+.1f} milésimas, t {dd.mean() / (dd.std() / len(dd) ** .5):.1f}, aciertos {sum(x[0] for x in tot)} → {sum(x[1] for x in tot)} de {len(dd)}'
          f'\n   por temporada ' + ' · '.join(f'{t} {1000 * dd[tt == t].mean():+.1f}' for t in sorted(set(tt))) + '\n   por liga ' + ' · '.join(f'{t} {1000 * dd[lg == t].mean():+.1f}' for t in sorted(set(lg))))
    r = np.zeros_like(p); 
    for (e, m) in ((X, ~X), (~X, X)): th = ajusta(np.where(e)[0], cols, base); i = np.where(m)[0]; r[i] = lp(puntaje(th, cols, base))[i]
    return r
if __name__ == '__main__':
    prueba('0) Solo recalibrar el modelo (control)', [])
    A = prueba('A) Modelo + once DE SIEMPRE', [hab]); prueba('A2) Modelo + 11 más caros de la plantilla', [tipo])
    B = prueba('B) Modelo + once CONFIRMADO', [once]); prueba('B2) Modelo + once de siempre + cuánto cambia hoy', [hab, once - hab])
    ok = ~np.isnan(mk[:, 0]); print('\nMercado en los mismos', ok.sum(), 'pérdida', round(-np.log(mk[ok][np.arange(ok.sum()), y[ok]]).mean(), 4), 'aciertos', (mk[ok].argmax(1) == y[ok]).mean().round(4), '| modelo', (p[ok].argmax(1) == y[ok]).mean().round(4), '| A', (A[ok].argmax(1) == y[ok]).mean().round(4), '| B', (B[ok].argmax(1) == y[ok]).mean().round(4))
    M = np.log(np.where(np.isnan(mk), p, mk)); prueba('C) MERCADO + once confirmado', [once], M, lp(M)); prueba('C2) MERCADO + cuánto cambia hoy el once', [once - hab], M, lp(M)); prueba('C3) MERCADO + once de siempre', [hab], M, lp(M))
