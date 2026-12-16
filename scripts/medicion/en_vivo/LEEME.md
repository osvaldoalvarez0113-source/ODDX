# Medición en vivo (fútbol)

Cómo repetirla (en esta carpeta): bajar `datos/futbol` de la rama `historial-espn`, `liga-registro.json` de `liga` y `partidos_actual.json` de
`resultados-futbol-actual`; poner sus rutas en `OVA_HIST`, `OVA_REG` y `OVA_ACT`, y correr en orden:
`python3 prep.py` → `node lam.js` → `python3 an.py` (deja p2.json) → `python3 an2.py` → `python3 curva.py` → `node val.js`.
Resultados en `docs/MEDICION-EN-VIVO-2026-12.md`.

# Medición en vivo (NBA y MLB)

1. Datos: correr a mano `medir-vivo-us.yml` (usa `bajar_us.js`) y bajar la rama `datos-vivo-us` a `/tmp/us`; líneas de cierre: `filas_nba.json` de `resultados-nba-6t`
   como `/tmp/viv/fnba.json`, y `cierres-nba.json` y `cierres-mlb.json` de `cierres` como `/tmp/viv/cnba.json` y `/tmp/viv/cmlb.json`.
2. NBA: `python3 us_nba.py` (curvas, rachas, triples) y `python3 us_nba2.py` (tabla del reloj y prueba en otra temporada).
3. MLB: `python3 us_mlb_tab.py` (tabla de outs y bases), `node us_mlb.js` y `node us_sen.js` (abridor, entrada anterior, favorito perdiendo).
   Puntos que faltan según la ventaja: `TABLA=tabla.json node us_tot.js /tmp/us /tmp/viv/fnba.json` (la tabla es `QF` en `relojus.js`).
4. Lo que usa la app: `node val_us.js /tmp/us /tmp/viv/fnba.json /tmp/viv/cmlb.json`. Son guiones de medición: las rutas van escritas adentro.
Resultados en `docs/MEDICION-EN-VIVO-US-2026-12.md`.
