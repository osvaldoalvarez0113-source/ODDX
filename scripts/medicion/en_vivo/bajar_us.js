'use strict';
/* Medición en vivo NBA y MLB: baja cómo iba cada juego por dentro y lo deja compacto (rama «datos-vivo-us», medir-vivo-us.yml, a mano).
   MLB 2023-2026 (API oficial): estado ANTES de cada turno al bate. NBA 2023-24 a 2025-26 (jugadas de ESPN): cada canasta y cada tiro.
   Uso: node bajar_us.js <carpeta> <mlb|nba> <filas_nba.json> */
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const DIR = process.argv[2], DEP = process.argv[3], UA = { 'User-Agent': 'Mozilla/5.0 (compatible; OVA-medicion/1.0)', Accept: 'application/json' };
const espera = ms => new Promise(r => setTimeout(r, ms));
async function getJ(u) { for (let i = 0; i < 4; i++) { const c = new AbortController(), t = setTimeout(() => c.abort(), 25000); try { const r = await fetch(u, { headers: UA, signal: c.signal }); if (r.ok) { const j = await r.json(); clearTimeout(t); return j; } if (r.status === 404) { clearTimeout(t); return null; } } catch (e) { } clearTimeout(t); await espera(900 * (i + 1)); } return null; }
async function tandas(l, n, f) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < l.length) { const k = i++; await f(l[k], k); } })); }
const guardar = (f, o) => { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(path.join(DIR, f), zlib.gzipSync(JSON.stringify(o), { level: 9 })); };

async function mlb(y) {
  const A = 'https://statsapi.mlb.com/api/', sc = await getJ(A + 'v1/schedule?sportId=1&season=' + y + '&gameType=R,F,D,L,W&fields=dates,games,gamePk,gameDate,gameType,status,abstractGameState,detailedState,teams,home,away,score,team,id,name'), G = [], vis = {};
  ((sc && sc.dates) || []).forEach(d => d.games.forEach(g => { if (g.status.abstractGameState === 'Final' && !/Postpon|Cancel/i.test(g.status.detailedState) && g.teams.home.score != null && !vis[g.gamePk]) { vis[g.gamePk] = 1; G.push(g); } }));
  const out = []; let mal = 0;
  await tandas(G, 12, async g => {
    const j = await getJ(A + 'v1/game/' + g.gamePk + '/playByPlay?fields=allPlays,result,type,awayScore,homeScore,about,inning,isTopInning,isComplete,count,outs,matchup,pitcher,id,postOnFirst,postOnSecond,postOnThird');
    if (!j || !j.allPlays || !j.allPlays.length) { mal++; return; }
    const e = []; let p = null, vs = 0, hs = 0;
    j.allPlays.forEach(x => {
      const a = x.about, medio = a.inning * 2 + (a.isTopInning ? 0 : 1), nuevo = !p || p.medio !== medio;
      const outs = nuevo ? 0 : p.outs, b = nuevo ? (a.inning > 9 && g.gameType === 'R' ? 2 : 0) : p.b;
      e.push([a.inning, a.isTopInning ? 0 : 1, Math.min(2, outs), b, hs, vs, x.matchup.pitcher.id]);
      hs = x.result.homeScore != null ? x.result.homeScore : hs; vs = x.result.awayScore != null ? x.result.awayScore : vs;
      p = { medio, outs: x.count.outs, b: (x.matchup.postOnFirst ? 1 : 0) + (x.matchup.postOnSecond ? 2 : 0) + (x.matchup.postOnThird ? 4 : 0) };
    });
    if (hs !== g.teams.home.score || vs !== g.teams.away.score) { mal++; return; }
    out.push({ id: g.gamePk, ts: Date.parse(g.gameDate), ty: g.gameType, h: g.teams.home.team.name, a: g.teams.away.team.name, hs, vs, e });
  });
  console.log('MLB ' + y + ': juegos ' + G.length + ' · guardados ' + out.length + ' · sin cuadrar ' + mal); guardar('mlb-' + y + '.json.gz', out);
}
async function nba(sk, ids) {
  const C = 'https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba/events/', out = []; let mal = 0;
  await tandas(ids, 10, async f => {
    const base = C + f.id + '/competitions/' + f.id + '/plays?limit=1000', j = await getJ(base); if (!j || !j.items || !j.items.length) { mal++; return; }
    let it = j.items; for (let p = 2; p <= (j.pageCount || 1); p++) { const q = await getJ(base + '&page=' + p); if (q && q.items) it = it.concat(q.items); }
    const s = [], t = [], eq = {}; let lh = 0, la = 0;
    it.forEach(x => {
      const per = x.period && x.period.number, v = x.clock && x.clock.value; if (!per || typeof v !== 'number') return;
      const seg = Math.round(per <= 4 ? per * 720 - v : 2880 + (per - 4) * 300 - v), h = +x.homeScore, a = +x.awayScore;
      if (isFinite(h) && isFinite(a) && (h !== lh || a !== la) && h >= lh && a >= la) { if (x.team && x.scoringPlay && (h > lh) !== (a > la)) { const m = /teams\/(\d+)/.exec(x.team.$ref || ''); if (m) eq[m[1]] = h > lh ? 0 : 1; } s.push([seg, h, a]); lh = h; la = a; }
      if (x.shootingPlay && !/free throw/i.test((x.type && x.type.text) || x.text || '')) { const m = /teams\/(\d+)/.exec((x.team && x.team.$ref) || ''); if (m) t.push([seg, m[1], /three point|3-pt|3pt/i.test(x.text || '') || x.scoreValue === 3 || x.pointsAttempted === 3 ? 3 : 2, x.scoringPlay ? 1 : 0]); }
    });
    t.forEach(x => { x[1] = eq[x[1]] == null ? -1 : eq[x[1]]; });
    if (lh - la !== f.mar || lh + la !== f.tot) { mal++; return; }
    out.push({ id: f.id, ts: f.ts, sk, ty: f.ty, hs: lh, as: la, s, t });
  });
  console.log('NBA ' + sk + ': juegos ' + ids.length + ' · guardados ' + out.length + ' · sin cuadrar ' + mal); guardar('nba-' + sk + '.json.gz', out);
}
(async () => {
  if (DEP === 'mlb') for (const y of [2023, 2024, 2025, 2026]) await mlb(y);
  else { const F = JSON.parse(fs.readFileSync(process.argv[4], 'utf8')); for (const sk of [2023, 2024, 2025]) await nba(sk, F.filter(x => x.sk === sk)); }
})().catch(e => { console.error(e); process.exit(1); });
