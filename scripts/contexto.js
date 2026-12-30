'use strict';
/* EL EXPEDIENTE DEL PARTIDO para los dos agentes (27-dic-2026, pedido por Osvaldo: «pásales todo lo que pueda mejorar un análisis»).
   Junta lo que OVA ya sabe y antes no les llegaba: qué es y cuánto pesa cada baja, quiénes son los importantes que hay que confirmar, cara a cara, tabla, cansancio y próximo partido,
   clima, cuánto se movió el precio, los números de cada jugada y su propio récord. Cada pieza va por separado: si una falla o no hay dato, esa no sale y lo demás sigue.
   Solo informa: no cambia ningún %, la regla de OVA ni cómo se califica. Lo llama scripts/agente.js; las funciones puras se prueban en pruebas.js */
const path = require('path'), R = path.join(__dirname, '..'), C = require(R + '/calculadora.js'), B = require(R + '/bajas.js'), Z = require(R + '/desglose.js'), D = 864e5;
const RAW = 'https://raw.githubusercontent.com/osvaldoalvarez0113-source/ODDX/', S = 'https://site.api.espn.com/apis/site/v2/sports/', MEM = {};
const pide = u => MEM[u] = MEM[u] || C.callado(C.pedir(u)), eqs = g => [g.h, g.a], intenta = f => { try { return f(); } catch (e) { return undefined; } }, vacio = o => o == null || (typeof o === 'object' && !Object.keys(o).length);

