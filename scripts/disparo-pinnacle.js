/* Disparos de los escáneres de Pinnacle desde la liga (liga.yml corre cada 30 min por cron-job.org).
   GitHub atrasaba los horarios propios de valor-nhl-nfl.yml y valor-futbol-nba.yml hasta 18 h; la liga sí corre a su hora,
   así que ella decide cuándo disparar cada uno. Todo en hora de Chicago.

   NHL y NFL (valor-nhl-nfl.yml, tope 70 llamadas al mes; 1 llamada por deporte):
   - NHL los días con juego. NFL jueves, sábado, domingo, lunes y el 25 de diciembre, si hay juego ese día.
   - 1.ª corrida: 4:30 p. m.; si el primer juego es de tarde (antes de las 6 p. m.), 2 h antes de ese juego (nunca antes de las 8 a. m.).
   - 2.ª corrida, solo esos días de juego temprano: 4:30 p. m., solo NHL y solo si quedan juegos de NHL de noche (6 p. m. o más tarde),
     y solo si el presupuesto deja apartada 1 llamada por cada día que falta del mes (y otra más los días de NFL).
   Fútbol y NBA (valor-futbol-nba.yml, tope 80 al mes; 5 ligas = 1 llamada, Champions = 1, NBA = 1):
   - Fútbol (las 5 ligas grandes y la Champions, lo único que trae el escáner): 2 h antes del primer partido del día. Sin partido de
     esas ligas hoy, no gasta (el archivo cubre 72 h). La Champions va en la misma corrida solo el día que juega.
     Solo si queda apartada 1 llamada para la NBA por cada día que falta del mes.
   - NBA: como la 1.ª de NHL (4:30 p. m., o 2 h antes si hay juego de tarde).
   - Si ya empezaron todos los juegos de ese deporte hoy, no gasta. Cada deporte una sola vez al día: la liga cuenta las corridas de hoy
     por su nombre («[nhl,nfl]», «[futbol,champions]»…; sin corchetes = todos los deportes del escáner).
   Uso en liga.yml:
     node scripts/disparo-pinnacle.js desde                               → medianoche de hoy en Chicago (ISO UTC)
     node scripts/disparo-pinnacle.js <registro> <hechas-nhl> <hechas-fn>  → una línea «<workflow> <deportes>» por disparo
       (hechas-* = JSON con los nombres de las corridas de hoy). Las llamadas del mes se leen de pinnacle-*.json → uso. */
const fs = require('fs');

const TZ = 'America/Chicago', M = 60e3;
const HORA = 16 * 60 + 30, TARDE = 18 * 60, MARGEN = 120, TEMPRANO = 8 * 60;   // minutos desde la medianoche de Chicago
const NFL_DIAS = ['Thu', 'Sat', 'Sun', 'Mon'];
const TOPE = { nhlnfl: 70, fn: 80 };
const LIGAS5 = ['soccer/eng.1', 'soccer/esp.1', 'soccer/ita.1', 'soccer/ger.1', 'soccer/fra.1'], CHAMPIONS = 'soccer/uefa.champions';

function chicago(ts) {   // { dia: '2026-12-15', sem: 'Tue', min: minutos desde la medianoche }
  const p = {}; new Intl.DateTimeFormat('en-US', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date(ts)).forEach(x => { p[x.type] = x.value; });
  return { dia: p.year + '-' + p.month + '-' + p.day, sem: p.weekday, min: (+p.hour) * 60 + (+p.minute) };
}
const hh = m => Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0');
const diaNfl = c => NFL_DIAS.includes(c.sem) || c.dia.slice(5) === '12-25';

/* Medianoche de hoy en Chicago, en ISO UTC (para preguntarle a GitHub qué corrió hoy). */
function inicioDia(ahora) {
  const c = chicago(ahora), d = new Date(ahora); return new Date(ahora - c.min * M - d.getUTCSeconds() * 1000 - d.getUTCMilliseconds()).toISOString().slice(0, 19) + 'Z';
}

