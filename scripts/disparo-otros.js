/* Disparos de lesionados y del resumen de la mañana desde la liga (liga.yml corre cada 30 min por cron-job.org).
   Auditoría del 18-dic-2026: GitHub corría «Lesionados» 6-7 veces al día en vez de cada 20 min (huecos de 4 h en horas de juego)
   y el «Resumen de la mañana» salía a la 1 p. m. o a las 4 p. m. en vez de las 8:41 a. m. La liga sí corre a su hora, así que ella los dispara.
   Todo en hora de Chicago.
   - lesiones.yml: de 11 a. m. a 10:59 p. m., si la última corrida empezó hace 25 min o más (con la liga cada 30 min = cada media hora).
     De noche siguen sus horarios propios de cada 3 h.
   - resumen.yml: una vez al día, desde las 8:30 a. m. y hasta el mediodía, si hoy todavía no corrió. resumen.yml ya no tiene horario
     propio (salía tarde y repetido).
   - kalshi.yml: a toda hora, si la última corrida empezó hace 25 min o más.
   Uso en liga.yml:
     node scripts/disparo-otros.js desde                          → medianoche de hoy en Chicago (ISO UTC)
     node scripts/disparo-otros.js <lesiones.json> <resumen.json> <kalshi.json> → una línea por workflow a disparar
       (cada json = lista de fechas created_at de sus corridas de hoy, de la más nueva a la más vieja). */
const fs = require('fs');
const TZ = 'America/Chicago', M = 60e3;
function chicago(ts) {
  const p = {}; new Intl.DateTimeFormat('en-US', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date(ts)).forEach(x => { p[x.type] = x.value; });
  return { dia: p.year + '-' + p.month + '-' + p.day, min: (+p.hour) * 60 + (+p.minute) };
}
function inicioDia(ahora) { const c = chicago(ahora), d = new Date(ahora); return new Date(ahora - c.min * M - d.getUTCSeconds() * 1000 - d.getUTCMilliseconds()).toISOString().slice(0, 19) + 'Z'; }
/* ahora (ms), les = fechas de las corridas de lesionados de hoy, res = fechas de las del resumen de hoy → ['lesiones.yml', 'resumen.yml'] */
function decidir(ahora, les, res, kal) {
  const c = chicago(ahora), o = [], ult = (les || []).map(Date.parse).filter(x => x > 0).sort((a, b) => b - a)[0];
  if (c.min >= 11 * 60 && c.min < 23 * 60 && (!ult || ahora - ult >= 25 * M)) o.push('lesiones.yml');
  const hoy = (res || []).map(Date.parse).some(x => x > 0 && chicago(x).dia === c.dia);
  if (c.min >= 8 * 60 + 30 && c.min < 12 * 60 && !hoy) o.push('resumen.yml');
  /* precios de Kalshi (31-dic-2026): GitHub atrasaba su horario de cada 30 min y tenis enseñaba precios de hace 2 horas y media */
  const uk = Array.isArray(kal) ? kal.map(Date.parse).filter(x => x > 0).sort((a, b) => b - a)[0] : ahora;
  if (!uk || ahora - uk >= 25 * M) o.push('kalshi.yml');
  return o;
}
module.exports = { chicago, inicioDia, decidir };
if (require.main === module) {
  const a = process.argv.slice(2), lee = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return []; } };
  if (a[0] === 'desde') console.log(inicioDia(Date.now()));
  else console.log(decidir(Date.now(), lee(a[0]), lee(a[1]), a[2] ? lee(a[2]) : null).join('\n'));
}
