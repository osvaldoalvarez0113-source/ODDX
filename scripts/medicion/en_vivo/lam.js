const J=require('../../jugadas.js'),fs=require('fs');const P=JSON.parse(fs.readFileSync('p.json'));
P.forEach(o=>{if(o.mk){const a=J.ajustarGoles([o.mk[0],o.mk[2],o.mk[1]],2.5,o.ou||0.55,-0.06);if(a)o.l=[a.lamL,a.lamV]}});fs.writeFileSync('p.json',JSON.stringify(P));console.log(P.filter(o=>o.l).length)
