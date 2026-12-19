# Quinta auditoría (18-dic-2026): OVA y el modelo ODDX

Pedida por Osvaldo: «audítame la app OVA y el modelo, mira qué sobra, qué mejorar, qué arreglar, qué añadir; las pestañas; acomódamela».
OVA Uno no se tocó. Tres pasadas: código y robots, pantallas con datos reales (Chrome en GitHub Actions, rama temporal `aud-pantallas`,
capturas en `aud-pantallas-salida`) y el modelo (liga de modelos).

## Lo que se arregló

| Qué | Por qué | Dónde |
|---|---|---|
| **Lesionados** cada media hora de 11 a. m. a 11 p. m. | GitHub lo corría 6-7 veces al día en vez de cada 20 min (huecos de 4 h en horas de juego) | `scripts/disparo-otros.js`, paso nuevo en `liga.yml` |
| **Resumen de la mañana** a las 8:30 a. m. | GitHub lo mandaba a la 1 p. m. o a las 4 p. m. | lo mismo; `resumen.yml` sin horario propio |
| **Fútbol sin worldfootball** desde el teléfono | Fallaba siempre (sin CORS) y bajaba páginas enteras para nada; salía «worldfootball no respondió» | `futbol.html` (`WF_ACTIVO = false`), `diseno.js` |
| **ESPN rechaza los rangos de fechas** (400 en NBA, NHL y fútbol; probado con curl) | «Lo mejor de hoy» perdía todo el fútbol de ESPN | `top5.js` pide un día por pedido. Las apps y los robots ya tenían respaldo día por día |
| **Veredicto más corto** | Medía ~4 pantallas (NHL 4,086 px → 2,664 px); la forma salía 3 veces | `veredicto4.js`: «Contexto · no mueve el %» plegado, recuerda si lo abriste |
| **Kalshi en el paso 1** solo con precio y justo | «Entra a N¢» era ganancia contra la casa y a veces le ponía tope al no favorito mientras la jugada decía el favorito | `prediccion.js` |
| **Nota del % de DraftKings** | Salía también en «Todavía no hay cuotas» | `lajugada.js` |
| **Al gane** | «Sin precio del mercado» salía en cada fila (12 veces en NBA); «una derrota borra N victorias» | `ganadores.js`: una vez por día, centavos primero |
| **% en la lista de Juegos** (nuevo) | Había que abrir cada juego para saber quién es favorito | `ganadores.js` (`deLaLista`, `arrancarPct`): «65% NJ» en cada fila |

## Pestañas

Barra de abajo en las 6: Juegos, Al gane, Mis picks, Ajustes. Están bien (4, claras). Dentro de cada juego: Veredicto, Paso a paso,
Números, Forma, Jugadores, En vivo (fútbol sin Números, tenis con Sets y games). Forma repetía lo del Veredicto: ahora en el Veredicto
va plegado y la pestaña Forma queda como el lugar completo. No se quitó ninguna pestaña.

## El modelo (liga, 18-dic-2026, mismos juegos)

| Deporte | Titular | Lo que se ve |
|---|---|---|
| NBA | OVA | Todos entre 57 y 61% en 163 juegos; nadie se separa. «Modelo OVA + viajes y altura» va 57.1% (el peor) |
| NHL | OVA | Mercado y Polymarket 63.2%, OVA 62.7%, Modelo OVA 60.2%. La «Mezcla que aprende» va 50% en 50 |
| NFL | OVA | 58 juegos: todos 62-67%, muy pocos para separar |
| Fútbol | Mercado | 130 juegos iguales: ClubElo 47.7%, Mezcla 46.2%, Mercado 45.4%, Modelo OVA 43.8% |
| Tenis | Modelo | **En vigilancia:** Tennis Abstract 62.7% contra 56.9% del titular en los mismos 102; en duelos 13-7, z 1.34 (la regla pide 2.5) |

Conclusión honesta: el Modelo OVA acierta casi lo mismo que el mercado; lo que de verdad le suma ya está medido y adentro (bajas de NBA,
base larga de tenis, tiros a puerta en el hándicap de NHL). Nada de la liga pide un cambio hoy: no hay ascenso que pase la regla.

## Ideas que quedan propuestas (no se hicieron)

- En fútbol, «¿Lo juegas?» guarda siempre al favorito aunque la jugada de arriba diga otra («Brentford o empate»). Unir los dos.
- Retirar de la liga «Modelo OVA + viajes y altura» (NBA) y la «Mezcla que aprende» si en enero siguen abajo.
- NBA en un teléfono nuevo: la primera carga baja día por día (unos 600 pedidos) porque los rangos fallan; se podría servir la temporada
  desde la rama `cierres` como ya hace selecciones.
