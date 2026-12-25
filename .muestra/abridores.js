'use strict';
/* los abridores de las primeras semanas (del 15-mar al 25-abr) de 2022 a 2026: solo lee la API oficial de MLB */
const fs=require('fs'),API='https://statsapi.mlb.com/api/v1';fs.mkdirSync('salida',{recursive:true});
const ip=s=>{const n=parseFloat(s||0),d=Math.round((n-Math.trunc(n))*10);return Math.trunc(n)+(d===1?1/3:d===2?2/3:0)};
const g=async u=>{for(let i=0;i<4;i++){try{const r=await fetch(u);if(r.ok)return r.json()}catch(e){}await new Promise(r=>setTimeout(r,800*(i+1)))}return null};
const tandas=async(l,n,f)=>{let i=0;await Promise.all(Array.from({length:n},async()=>{while(i<l.length)await f(l[i++])}))};
(async()=>{const out={juegos:[],log:{},anios:{}},P=new Set(),PY=new Set();
for(const y of [2022,2023,2024,2025,2026]){const d=await g(`${API}/schedule?sportId=1&gameType=R&startDate=${y}-03-15&endDate=${y}-04-25&hydrate=probablePitcher,linescore`);let n=0;
 for(const x of (d&&d.dates)||[])for(const q of x.games){const h=q.teams.home,a=q.teams.away;if(q.status.abstractGameState!=='Final'||h.score==null||h.score===a.score||!h.probablePitcher||!a.probablePitcher)continue;
  out.juegos.push([q.officialDate,q.gamePk,h.team.id,a.team.id,h.score,a.score,h.probablePitcher.id,a.probablePitcher.id,Date.parse(q.gameDate)]);n++;for(const z of [h,a]){P.add(z.probablePitcher.id);PY.add(z.probablePitcher.id+'-'+y)}}console.log(y,n)}
await tandas([...P],8,async id=>{const d=await g(`${API}/people/${id}/stats?stats=yearByYear&group=pitching&gameType=R`),o={};for(const s of (d&&d.stats&&d.stats[0]&&d.stats[0].splits)||[]){if(s.sport&&s.sport.id!==1)continue;const t=s.stat,v=o[s.season]||(o[s.season]=[0,0,0,0,0]);v[0]+=ip(t.inningsPitched);v[1]+=t.strikeOuts||0;v[2]+=(t.baseOnBalls||0)+(t.hitByPitch||0);v[3]+=t.battersFaced||0;v[4]+=t.earnedRuns||0}out.anios[id]=o});
await tandas([...PY],8,async k=>{const [id,y]=k.split('-'),d=await g(`${API}/people/${id}/stats?stats=gameLog&group=pitching&season=${y}&gameType=R`);out.log[k]=((d&&d.stats&&d.stats[0]&&d.stats[0].splits)||[]).filter(s=>s.date<`${y}-04-27`).map(s=>{const t=s.stat;return [s.date,ip(t.inningsPitched),t.earnedRuns||0,t.strikeOuts||0,t.baseOnBalls||0,t.hitByPitch||0,t.battersFaced||0,t.homeRuns||0]})});
fs.writeFileSync('salida/abridores.json',JSON.stringify(out));console.log('juegos',out.juegos.length,'lanzadores',P.size,'registros',PY.size)})();
