"""Movimiento de la línea + valor de la cuota + rachas por día, semana, mes y temporada: ¿juntas o separadas aciertan más que el precio?
(17-dic-2026, pedido de Osvaldo). Uso, en una carpeta con nba-box.json.gz filas_nba.json datos-nhl.json datos-nfl.json cierres-mlb.json
partidos_actual.json:  python3 tres_cosas.py
Todo se calcula SOLO con juegos anteriores de la misma temporada. Rachas de cada equipo, local menos visita:
  ayer   resultado del último juego si fue hace 3 días o menos (en NFL y fútbol, el último juego)     semana  balance de los últimos 7 días (NFL y fútbol: 14)
  mes    balance de los últimos 30 días      temporada  balance de toda la temporada      seguidos  cuántos seguidos ganó (+) o perdió (−), tope 8
  mes_dif  diferencia de puntos, goles o carreras por juego en 30 días
Modelo: logit = logit(precio) + suma de peso × dato.   REGLA FIJADA ANTES DE CORRER: entra lo que, escogiendo los pesos en una mitad de las
temporadas y probando en la otra, baja la pérdida con t >= 2 en las DOS direcciones y no pierde aciertos."""
import json, gzip, os, sys, collections, numpy as np
from scipy.optimize import minimize
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sorpresas as S
ESC = dict(NBA=12, NHL=2, NFL=12, MLB=3, FUT=1.5); D = 864e5
NOM = ['ayer', 'semana', 'mes', 'temporada', 'seguidos', 'mes_dif']
def lg(p): return np.log(p / (1 - p))
def us(dep):
    if dep == 'NBA': return [dict(g, po=None) for g in S.nba('nba-box.json.gz', 'filas_nba.json')]
    f = {'NHL': 'datos-nhl.json', 'NFL': 'datos-nfl.json', 'MLB': 'cierres-mlb.json'}[dep]; out = []
    for s, T in json.load(open(f))['temps'].items():
        if dep == 'NFL' and s == '2019': continue            # líneas tomadas en vivo
        for g in T['juegos']:
            if not g.get('done') or g.get('skip'): continue
            l = g.get('linea') or {}; ml = l.get('ml') or [None, None]; mo = l.get('mlOpen') or [None, None]
            ok = not g.get('neutral')
            out.append(dict(ts=g['ts'], s=int(s), h=g['abH'], a=g['abA'], hs=g['hs'], as_=g['as'], pH=S.novig(*ml) if ok else None, po=S.novig(*mo) if ok else None, ty=g.get('ty', 2)))
    return out
def fut():
    return [dict(ts=x['d'], s=x['t'], h=x['lg'] + x['h'], a=x['lg'] + x['a'], hs=x['gh'], as_=x['ga'], mk=x['mk'], y=x['y'], ty=2, pH=1, po=None) for x in json.load(open('partidos_actual.json')) if x['mk']]
def rasgos(J, dep):
    largo = dep in ('NFL', 'FUT'); H = collections.defaultdict(list); R = []
    for g in sorted(J, key=lambda g: g['ts']):
        if g['hs'] is None or g['as_'] is None: continue
        X = []
        for e in (g['h'], g['a']):
            h = [x for x in H[e] if x[1] == g['s']]; t = g['ts']
            bal = lambda dias, k: (lambda z: sum(x[2] for x in z) / (len(z) + k))([x for x in h if t - x[0] <= dias * D])
            sg = 0
            for x in reversed(h):
                if x[2] == 0 or (sg and np.sign(x[2]) != np.sign(sg)): break
                sg += x[2]
            z30 = [x[3] for x in h if t - x[0] <= 30 * D]
            X.append([h[-1][2] if h and (largo or t - h[-1][0] <= 3 * D) else 0, bal(14 if largo else 7, 2), bal(30, 4), bal(999, 8), max(-8, min(8, sg)) / 8, sum(z30) / (len(z30) + 3), len(h)])
        mn = {'NFL': 4, 'FUT': 5}.get(dep, 10)
        if g['ty'] == 2 and X[0][6] >= mn and X[1][6] >= mn and g['pH'] and (dep == 'FUT' or (0.03 < g['pH'] < 0.97 and g['hs'] != g['as_'])):
            R.append(dict(g, x=np.array(X[0][:6]) - np.array(X[1][:6])))
        r = int(np.sign(g['hs'] - g['as_'])); m = max(-3, min(3, (g['hs'] - g['as_']) / ESC[dep]))
        H[g['h']].append((g['ts'], g['s'], r, m)); H[g['a']].append((g['ts'], g['s'], -r, -m))
    return R
