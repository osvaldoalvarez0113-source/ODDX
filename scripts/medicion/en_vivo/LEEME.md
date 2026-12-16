# Medición en vivo (fútbol)

Cómo repetirla (en esta carpeta): bajar `datos/futbol` de la rama `historial-espn`, `liga-registro.json` de `liga` y `partidos_actual.json` de
`resultados-futbol-actual`; poner sus rutas en `OVA_HIST`, `OVA_REG` y `OVA_ACT`, y correr en orden:
`python3 prep.py` → `node lam.js` → `python3 an.py` (deja p2.json) → `python3 an2.py` → `python3 curva.py` → `node val.js`.
Resultados en `docs/MEDICION-EN-VIVO-2026-12.md`.
