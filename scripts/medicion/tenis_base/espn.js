const fs=require('fs');const T=require('../../../modelo-tenis.js');
const db=JSON.parse(fs.readFileSync('ova/partidos-tenis.json'));
const out=db.m.map(m=>{const ev=db.ev[m[3]]||{};return [m[0],m[1],m[2],T.superficie(ev.n,m[1]*1000),m[5],m[6],T.normNombre(db.jug[m[5]][0]),T.normNombre(db.jug[m[6]][0]),m[8],m[9],m[10],/qual/i.test(m[4])?1:0,ev.mj?1:0,(ev.n||'').replace(/\t/g,' ')].join('\t')});
fs.writeFileSync('ova/espn.tsv',out.join('\n'));console.log(out.length);