/* cada baja con su posición y su peso, las que más pesan primero. l = [{n, e: estado, c: comentario de ESPN, r: vuelve}] */
function bajas(l, rol) {
  return l.map(x => { const r = rol(x.n); return { k: r && r.k != null ? r.k : -1, t: x.n + ': ' + [x.e, r ? B.dice(r) : 'sin datos de cuánto juega', x.c, x.r ? 'ESPN calcula que vuelve el ' + x.r : ''].filter(Boolean).map(t => String(t).replace(/\.$/, '')).join('. ') }; }).sort((a, b) => b.k - a.k).slice(0, 14).map(x => x.t);
}
/* qué pierde el equipo según la FUNCIÓN del que falta (NBA, 29-dic-2026, idea de Osvaldo; docs/MEDICION-BAJAS-POSICION-2026-12.md). fn = valores-nba.json → fn[id]; l = [{n, e, dud}] */
const PIERDE = { anota: ['el que más anota', 'puntos', 'el equipo anota menos y la defensa queda casi igual'], reparte: ['el que más reparte', 'asistencias', 'baja un poco lo que anotan los dos'], rebotea: ['el que más rebotea', 'rebotes', 'anotan casi igual, pero el rival les anota más'] };
function quePierde(fn, l) {
  if (!fn) return []; const o = {}; Object.keys(PIERDE).forEach(k => { const n = fn[k] && fn[k][0], b = n && (l || []).find(x => B.limpia(x.n) === B.limpia(n)); if (!b || /probable/i.test(b.e)) return; const z = o[n] = o[n] || { d: b.dud || !/^(out|injured|susp|doubt)/i.test(b.e), q: [], p: [] }; z.q.push(PIERDE[k][0] + ' (' + fn[k][1] + ' ' + PIERDE[k][1] + ' por juego)'); z.p.push(PIERDE[k][2]); });
  return Object.keys(o).map(n => (o[n].d ? 'En duda ' : 'Falta ') + n + ', ' + o[n].q.join(' y ') + '. Sin alguien así, lo normal: ' + o[n].p.join('; ') + '.');
}
/* los importantes de un equipo que NO están en la lista de bajas: hay que confirmar que juegan */
function confirmar(E, fuera, max) {
  if (!E) return []; const ya = (fuera || []).map(B.limpia);
  return Object.keys(E.l || {}).filter(q => E.l[q][2] >= 2 && !ya.includes(q)).map(q => E.l[q]).sort((a, b) => b[2] - a[2]).slice(0, max || 8).map(z => z[0] + ' (' + z[1] + (z[2] === 3 ? ', clave' : '') + ': ' + z[3] + ')');
}
function caraACara(r, g) {
  const s = ((r && r.seasonseries) || []).find(z => (z.events || []).length); if (!s) return undefined;
  const l = s.events.filter(e => e.status === 'post' && Date.parse(e.date) < g.ts).sort((a, b) => Date.parse(b.date) - Date.parse(a.date)).slice(0, 5).map(e => { const q = h => (e.competitors || []).find(c => c.homeAway === h) || {}, n = c => String((c.team || {}).id) === g.h.id ? g.h.c : g.a.c, H = q('home'), A = q('away'); return H.score == null ? '' : String(e.date).slice(0, 10) + ': ' + n(H) + ' ' + H.score + '-' + A.score + ' ' + n(A) + ' (en casa de ' + n(H) + ')'; }).filter(Boolean);
  return l.length ? l : undefined;
}
/* cuánto se movió el precio desde que abrió, en puntos de % sin comisión */
function movimiento(q, g) {
  if (!q || !q.ab) return undefined; const p = o => { const v = [o.h, o.d, o.a].map(x => x == null ? 0 : 1 / C.dec(x, 'us')), s = v[0] + v[1] + v[2]; return [v[0] / s, v[2] / s]; };
  if ((q.d == null) !== (q.ab.d == null)) return undefined; const a = p(q.ab), b = p(q), d = b.map((x, i) => Math.round(100 * (x - a[i]))), i = Math.abs(d[0]) >= Math.abs(d[1]) ? 0 : 1, n = eqs(g)[i].c; if (!isFinite(d[i])) return undefined;
  return Math.abs(d[i]) < 3 ? 'casi no se ha movido desde que abrió' : n + (d[i] > 0 ? ' subió ' : ' bajó ') + Math.abs(d[i]) + ' puntos desde que abrió' + (Math.abs(d[i]) >= 5 ? ': es mucho, busca qué pasó' : '');
}
function clima(r) { const w = r && r.gameInfo && r.gameInfo.weather; if (!w || w.temperature == null || (r.gameInfo.venue || {}).indoor) return undefined; return [w.temperature + ' °F', w.conditionId && isNaN(w.conditionId) ? w.conditionId : '', w.gust != null ? 'ráfagas de ' + w.gust + ' mph' : '', w.precipitation ? 'lluvia o nieve ' + w.precipitation + '%' : ''].filter(Boolean).join(', '); }
/* el portero anunciado, lo que para y si es el que más juega */
function porteroTxt(n, r, id, cambio) {
  const G = (r && r.goalies) || {}, l = (([G.homeTeam, G.awayTeam].find(z => z && String(z.teamId) === id) || {}).athletes) || [], est = (a, k) => { const s = (a.statistics || []).find(z => z.name === k); return s ? parseFloat(s.displayValue) : NaN; }, a = l.find(z => B.limpia(z.displayName) === B.limpia(n)), j = a ? est(a, 'games') : NaN, mx = Math.max(0, ...l.filter(z => z !== a).map(z => est(z, 'games') || 0));
  return n + (a && isFinite(est(a, 'savePct')) ? ': para ' + (100 * est(a, 'savePct')).toFixed(1) + ' de cada 100 en ' + j + ' juegos' + (mx > 1.4 * j ? '; es el SUPLENTE' : '') : '') + (cambio ? '. Cambió: antes era ' + cambio.antes : '');
}
/* los datos de los últimos 5 que apoyan (✅) o van en contra (⚠️) de una jugada: la misma cuenta que enseña la app */
function numeros(j, i) { const n = i && intenta(() => C.numerosDe(j, i)); return n && n.l && n.l.length ? n.l.map(x => (x.m === 'a' ? '✅ ' : x.m === 'c' ? '⚠️ ' : '') + String(x.t).replace(/<[^>]+>/g, '')) : undefined; }

