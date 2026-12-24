"""¿Los puntos engañan en NBA, NFL y NHL? (24-dic-2026). «Debió» = lo que valían sus tiros o yardas:
   NBA  canastas de 2 metidas + triples TIRADOS × % de la liga × 3 + tiros libres TIRADOS × % de la liga (quita la suerte del triple y del libre)
   NFL  recta ajustada SOLO con 2020-2022: puntos por yardas y primeros intentos (quita entregas, zona roja y devoluciones)
   NHL  tiros a puerta × % de la liga (quita la puntería y el portero). El gol del shootout no cuenta
   1) ¿el que anota menos de lo que debió mejora después?  2) ¿mezclarlo sube los aciertos del ganador? (rating de margen, juego a juego, cada temporada desde cero)
   Uso: python3 us.py us-nba.json us-nfl.json hist-nhl.json"""
import json, sys, math
import numpy as np
nba, nfl, nhl = [json.load(open(f)) for f in sys.argv[1:4]]
def tempNHL(ts):
    import datetime as D; d = D.datetime.fromtimestamp(ts / 1000, D.timezone.utc); return d.year - (1 if d.month < 8 else 0)
J = {'nba': [], 'nfl': [], 'nhl': []}
for g in sorted(nba, key=lambda g: g['ts']):
    if g['H'].get('la') and g['A'].get('la'): J['nba'].append(dict(s=g['sk'], ts=g['ts'], h=g['h'], a=g['a'], ph=g['hs'], pa=g['as'], H=g['H'], A=g['A']))
for g in sorted(nfl, key=lambda g: g['ts']):
    if g['H'].get('y') and g['A'].get('y'): J['nfl'].append(dict(s=g['sk'], ts=g['ts'], h=g['h'], a=g['a'], ph=g['hs'], pa=g['as'], H=g['H'], A=g['A']))
for r in sorted(nhl['g'], key=lambda r: r[1]):
    if len(r) < 11 or r[6] == 1 or r[9] is None or r[10] is None or r[4] is None: continue
    so = r[7] & 1; J['nhl'].append(dict(s=tempNHL(r[1]), ts=r[1], h=r[2], a=r[3], ph=r[4] - (1 if so and r[4] > r[5] else 0), pa=r[5] - (1 if so and r[5] > r[4] else 0), H=r[9], A=r[10], gana=r[4] > r[5]))
X = np.array([[1, z['y'], z['fd']] for g in J['nfl'] if g['s'] <= 2022 for z in (g['H'], g['A'])]); Y = np.array([v for g in J['nfl'] if g['s'] <= 2022 for v in (g['ph'], g['pa'])]); B = np.linalg.lstsq(X, Y, rcond=None)[0]; print('NFL recta: %.2f + %.4f x yardas + %.3f x primeros intentos' % tuple(B))
for d in J:
    ac = {}
    for g in J[d]:
        t = ac.setdefault(g['s'], [0.0] * 6)
        if d == 'nba':
            L3, LF = (t[0] / t[1], t[2] / t[3]) if t[1] > 3000 else (0.36, 0.78)
            f = lambda z: 2 * (z['f'] - z['t']) + 3 * z['ta'] * L3 + z['la'] * LF
            g['xh'], g['xa'] = f(g['H']), f(g['A'])
            for z in (g['H'], g['A']):
                for i, k in enumerate(('t', 'ta', 'l', 'la')): t[i] += z[k]
        elif d == 'nfl': g['xh'], g['xa'] = [B[0] + B[1] * z['y'] + B[2] * z['fd'] for z in (g['H'], g['A'])]
        else:
            q = t[0] / t[1] if t[1] > 3000 else 0.103; g['xh'], g['xa'] = g['H'] * q, g['A'] * q; t[0] += g['ph'] + g['pa']; t[1] += g['H'] + g['A']
HU = {"nba": (15, 3.0), 'nfl': (6, 3.0), 'nhl': (15, 0.35)}
for d in J:
    n0, hu = HU[d]; print('\n==', d, len(J[d]), 'juegos; puntos %.2f, debió %.2f' % (np.mean([g['ph'] + g['pa'] for g in J[d]]) / 2, np.mean([g['xh'] + g['xa'] for g in J[d]]) / 2))
    T, U = {}, {'ataque': [], 'defensa': []}
    for g in J[d]:
        q = []
        for y, r in (('h', 'a'), ('a', 'h')):
            l = T.setdefault((g['s'], g[y]), []); q.append((l, (g['p' + y], g['x' + y], g['p' + r], g['x' + r])))
            if len(l) >= n0:
                m = np.mean(l, axis=0); U['ataque'].append((m[0] - m[1], m[0], m[1], g['p' + y], g['s'])); U['defensa'].append((m[2] - m[3], m[2], m[3], g['p' + r], g['s']))
        for l, v in q: l.append(v)
    for k, u in U.items():
        u = np.array(u); u[:, 0]  # hueco, puntos, debió, después, temporada
        for n, f in (('menos', u[:, 0] <= -hu), ('normal', abs(u[:, 0]) < hu / 3), ('más', u[:, 0] >= hu)): print('  %-8s %-6s casos %5d  hacía %.2f  debía %.2f  después %.2f' % ((k, n, f.sum()) + tuple(u[f][:, 1:4].mean(axis=0)) if f.sum() else (k, n, 0, 0, 0, 0)))
        A = np.c_[np.ones(len(u)), u[:, 2], u[:, 0]]; b = np.linalg.lstsq(A, u[:, 3], rcond=None)[0]; se = np.sqrt(np.diag(np.linalg.inv(A.T @ A)) * np.var(u[:, 3] - A @ b)); print('     se queda: de lo que debió %.2f, del hueco %.2f (±%.2f)' % (b[1], b[2], 1.96 * se[2]))
    # ganador
    K = {'nba': (0.06, 2.4, 0.35), 'nfl': (0.10, 2.0, 0.33), 'nhl': (0.035, 0.2, 0.35)}[d]
    for w in (1, .75, .5, .25, 0):
        R, sk, ok, n, er, por = {}, None, 0, 0, [], {}; cnt = {}
        for g in J[d]:
            if g['s'] != sk: R = {k: v * (1 - K[2]) for k, v in R.items()}; sk = g['s']; cnt = {}
            p = R.get(g['h'], 0) - R.get(g['a'], 0) + K[1]; m = g['ph'] - g['pa']; mx = g['xh'] - g['xa']; gana = g.get('gana', m > 0)
            if min(cnt.get(g['h'], 0), cnt.get(g['a'], 0)) >= 4 and (m != 0 or d == 'nhl'):
                a = (p > 0) == gana; ok += a; n += 1; er.append((p - m) ** 2); z = por.setdefault(g['s'], [0, 0]); z[0] += a; z[1] += 1
            e = w * m + (1 - w) * mx - p; R[g['h']] = R.get(g['h'], 0) + K[0] * e; R[g['a']] = R.get(g['a'], 0) - K[0] * e
            for t in (g['h'], g['a']): cnt[t] = cnt.get(t, 0) + 1
        print('  peso de los puntos %.2f: %d de %d (%.1f%%), error %.3f  ' % (w, ok, n, 100 * ok / n, np.mean(er)), ' '.join('%d:%d' % (s, z[0]) for s, z in por.items()))