/* Días de Chicago que faltan del mes, sin contar hoy (el tope cuenta por mes; las corridas van de día en Chicago). */
function diasRestantes(ahora) {
  const hoy = chicago(ahora), out = []; let t = ahora + 864e5, c = chicago(t);
  while (c.dia.slice(0, 7) === hoy.dia.slice(0, 7)) { if (c.dia !== hoy.dia) out.push(c); t += 864e5; c = chicago(t); }
  return out;
}

/* Corridas de hoy por deporte, a partir de sus nombres. «Pinnacle NHL y NFL [nhl]» → {nhl:1}; sin corchetes = todos. */
function contar(titulos, todos) {
  const n = {}; todos.forEach(d => { n[d] = 0; });
  (titulos || []).forEach(t => { const m = /\[([a-z,]+)\]/.exec(String(t)); (m && m[1] !== 'auto' ? m[1].split(',') : todos).forEach(d => { if (d in n) n[d]++; }); });
  return n;
}

function delDia(items, ahora, filtro) {
  const hoy = chicago(ahora).dia;
  return (items || []).filter(it => it && filtro(it) && isFinite(it.ts) && chicago(it.ts).dia === hoy);
}
function hora1(juegos) {   // 4:30 p. m., o 2 h antes si el primer juego es de tarde
  const primero = Math.min.apply(null, juegos.map(it => chicago(it.ts).min));
  return { primero: primero, objetivo: primero < TARDE ? Math.max(TEMPRANO, primero - MARGEN) : HORA };
}

/* NHL y NFL. hechas = {nhl, nfl} corridas de hoy; uso = llamadas del mes (null si no se sabe). */
function planNhlNfl(items, ahora, hechas, uso) {
  const hoy = chicago(ahora), log = [], solo = [];
  const deps = ['nhl'].concat(diaNfl(hoy) ? ['nfl'] : []);
  deps.forEach(dep => {
    const js = delDia(items, ahora, it => it.dep === dep);
    if (!js.length) { log.push(dep.toUpperCase() + ': hoy no hay juegos'); return; }
    const h = hora1(js), pend = js.filter(it => it.ts > ahora), ya = (hechas && hechas[dep]) || 0;
    const base = dep.toUpperCase() + ': primer juego ' + hh(h.primero) + ', disparo ' + hh(h.objetivo);
    if (ya === 0) {
      if (hoy.min < h.objetivo) log.push(base + ' · todavía no');
      else if (!pend.length) log.push(base + ' · ya empezaron todos');
      else { solo.push(dep); log.push(base + ' · DISPARA'); }
      return;
    }
    if (dep !== 'nhl' || ya !== 1 || h.objetivo >= HORA) { log.push(base + ' · ya corrió hoy'); return; }
    const noche = pend.filter(it => chicago(it.ts).min >= TARDE), b2 = base + ' · 2.ª corrida 4:30 p. m. (' + noche.length + ' juegos de noche pendientes)';
    if (hoy.min < HORA) { log.push(b2 + ' · todavía no'); return; }
    if (!noche.length) { log.push(b2 + ' · no quedan juegos de noche'); return; }
    const reserva = diasRestantes(ahora).reduce((s, c) => s + 1 + (diaNfl(c) ? 1 : 0), 0);
    if (uso == null || uso + 1 + reserva > TOPE.nhlnfl) { log.push(b2 + ' · sin presupuesto (llevo ' + uso + ', aparto ' + reserva + ', tope ' + TOPE.nhlnfl + ')'); return; }
    solo.push(dep); log.push(b2 + ' · DISPARA (llevo ' + uso + ', aparto ' + reserva + ')');
  });
  return { solo: solo, log: log };
}

function planNba(items, ahora, hechas) {
  const js = delDia(items, ahora, it => it.dep === 'nba');
  if (!js.length) return { pendiente: false, dispara: false, log: 'NBA: hoy no hay juegos' };
  const h = hora1(js), base = 'NBA: primer juego ' + hh(h.primero) + ', disparo ' + hh(h.objetivo), hoy = chicago(ahora).min;
  if ((hechas && hechas.nba) || 0) return { pendiente: false, dispara: false, log: base + ' · ya corrió hoy' };
  if (!js.some(it => it.ts > ahora)) return { pendiente: false, dispara: false, log: base + ' · ya empezaron todos' };
  if (hoy < h.objetivo) return { pendiente: true, dispara: false, log: base + ' · todavía no' };
  return { pendiente: true, dispara: true, log: base + ' · DISPARA' };
}

