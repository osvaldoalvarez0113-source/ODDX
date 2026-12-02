# TIGRE (movimiento de líneas): balance final y cierre — 1 dic 2026

TIGRE era un sistema aparte (repo `osvaldoalvarez0113-source/TIGRE`) que cada 10 minutos fotografiaba las cuotas de DraftKings (vía ESPN) y Kalshi,
daba señales por movimiento de línea (⚡ rápido 2 h, 📈 desde la apertura, 🔀 Kalshi contra la casa), una «ficha de fuerza» y picks anticipados.
Corrió del 22 nov al 1 dic 2026. Osvaldo decidió eliminarlo con este balance.

**Regla de comparación:** aciertos contra el % que ya daba la cuota sin comisión («promete»), y contra coger siempre al favorito en los mismos juegos.
Una señal por juego/mercado/lado (la primera), para no contar el mismo juego muchas veces.

| Qué | n | Acierta | La cuota prometía |
|---|---|---|---|
| Todas las señales (1 por juego/lado) | 2,429 | 52.1% | 51.7% |
| Ganador | 851 | 59.6% | 58.1% |
| Hándicap | 826 | 50.0% | 48.8% |
| Total | 518 | 47.7% | 49.0% |
| Props (1 por jugada) | 4,103 | 45.3% | 46.5% |
| Señal de ganador hacia el no favorito | 326 | 33.1% | 36.1% |
| Avisos al teléfono (desde 23 nov) | 915 | 52.0% | 50.7% |
| Anticipado ganador «lado con más fuerza» | 1,025 | 55.4% | 57.0% |
| …siempre el favorito en esos mismos juegos | 1,025 | **69.8%** | 69.3% |
| Anticipado hándicap / total | 659 / 663 | 46.6% / 47.1% | 49.7% / 49.9% |
| Fuerza +2/+3 en ganador | 103 | ~66% | ~61% (muestra chica, no significativo) |

**Conclusión:** el movimiento de la línea ya queda dentro de la cuota: las señales aciertan lo mismo que su precio. Para aciertos, TIGRE baja:
cuando el dinero va al no favorito te manda ahí. Lo de «ficha 💪 +1 gana ~4 pts más que su cuota» (que citaba el resumen de la mañana) era
el sesgo general de los favoritos, no TIGRE: el favorito de los mismos juegos sin ficha daba lo mismo.

**Qué se cambió:** robot de TIGRE apagado; `scripts/resumen.js` ya no lee TIGRE (✅ coinciden = favorito 55%+ del mercado + Modelo OVA, sin bajas;
se quitó «👎 Evita»). La liga de ODDX no dependía de TIGRE. No repetir «movimiento de línea como señal» sin datos nuevos (ver también
`MEDICION-SORPRESAS-2026-11.md`).
