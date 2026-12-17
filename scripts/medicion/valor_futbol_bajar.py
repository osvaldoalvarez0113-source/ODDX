"""Valor de mercado del once titular (fútbol, 5 ligas). Corre en GitHub Actions: medir-valor-futbol.yml
Datos: ngeorgea/transfermarkt-player-scores en Hugging Face (copia de dcaribou/transfermarkt-datasets, CC0).
Escribe valor_once.csv: una fila por partido de liga, con el valor de cada jugador SEGÚN SU ÚLTIMA TASACIÓN ANTERIOR AL PARTIDO
(nunca la de después).
  once = suma de los 11 titulares · banca = suma de la banca · por, def, med, ata = los titulares por línea · n = titulares con tasación
  tipo = suma de los 11 más caros entre los convocados en sus 10 partidos ANTERIORES (se sabe días antes) · hab = promedio del once en esos 10
"""
import sys, pandas as pd, numpy as np
D = sys.argv[1] + '/'
LIG = ['GB1', 'ES1', 'IT1', 'L1', 'FR1']
g = pd.read_csv(D + 'games.csv', usecols=['game_id', 'competition_id', 'season', 'date', 'home_club_id', 'away_club_id', 'home_club_goals', 'away_club_goals', 'home_club_name', 'away_club_name'], parse_dates=['date'])
g = g[g.season >= 2016]
clubes = set(g[g.competition_id.isin(LIG)].home_club_id.dropna().astype(int))
g = g[g.home_club_id.isin(clubes) | g.away_club_id.isin(clubes)]
l = pd.concat(x[x.game_id.isin(g.game_id)] for x in pd.read_csv(D + 'game_lineups.csv', usecols=['game_id', 'player_id', 'club_id', 'type', 'position'], chunksize=500000))
l = l.drop_duplicates(['game_id', 'player_id']).merge(g[['game_id', 'date']], on='game_id')
l = l[l.club_id.isin(clubes)]
v = pd.read_csv(D + 'player_valuations.csv', usecols=['player_id', 'date', 'market_value_in_eur'], parse_dates=['date']).dropna().sort_values('date')
v['date'] = v.date.astype('datetime64[ns]'); l['date'] = l.date.astype('datetime64[ns]')
v['player_id'] = v.player_id.astype('int64'); l['player_id'] = l.player_id.astype('int64')
l = pd.merge_asof(l.sort_values('date'), v, on='date', by='player_id', allow_exact_matches=False)
l['v'] = l.market_value_in_eur / 1e6
l['tit'] = l.type.eq('starting_lineup')
def linea(p):
    p = str(p).lower()
    return 'por' if 'goalkeeper' in p else 'med' if 'mid' in p else 'def' if 'back' in p or 'defen' in p or 'sweeper' in p else 'ata'
l['lin'] = l.position.map(linea)
print('alineaciones', len(l), 'titulares con valor', round(float(l[l.tit].v.notna().mean()), 4))
out = []
for c, z in l.sort_values(['date', 'game_id']).groupby('club_id'):
    hist = []      # ({jugador: valor}, once)
    for (d, gid), q in z.groupby(['date', 'game_id'], sort=True):
        t = q[q.tit]; once = t.v.sum(); ult = hist[-10:]; cand = {}
        for js, _ in ult: cand.update(js)
        tipo = sum(sorted(cand.values(), reverse=True)[:11]) if len(ult) >= 5 else np.nan
        hab = np.mean([o for _, o in ult]) if len(ult) >= 5 else np.nan
        pl = t.groupby('lin').v.sum()
        out.append((gid, int(c), len(t), int(t.v.notna().sum()), once, q[~q.tit].v.sum(), *(pl.get(k, 0) for k in ('por', 'def', 'med', 'ata')), tipo, hab))
        hist.append((dict(zip(q.player_id, q.v.fillna(0))), once))
o = pd.DataFrame(out, columns=['game_id', 'club_id', 'tit', 'n', 'once', 'banca', 'por', 'def', 'med', 'ata', 'tipo', 'hab'])
h = g.merge(o.add_suffix('_h'), left_on=['game_id', 'home_club_id'], right_on=['game_id_h', 'club_id_h'], how='left').merge(o.add_suffix('_a'), left_on=['game_id', 'away_club_id'], right_on=['game_id_a', 'club_id_a'], how='left')
h = h.drop(columns=['game_id_h', 'club_id_h', 'game_id_a', 'club_id_a'])
h = h[h.competition_id.isin(LIG)].sort_values(['date', 'game_id'])
for c in h.columns:
    if h[c].dtype == float: h[c] = h[c].round(2)
h.to_csv('valor_once.csv', index=False)
print(h.groupby(['season', 'competition_id']).agg(partidos=('game_id', 'size'), con_once=('once_h', lambda x: int((x > 0).sum())), tit=('tit_h', 'mean'), n=('n_h', 'mean')).to_string())