/* SU PROPIO RÉCORD, para que aprendan de sus fallos. R0 = uno-registro.json; cual = 1 o 2. Con menos de 10 se dice que son pocas */
const CLASE = l => /^(L|V|ML|MV)$/.test(l) ? 'que un equipo gane' : /^(LE|VE|LX|XV|PL|PV)$/.test(l) ? 'que un equipo no pierda, o no por mucho' : /^(GL|GV|UL|UV)$/.test(l) ? 'puntos o goles de un equipo' : 'goles o puntos del partido';
const DEPN = { fut: 'fútbol', nba: 'NBA', nhl: 'NHL', nfl: 'NFL', mlb: 'MLB' };
function cuenta(l) { return { n: l.length, si: l.filter(x => x.res === 1).length, esp: l.reduce((a, x) => a + (x.p || 0), 0) }; }
const dila = (t, c) => t + ': ' + c.si + ' de ' + c.n + ', se esperaban ' + c.esp.toFixed(1) + (c.n < 10 ? ' (pocas, no saques conclusiones)' : '');
function record(R0, cual, dep) {
  if (!R0) return undefined; const v = o => Object.values(o || {}).filter(x => x.res === 0 || x.res === 1), grupos = (l, f) => { const m = {}; l.forEach(x => (m[f(x)] = m[f(x)] || []).push(x)); return Object.entries(m).sort((a, b) => b[1].length - a[1].length); };
  if (cual === 1) { const l = v(R0.ag).sort((a, b) => b.ts - a.ts); if (!l.length) return undefined;
    return { todo: dila('Tus picks', cuenta(l)), por_deporte: grupos(l, x => DEPN[x.dep] || x.dep).map(([k, z]) => dila(k, cuenta(z))), por_clase: grupos(l, x => CLASE(x.lado)).map(([k, z]) => dila(k, cuenta(z))), ultimos_fallos: l.filter(x => !x.res && (!dep || x.dep === dep)).slice(0, 4).map(x => x.t + ' (' + x.par + ', ' + x.fin + ')') }; }
  const l = v(R0.picks).filter(x => x.a2 === 'si' || x.a2 === 'no').sort((a, b) => b.ts - a.ts); if (!l.length) return undefined;
  return { las_que_dejaste_pasar: dila('OVA', cuenta(l.filter(x => x.a2 === 'si'))), las_que_no_te_gustaron: dila('OVA', cuenta(l.filter(x => x.a2 === 'no'))), pasaste_y_falló: l.filter(x => x.a2 === 'si' && !x.res).slice(0, 4).map(x => x.t + ' (' + x.par + ', ' + x.fin + ')'), no_te_gustó_y_salió: l.filter(x => x.a2 === 'no' && x.res).slice(0, 4).map(x => x.t + ' (' + x.par + ', ' + x.fin + ')') };
}
const registro = async () => pide(RAW + 'uno/uno-registro.json');

