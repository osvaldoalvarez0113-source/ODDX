'use strict';
/* Solo mide (21-dic-2026; lo corrió el robot de la rama medir-ofensiva-mlb y dejó las ramas datos-pa-mlb-AAAA). Por juego de MLB: abridores (id y mano) y, por equipo, sus turnos al bate resumidos contra zurdo y contra derecho
   (eventos para wOBA y OPS). Y de Baseball Savant, por abridor y semana: turnos, xwOBA y wOBA en contra. Uso: node bajar_pa_mlb.js 2024 salida */
const fs = require('fs'), A = 'https://statsapi.mlb.com/api/v1', Y = +process.argv[2], OUT = process.argv[3] || '.';
const dor = ms => new Promise(r => setTimeout(r, ms));
async function pide(u, txt) { let e; for (let i = 0; i < 6; i++) { try { const r = await fetch(u, { signal: AbortSignal.timeout(120000), headers: { 'user-agent': 'Mozilla/5.0' } }); if (!r.ok) throw new Error('HTTP ' + r.status); return txt ? await r.text() : await r.json(); } catch (x) { e = x; await dor(1500 * (i + 1)); } } throw e; }
async function fila(l, n, f) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < l.length) { const k = i++; await f(l[k], k); } })); }
/* orden de cada casilla: PA, 1B, 2B, 3B, HR, BB (sin intencional), IBB, HBP, SF, SH+interferencia (fuera de AB), K */
const EV = { single: 1, double: 2, triple: 3, home_run: 4, walk: 5, intent_walk: 6, hit_by_pitch: 7, sac_fly: 8, sac_fly_double_play: 8, sac_bunt: 9, sac_bunt_double_play: 9, catcher_interf: 9, strikeout: 10, strikeout_double_play: 10 };
const NO = /^(pickoff|caught_stealing|stolen_base|wild_pitch|passed_ball|balk|other_advance|other_out|runner|game_advisory|ejection|defensive|pitching|offensive|cs_|pickoff_)/;
function csv(t) { const R = []; let r = [], f = '', q = false; for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; } else if (c === '"') q = true; else if (c === ',') { r.push(f); f = ''; } else if (c === '\n') { r.push(f); R.push(r); r = []; f = ''; } else if (c !== '\r') f += c; } if (f || r.length) { r.push(f); R.push(r); } return R; }
(async () => {
  const s = await pide(`${A}/schedule?sportId=1&gameType=R&startDate=${Y}-03-01&endDate=${Y}-11-30&fields=dates,date,games,gamePk,officialDate,gameDate,status,abstractGameState,detailedState,teams,home,away,team,id,score,venue`);
  const G = {}; s.dates.forEach(d => d.games.forEach(g => { if (g.status.abstractGameState === 'Final' && g.teams.home.score != null && !/Postponed|Cancelled/.test(g.status.detailedState)) G[g.gamePk] = { pk: g.gamePk, f: g.officialDate, t: g.gameDate, h: g.teams.home.team.id, a: g.teams.away.team.id, hs: g.teams.home.score, as: g.teams.away.score, v: g.venue && g.venue.id }; }));
  const l = Object.values(G); let mal = 0, raros = {}, n = 0; console.log(Y, 'juegos', l.length);
  await fila(l, 8, async g => {
    try {
      const p = await pide(`${A}/game/${g.pk}/playByPlay?fields=allPlays,result,type,eventType,about,isTopInning,isComplete,matchup,pitcher,id,pitchHand,code`);
      g.b = { h: { L: Array(11).fill(0), R: Array(11).fill(0) }, a: { L: Array(11).fill(0), R: Array(11).fill(0) } };
      (p.allPlays || []).forEach(x => { const e = x.result && x.result.eventType, top = x.about && x.about.isTopInning, m = x.matchup || {}, mano = m.pitchHand && m.pitchHand.code; if (!e || !m.pitcher) return;
        const k = top ? 'sh' : 'sa'; if (!g[k]) { g[k] = m.pitcher.id; g[k + 'm'] = mano; }
        if (NO.test(e)) return; const c = g.b[top ? 'a' : 'h'][mano === 'L' ? 'L' : 'R']; c[0]++; if (EV[e]) c[EV[e]]++; else raros[e] = (raros[e] || 0) + 1; });
    } catch (e) { mal++; g.b = null; }
    if (++n % 500 === 0) console.log(n);
  });
  fs.writeFileSync(`${OUT}/juegos-${Y}.json`, JSON.stringify(l)); console.log('fallaron', mal, 'otros eventos', JSON.stringify(raros));
  /* Savant: por semana, cada lanzador con su xwOBA en contra (promedio de sus turnos de esa semana) */
  const f0 = l.map(g => g.f).sort()[0], f1 = l.map(g => g.f).sort().pop(), S = [], add = (d, k) => new Date(Date.parse(d) + k * 864e5).toISOString().slice(0, 10); let cab = null;
  for (let d = f0; d <= f1; d = add(d, 7)) {
    const u = `https://baseballsavant.mlb.com/statcast_search/csv?all=true&hfGT=R%7C&hfSea=${Y}%7C&player_type=pitcher&game_date_gt=${d}&game_date_lt=${add(d, 6)}&group_by=name&min_pitches=0&min_results=0&min_pas=0&sort_col=pitches&player_event_sort=api_p_release_speed&sort_order=desc`;
    try { const r = csv((await pide(u, true)).replace(/^\uFEFF/, '')); cab = r[0]; const ix = n => cab.indexOf(n), w = []; r.slice(1).forEach(x => { const o = [+x[ix('player_id')], +x[ix('pa')], parseFloat(x[ix('xwoba')]), parseFloat(x[ix('woba')])]; if (o[0] && o[1] > 0) w.push(o); }); S.push({ d, w }); console.log('savant', d, w.length); } catch (e) { console.log('savant', d, 'falló', e.message); S.push({ d, w: null }); }
  }
  console.log('columnas', (cab || []).slice(0, 60).join(',')); fs.writeFileSync(`${OUT}/savant-${Y}.json`, JSON.stringify(S));
})().catch(e => { console.log('ERROR', e); process.exit(1); });
