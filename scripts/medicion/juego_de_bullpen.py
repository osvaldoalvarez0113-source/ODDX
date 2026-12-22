# MLB, juego de bullpen (abridor que casi no lanza): ¿con qué peso se cambia su ERA por la del bullpen? (auditoría del 21-dic-2026)
# pinnacle.js (ajusteBullpen) todavía usa 0.65, el peso del ERA en la fórmula vieja; la de noviembre usa 0.20.
# Uso: python3 -I scripts/medicion/juego_de_bullpen.py CARPETA   (con las ramas lu-S2021 … lu-S2026)
import json, sys, math
D = sys.argv[1]; F = []
nz = lambda x, d: d if x is None else x
def corto(s):   # las mismas reglas de esFalso()
    n, ip = s['x'].get('n') or 0, s['x'].get('ipg')
    if n == 0: return 2
    if n <= 3: return (2 if ip is None else ip) if ip is None or ip < 4.5 else None
    return ip if ip is not None and ip < 3.5 else None
for y in range(2021, 2027):
    for r in json.load(open(f'{D}/lu-S{y}/variantes_S{y}.json')):
        v = r['v']; sH, sA, tH, tA = v['sH'], v['sA'], v['tH'], v['tA']; a = corto(sA) if tA['g'] >= 40 else None; h = corto(sH) if tH['g'] >= 40 else None   # la app no lo mira antes del juego 40 del equipo
        if a is None and h is None: continue
        kb = lambda s: (nz(s['x']['kbb'], .12) * (s['ip'] or 0) + 7.2) / ((s['ip'] or 0) + 60)
        k3 = lambda s: (s['h3']['kp'] - s['h3']['bbp']) if s['h3']['kp'] is not None and s['h3']['ip'] > 20 else .12
        d = (v['eA'] - v['eH']) * .2 + (kb(sH) - kb(sA)) * 10 + (k3(sH) - k3(sA)) * 5 + (nz(tH['rg'], 4.4) - nz(tA['rg'], 4.4)) * .75 + (nz(tA['rag'], 4.4) - nz(tH['rag'], 4.4)) * .92 * .8 + .55; e = 0
        for w, u, b, s in ((a, v['eA'], v['bpA'], 1), (h, v['eH'], v['bpH'], -1)):
            if w is not None: w = max(.15, min(1, w / 6)); e += s * (w * u + (1 - w) * b - u)
        F.append((y, r['y'], r['pK'], d, e))
p = lambda x: max(22, min(78, 50 + 6 * x)) / 100; ll = lambda q, y: -math.log(q if y else 1 - q)
print('juegos de bullpen', len(F), 'de 2021 a 2026 · mercado %.4f' % (sum(ll(f[2], f[1]) for f in F) / len(F)))
b = [ll(p(f[3]), f[1]) for f in F]
for w in (0, .2, .65):
    l = [ll(p(f[3] + w * f[4]), f[1]) for f in F]; q = [x - z for x, z in zip(l, b)]; m = sum(q) / len(q); s = math.sqrt(sum((x - m) ** 2 for x in q) / len(q) / len(q)) or 1
    print('peso %.2f: pérdida %.4f (z contra no tocar %+.1f) aciertos %.1f%% · mueve %.1f puntos de media' % (w, sum(l) / len(l), m / s, 100 * sum((p(f[3] + w * f[4]) >= .5) == bool(f[1]) for f in F) / len(F), sum(abs(6 * w * f[4]) for f in F) / len(F)))