async function expediente(g, js) {
  const fut = g.dep === 'fut', [r, roles, les, li, val] = await Promise.all([pide(C.url.resumen(g)).then(x => x && !fut ? C.conBajas(g, x) : x), g.dep === 'mlb' ? null : pide(RAW + 'datos/roles-' + g.dep + '.json'), fut || g.dep === 'mlb' ? null : pide(RAW + 'datos/lesiones-' + g.dep + '.json'), pide(C.url.linea(g)), g.dep === 'nba' ? pide('valores-nba.json') : null]);
  const o = {}, pon = (k, f) => { const v = intenta(f); if (!vacio(v)) o[k] = v; }; if (!r) return o;
  const por = f => { const z = {}; eqs(g).forEach(e => { const v = intenta(() => f(e)); if (!vacio(v)) z[e.c] = v; }); return z; }, rolDe = id => n => B.rolEn(roles, n, id);
  if (fut) {
    const G = {}; eqs(g).forEach(e => { G[e.id] = B.gente(r, e.id); }); const once = eqs(g).every(e => G[e.id].filter(p => p.tit).length === 11);
    if (once) { pon('titulares_de_hoy', () => por(e => G[e.id].filter(p => p.tit).map(p => { const x = B.rolEn(roles, p.n, e.id); return p.n + (x && x.p ? ' (' + x.p + (x.k === 3 ? ', clave' : '') + ')' : ''); }))); pon('importantes_que_hoy_no_empiezan', () => por(e => B.fijos(G[e.id], e.id, [], roles).map(z => z.n + ': ' + (z.s === 'banca' ? 'está en la banca' : 'ni está en la lista del partido, busca por qué') + '. ' + B.dice(z.r)))); }
    else pon('confirma_si_juegan', () => por(e => confirmar(roles && roles.eq && roles.eq[e.id], [], 9)));
  } else if (g.dep !== 'mlb') {
    const eq = id => Object.values((les && les.equipos) || {}).find(z => String(z.id) === id), lista = e => { const m = {}; (((r.injuries || []).find(z => String((z.team || {}).id) === e.id) || {}).injuries || []).forEach(i => { const n = (i.athlete || {}).displayName; if (n) m[B.limpia(n)] = { n, e: i.status, dud: C.vuelve(i, g.ts) }; }); ((eq(e.id) || {}).l || []).forEach(x => { const q = m[B.limpia(x.n)]; if (q) { q.c = /…$/.test(x.c || '') || (x.c || '').length > 20 ? x.c : ''; q.r = x.r; } }); return Object.values(m).filter(x => !/active$/i.test(x.e || '') || /inactive/i.test(x.e)); };
    pon('bajas_y_cuanto_pesan', () => por(e => bajas(lista(e).map(x => ({ n: x.n, e: x.e + (x.dud ? ', pero puede volver hoy: confírmalo' : ''), c: x.c, r: x.dud ? '' : x.r })), rolDe(e.id))));
    if (val) pon('que_pierde_cada_equipo', () => por(e => quePierde((val.fn || {})[e.id], lista(e))));
    pon('confirma_si_juegan', () => por(e => { const f = lista(e).map(x => B.limpia(x.n)); if (val) return ((val.eq || {})[e.id] || []).filter(z => !f.includes(B.limpia(z[1]))).slice(0, 5).map(z => z[1] + ' (juega ' + Math.round(z[3]) + ' minutos)'); const L = ((r.leaders || []).find(z => String((z.team || {}).id) === e.id) || {}).leaders || [], u = {}; L.forEach(k => { const a = (k.leaders || [])[0]; if (a && a.athlete && !f.includes(B.limpia(a.athlete.displayName))) u[a.athlete.displayName] = (u[a.athlete.displayName] || []).concat((k.displayName || k.name) + ' ' + a.displayValue); }); return Object.entries(u).slice(0, 5).map(([n, t]) => n + ' (' + t.join('; ') + ')'); }));
  }
  if (g.dep === 'nhl') pon('porteros_de_hoy', () => por(e => { const j = ((les && les.juegan) || []).find(z => String(z.id) === g.id), n = j && (e === g.h ? j.gh : j.ga); if (!n) return 'todavía sin anunciar: búscalo'; return porteroTxt(n, r, e.id, (j.cambios || []).find(c => c.ahora === n)); }));
  /* el partido, parte por parte (28-dic-2026): lo mismo que se ve en Equipos, en frases */
  if (g.dep !== 'mlb') { const d = fut ? 'futbol' : g.dep, H = await pide(RAW + 'peligro/desglose-' + d + '.json'), l = fut ? [g.h, g.a] : [g.a, g.h]; if (H && H.v === 2 && g.ts - Date.parse(H.generado) < 5 * D) pon('desglose', () => Z.frases(H, l.map(e => e.ab), l.map(e => e.c), fut ? 0 : 1, d)); }
  pon('cara_a_cara', () => caraACara(r, g));
  if (g.dep !== 'mlb') pon('tabla', () => por(e => { const s = C.estado(r, e.id); return s.pos ? s.pos + '.º de ' + s.n + (fut ? '' : ' en su división o grupo') : undefined; }));
  pon('clima', () => clima(r)); pon('precio', () => movimiento(C.cuotas(li), g));
  if (fut) { const c = await Promise.all(eqs(g).map(async e => { const j = await pide(S + 'soccer/all/teams/' + e.id + '/schedule?fixture=true'), n = ((j && j.events) || []).filter(v => Date.parse(v.date) > g.ts + 36e5).sort((a, b) => Date.parse(a.date) - Date.parse(b.date))[0], u = C.estado(r, e.id).ult[0], d = n && Math.round((Date.parse(n.date) - g.ts) / D); return [e.c, [u ? 'jugó hace ' + Math.round((g.ts - u.ts) / D) + ' días' : '', n ? 'vuelve a jugar en ' + d + (d === 1 ? ' día' : ' días') + ' (' + n.name + ((n.league || {}).name ? ', ' + n.league.name : '') + ')' + (d <= 4 ? ': puede rotar' : '') : ''].filter(Boolean).join('; ')]; })); pon('cansancio_y_calendario', () => Object.fromEntries(c.filter(x => x[1]))); }
  return o;
}
module.exports = { quePierde, expediente, registro, record, numeros, bajas, confirmar, caraACara, movimiento, clima, porteroTxt };
