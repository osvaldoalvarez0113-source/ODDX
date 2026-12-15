/* Disparo diario de Pinnacle NHL/NFL (valor-nhl-nfl.yml) desde la liga (liga.yml, cada 30 min por cron-job.org).
   GitHub atrasaba los horarios de valor-nhl-nfl.yml hasta 18 h; la liga sí corre a su hora, así que ella decide cuándo.
   Reglas (hora de Chicago):
   - Una sola corrida al día (el workflow revisa si valor-nhl-nfl ya corrió hoy antes de disparar).
   - NHL todos los días que haya juego; NFL solo jueves, domingo y lunes, si hay juego ese día.
   - Hora: 4:30 p. m. (los juegos de noche empiezan desde las 6 p. m.); si el primer juego del día es de tarde (antes de las 6 p. m.:
     domingos de NFL, tardes de NHL), se adelanta a 2 h antes de ese juego (nunca antes de las 8 a. m.) para que el precio salga antes.
   - Si ya empezaron todos los juegos del día, no gasta la llamada.
   Uso: node scripts/disparo-pinnacle.js <liga-registro.json>  → escribe disparar=si|no y solo=nhl,nfl en $GITHUB_OUTPUT. */
const fs = require('fs');

const TZ = 'America/Chicago', H = 3600e3, M = 60e3;
const HORA = 16 * 60 + 30, TARDE = 18 * 60, MARGEN = 120, TEMPRANO = 8 * 60;   // minutos desde la medianoche de Chicago
const NFL_DIAS = ['Thu', 'Sun', 'Mon'];

function chicago(ts) {   // { dia: '2026-12-15', sem: 'Tue', min: minutos desde la medianoche }
  const p = {}; new Intl.DateTimeFormat('en-US', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date(ts)).forEach(x => { p[x.type] = x.value; });
  return { dia: p.year + '-' + p.month + '-' + p.day, sem: p.weekday, min: (+p.hour) * 60 + (+p.minute) };
}

function decidir(items, ahora) {
  const hoy = chicago(ahora);
  const deps = ['nhl'].concat(NFL_DIAS.includes(hoy.sem) ? ['nfl'] : []);
  const juegos = (items || []).filter(it => it && deps.includes(it.dep) && isFinite(it.ts) && chicago(it.ts).dia === hoy.dia);
  const solo = deps.filter(d => juegos.some(it => it.dep === d));
  if (!solo.length) return { disparar: false, solo: '', motivo: 'hoy no hay juegos de ' + deps.join(' ni ').toUpperCase() };
  const primero = Math.min.apply(null, juegos.map(it => chicago(it.ts).min));
  const objetivo = primero < TARDE ? Math.max(TEMPRANO, primero - MARGEN) : HORA;   // juego de tarde: 2 h antes
  const hh = m => Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0');
  const base = solo.join(',') + ' · primer juego ' + hh(primero) + ' · hora del disparo ' + hh(objetivo) + ' (Chicago)';
  if (hoy.min < objetivo) return { disparar: false, solo: solo.join(','), objetivo: objetivo, motivo: 'todavía no: ' + base };
  if (!juegos.some(it => it.ts > ahora)) return { disparar: false, solo: solo.join(','), objetivo: objetivo, motivo: 'ya empezaron todos los juegos: ' + base };
  return { disparar: true, solo: solo.join(','), objetivo: objetivo, motivo: 'disparo: ' + base };
}

/* Medianoche de hoy en Chicago, en ISO UTC (para preguntarle a GitHub si ya corrió hoy). */
function inicioDia(ahora) {
  const c = chicago(ahora); return new Date(ahora - c.min * M - (new Date(ahora).getUTCSeconds() * 1000 + new Date(ahora).getUTCMilliseconds())).toISOString().slice(0, 19) + 'Z';
}

module.exports = { decidir, chicago, inicioDia, HORA, TARDE, MARGEN };

if (require.main === module) {
  let items = [];
  try { items = Object.values(JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).items || {}); } catch (e) { console.log('Sin registro de la liga: ' + e.message); }
  const ahora = Date.now(), d = decidir(items, ahora);
  console.log('Pinnacle NHL/NFL → ' + d.motivo);
  const out = process.env.GITHUB_OUTPUT;
  if (out) fs.appendFileSync(out, 'disparar=' + (d.disparar ? 'si' : 'no') + '\nsolo=' + d.solo + '\ndesde=' + inicioDia(ahora) + '\n');
}