def perd(b, base, X, y, tri):
    s = X @ b
    if tri: z = base.copy(); z[:, 0] += s; z[:, 2] -= s; z -= np.logaddexp.reduce(z, axis=1)[:, None]; return -z[np.arange(len(y)), y], z.argmax(1) == y
    z = base + s; return np.logaddexp(0, -np.where(y == 1, z, -z)), (z > 0) == (y == 1)
def ajusta(base, X, y, tri): return minimize(lambda b: perd(b, base, X, y, tri)[0].mean() + 1e-4 * b @ b, np.zeros(X.shape[1]), method='BFGS').x
def prueba(nom, base, X, y, A, tri, mudo=False):
    L = []
    for e, m in ((A, ~A), (~A, A)):
        b = ajusta(base[e], X[e], y[e], tri); p1, a1 = perd(b, base[m], X[m], y[m], tri); p0, a0 = perd(b * 0, base[m], X[m], y[m], tri); d = p0 - p1
        L.append((1000 * d.mean(), d.mean() / (d.std() / len(d) ** .5 + 1e-12), int(a0.sum()), int(a1.sum())))
    ok = L[0][1] >= 2 and L[1][1] >= 2 and L[0][3] + L[1][3] >= L[0][2] + L[1][2]; n = len(y)
    if not mudo: print(f"| {nom} | {L[0][0]:+.2f} (t {L[0][1]:+.1f}) | {L[1][0]:+.2f} (t {L[1][1]:+.1f}) | {100 * (L[0][2] + L[1][2]) / n:.1f}% → {100 * (L[0][3] + L[1][3]) / n:.1f}% ({L[0][3] + L[1][3] - L[0][2] - L[1][2]:+d}) | {'**PASA**' if ok else 'no'} |")
    return ok
CAB = '| Qué se le suma al precio | Prueba 1 (milésimas) | Prueba 2 | Aciertos | ¿Pasa? |\n|---|---|---|---|---|'
for dep in ('NBA', 'NHL', 'NFL', 'MLB', 'FUT'):
    tri = dep == 'FUT'; R = rasgos(fut() if tri else us(dep), dep); X = np.array([r['x'] for r in R]); s = np.array([str(r['s']) for r in R])
    y = np.array([r['y'] if tri else int(r['hs'] > r['as_']) for r in R]); base = np.log(np.array([r['mk'] for r in R])) if tri else lg(np.array([r['pH'] for r in R]))
    t = sorted(set(s)); ac = np.cumsum([(s == q).sum() for q in t]); k = int(np.argmin(abs(ac - len(s) / 2))) + 1; A = np.isin(s, t[:k])
    print(f"\n## {'Fútbol (5 ligas)' if tri else dep} · {len(R)} juegos, temporadas {t[0]} a {t[-1]} (mitades: {t[0]}-{t[k - 1]} y {t[k]}-{t[-1]})\n")
    cero = np.zeros_like(base) + (np.log([.44, .25, .31]) if tri else 0); one = np.ones((len(y), 1)); XX = X if tri else np.hstack([X, one]); hit = 0
    for e, m in ((A, ~A), (~A, A)): hit += perd(ajusta(cero[e], XX[e], y[e], tri), cero[m], XX[m], y[m], tri)[1].sum()
    print(f"Escogiendo SOLO con rachas (las 6 juntas, más la localía): **{100 * hit / len(y):.1f}%** de aciertos. Escogiendo solo con el precio de cierre: **{100 * perd(np.zeros(6), base, X, y, tri)[1].mean():.1f}%**.\n\n{CAB}")
    for i, n in enumerate(NOM): prueba('racha: ' + n, base, X[:, [i]], y, A, tri)
    prueba('**las 6 rachas juntas**', base, X, y, A, tri)
    po = np.array([r['po'] or np.nan for r in R], float); q = (po > .03) & (po < .97)
    if q.sum() > 500:
        mov = (base[q] - lg(po[q]))[:, None]; b2, X2, y2, A2 = base[q], X[q], y[q], A[q]
        prueba(f'movimiento de la línea ({q.sum()} juegos)', b2, mov, y2, A2, tri); prueba('valor de la cuota (estirar o encoger el %)', b2, b2[:, None], y2, A2, tri)
        prueba('**las tres cosas juntas**', b2, np.hstack([mov, b2[:, None], X2]), y2, A2, tri)
        prueba('con el precio de APERTURA: las 6 rachas', lg(po[q]), X2, y2, A2, tri); prueba('con el precio de APERTURA: saber el movimiento', lg(po[q]), mov, y2, A2, tri)
    else:
        z = base[:, [0]] - base[:, [2]] if tri else base[:, None]; prueba('valor de la cuota (estirar o encoger el %)', base, z, y, A, tri); prueba('**cuota y rachas juntas**', base, np.hstack([z, X]), y, A, tri)