/* Fútbol y NBA. hechas = {futbol, champions, nba}; uso = llamadas del mes (null si no se sabe). */
function planFutNba(items, ahora, hechas, uso) {
  const hoy = chicago(ahora), log = [], solo = [];
  hechas = hechas || {};
  const n = planNba(items, ahora, hechas);
  const fut = delDia(items, ahora, it => it.dep === 'futbol' && (LIGAS5.includes(it.ruta) || it.ruta === CHAMPIONS));
  if (!fut.length) log.push('Fútbol: hoy no juegan las 5 ligas ni la Champions');
  else {
    const primero = Math.min.apply(null, fut.map(it => chicago(it.ts).min)), obj = Math.max(0, primero - MARGEN);
    const cl = fut.some(it => it.ruta === CHAMPIONS), quiere = cl ? ['futbol', 'champions'] : ['futbol'];
    const base = 'Fútbol' + (cl ? ' + Champions' : '') + ': primer partido ' + hh(primero) + ', disparo ' + hh(obj);
    const reserva = diasRestantes(ahora).length + (n.pendiente && !n.dispara ? 1 : 0);   // 1 llamada de NBA por día que falta
    if (hechas.futbol) log.push(base + ' · ya corrió hoy');
    else if (hoy.min < obj) log.push(base + ' · todavía no');
    else if (!fut.some(it => it.ts > ahora)) log.push(base + ' · ya empezaron todos');
    else if (uso != null && uso + quiere.length + (n.dispara ? 1 : 0) + reserva > TOPE.fn) log.push(base + ' · sin presupuesto (llevo ' + uso + ', aparto ' + reserva + ' para la NBA, tope ' + TOPE.fn + ')');
    else { quiere.forEach(d => solo.push(d)); log.push(base + ' · DISPARA'); }
  }
  log.push(n.log); if (n.dispara) solo.push('nba');
  return { solo: solo, log: log };
}

/* Llamadas del mes que dejó el escáner en sus archivos (pinnacle-*.json → uso: {mes, n}). null = no se sabe. */
function usoDe(archivos, ahora) {
  const mes = new Date(ahora).toISOString().slice(0, 7); let n = null;
  archivos.forEach(f => { try { const u = JSON.parse(fs.readFileSync(f, 'utf8')).uso; if (u && isFinite(u.n)) n = Math.max(n || 0, u.mes === mes ? u.n : 0); } catch (e) { } });
  return n;
}

module.exports = { planNhlNfl, planFutNba, contar, chicago, inicioDia, diasRestantes, usoDe, HORA, TARDE, MARGEN, TOPE };

if (require.main === module) {
  const ahora = Date.now();
  if (process.argv[2] === 'desde') { console.log(inicioDia(ahora)); process.exit(0); }
  const leer = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
  const reg = leer(process.argv[2]), items = reg && reg.items ? Object.values(reg.items) : [];
  if (!reg) console.error('Sin registro de la liga');
  const a = planNhlNfl(items, ahora, contar(leer(process.argv[3]) || [], ['nhl', 'nfl']), usoDe(['pinnacle-nhl.json', 'pinnacle-nfl.json'], ahora));
  const b = planFutNba(items, ahora, contar(leer(process.argv[4]) || [], ['futbol', 'champions', 'nba']), usoDe(['pinnacle-futbol.json', 'pinnacle-nba.json'], ahora));
  a.log.concat(b.log).forEach(l => console.error('Pinnacle · ' + l));
  if (a.solo.length) console.log('valor-nhl-nfl.yml ' + a.solo.join(','));
  if (b.solo.length) console.log('valor-futbol-nba.yml ' + b.solo.join(','));
}
