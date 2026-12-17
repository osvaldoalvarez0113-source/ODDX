/* Lista de valores de mercado (CSV de Hugging Face) → valores-futbol.json, lo mínimo que usa scripts/once_futbol.js.
   Uso: node scripts/valores_futbol.js lista.csv   (workflow «Valores de los jugadores de futbol») */
'use strict';
const fs = require('fs'), path = require('path');
const LIGA = { 'Premier League': 'eng.1', LaLiga: 'esp.1', 'Serie A': 'ita.1', Bundesliga: 'ger.1', 'Ligue 1': 'fra.1' };
function filas(txt) {   // CSV con comillas
  const out = []; let f = [], c = '', q = false;
  for (let i = 0; i < txt.length; i++) { const x = txt[i];
    if (q) { if (x === '"') { if (txt[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; }
    else if (x === '"') q = true; else if (x === ',') { f.push(c); c = ''; } else if (x === '\n') { f.push(c); out.push(f); f = []; c = ''; } else if (x !== '\r') c += x; }
  if (c || f.length) { f.push(c); out.push(f); } return out;
}
function armar(txt, corte, hasta) {
  const F = filas(txt), H = F[0], i = n => { const k = H.indexOf(n); if (k < 0) throw new Error('falta la columna ' + n); return k; };
  const iN = i('name'), iL = i('league'), iC = i('club'), iI = i('club_id'), iV = i('market_value_eur'), iS = i('shirt_number'), ligas = {};
  F.slice(1).forEach(r => { const l = LIGA[r[iL]]; if (!l || !r[iN]) return; const L = ligas[l] || (ligas[l] = { clubes: {}, j: [] }); L.clubes[r[iI]] = r[iC]; L.j.push([r[iN], +r[iI], +(+r[iV] / 1e6).toFixed(3) || 0, parseInt(r[iS], 10) || 0]); });
  const n = Object.values(ligas).map(L => [Object.keys(L.clubes).length, L.j.length]);
  if (n.length !== 5 || n.some(x => x[0] < 18 || x[1] < 350)) throw new Error('lista incompleta: ' + JSON.stringify(n));   // no se pisa la buena con una mala
  return { _: 'Valor de mercado en millones de euros, de Transfermarkt. Lista de minmaxxxer en Hugging Face (transfermarkt-player-market-values-2026-11), licencia CC BY 4.0. j = [nombre, club, valor, camiseta]', corte, hasta, ligas };
}
module.exports = { filas, armar };
if (require.main === module) {
  const d = armar(fs.readFileSync(process.argv[2], 'utf8'), '2026-11-19', '2027-07-01');
  fs.writeFileSync(path.join(__dirname, '..', 'valores-futbol.json'), JSON.stringify(d));
  console.log('valores-futbol.json:', Object.entries(d.ligas).map(([l, L]) => l + ' ' + Object.keys(L.clubes).length + ' clubes ' + L.j.length + ' jugadores').join(' · '));
}
