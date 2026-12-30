# ¿Pesa más que falte un jugador según su posición? (29-dic-2026)

Pregunta de Osvaldo. Guion: `scripts/medicion/bajas_posicion.py`. En 2026-10 ya se había medido en NBA el talento presente por posición (rama `resultados-jugadores-nba`:
nada encima de la línea); esto lo mira al revés, quién FALTA, y agrega NFL y fútbol.

**Regla fijada antes de correr:** entra a la app solo si |z| ≥ 3 (son muchas pruebas a la vez) y va al mismo lado en la mayoría de temporadas.

## Respuesta corta

- **NBA:** que falte un titular sí pesa (1.4 a 1.8 puntos de margen), pero **casi lo mismo en las tres posiciones**. Lo que cambia es quién es: el de más minutos, 2.9.
  El precio de cierre ya lo trae y el modelo de NBA también (`valores-nba.json`, por producción).
- **NFL:** el mariscal tampoco deja nada encima del precio. **Esquinero, en vigilancia:** el equipo gana unos 5 puntos menos que su precio (z −2.9, 6 de 8 temporadas; margen z −3.0).
  No se aplica: ESPN solo lista al defensivo que tuvo alguna jugada, y el que va perdiendo recibe menos pases, así que parte es de la lista. Contando solo lo que se sabe antes
  (ya faltó el juego anterior) baja a −3.3 con z −1.7.
- **Fútbol:** portero, defensa, medio y ataque, nada encima del precio (|z| ≤ 1.5 en 11,935 partidos). «Falta» = esa línea sale con 30% menos valor de lo normal del equipo.
- **NBA, alero y defensa, en vigilancia:** sin un alero titular el rival anota 0.7 puntos más de lo que da la línea (z 3.7), pero solo pasa de su línea 52.0% de las veces, y se midió
  con quién jugó de verdad, no con la lista de antes. Demasiado poco para cambiar un pick.
- **NHL:** solo el portero (medido el 17-nov-2026, no suma). El archivo no trae a los demás jugadores. **MLB:** el abridor ya va en la fórmula; por posición no se midió.

No cambia ningún % de la app.

## Qué podría estar mal

- Son bajas del boxscore (quién jugó de verdad), no la lista de antes del juego. «Falta» incluye descanso y castigos.
- La línea ofensiva de NFL no sale en ESPN: no se pudo medir.
- ESPN da la posición de hoy del jugador, en NBA casi siempre solo G, F o C.
- En fútbol es el valor de mercado de la línea, no el nombre del que falta.

## Salida

```
NBA 5816 juegos

1) Puntos de margen que pierde el equipo, contra el modelo sin bajas
  falta base/escolta  -1.42 ± 0.39  z -7.2   veces  5472   temporadas negativas 5 de 5
  falta alero         -1.77 ± 0.45  z -7.9   veces  3863   temporadas negativas 5 de 5
  falta pívot         -1.66 ± 0.76  z -4.4   veces  1470   temporadas negativas 5 de 5

2) Lo mismo, encima de la línea de cierre
  falta base/escolta  -0.03 ± 0.38  z -0.1   veces  5472   temporadas negativas 3 de 5
  falta alero         -0.44 ± 0.44  z -2.0   veces  3863   temporadas negativas 4 de 5
  falta pívot         +0.11 ± 0.74  z +0.3   veces  1470   temporadas negativas 2 de 5

3) Veces que gana, encima del precio (en puntos de %)
  falta base/escolta  +0.35 ± 1.26  z +0.6   veces  5472   temporadas negativas 2 de 5
  falta alero         -1.01 ± 1.40  z -1.4   veces  3863   temporadas negativas 3 de 5
  falta pívot         +0.11 ± 2.46  z +0.1   veces  1470   temporadas negativas 2 de 5

1b) El de más minutos, contra el modelo
  falta el de más min  -2.92 ± 0.70  z -8.4   veces  2212   temporadas negativas 5 de 5

2b) Encima de la línea
  falta el de más min  +0.02 ± 0.66  z +0.1   veces  2212   temporadas negativas 2 de 5

4) Puntos que ANOTA el equipo, contra la línea
  falta base/escolta  +0.32 ± 0.31  z +2.0   veces  5472   temporadas negativas 0 de 5
  falta alero         +0.23 ± 0.38  z +1.2   veces  3863   temporadas negativas 2 de 5
  falta pívot         +0.42 ± 0.63  z +1.3   veces  1470   temporadas negativas 0 de 5

5) Puntos que LE ANOTAN, contra la línea
  falta base/escolta  +0.35 ± 0.32  z +2.2   veces  5472   temporadas negativas 2 de 5
  falta alero         +0.67 ± 0.36  z +3.7   veces  3863   temporadas negativas 1 de 5
  falta pívot         +0.30 ± 0.61  z +1.0   veces  1470   temporadas negativas 1 de 5

6) Solo le falta UN titular y al otro ninguno: gana lo que dice el precio?
  base/escolta    844 juegos   precio 43.2%   ganó 42.9%   z -0.2
  alero           605 juegos   precio 43.5%   ganó 43.5%   z -0.0
  pívot           214 juegos   precio 45.0%   ganó 47.7%   z +0.9
  el de más min   308 juegos   precio 38.5%   ganó 40.9%   z +0.9

7) Falta un alero (2+ menos de diferencia no se mira): ¿el rival pasa de los puntos que le daba la línea?
  todas: 3313 veces, pasó 52.0% (z +2.3)
  2021: 662 veces, pasó 53.6% (z +1.9)
  2022: 559 veces, pasó 53.3% (z +1.6)
  2023: 601 veces, pasó 48.8% (z -0.6)
  2024: 752 veces, pasó 52.1% (z +1.2)
  2025: 739 veces, pasó 52.0% (z +1.1)
  sin faltar ninguno: 8319 veces, pasó 49.4%

NFL 1581 juegos

1) Puntos de margen, encima de la línea
  falta mariscal      -0.70 ± 1.31  z -1.1   veces   448   temporadas negativas 5 de 8
  falta corredor      +0.01 ± 1.42  z +0.0   veces   379   temporadas negativas 2 de 8
  falta receptor 1    -0.99 ± 1.46  z -1.4   veces   309   temporadas negativas 6 de 8
  falta ala cerrada   +0.39 ± 1.38  z +0.6   veces   444   temporadas negativas 3 de 8
  falta línea def.    +0.37 ± 0.78  z +1.0   veces  1028   temporadas negativas 3 de 8
  falta apoyador      +0.07 ± 0.88  z +0.2   veces   862   temporadas negativas 4 de 8
  falta esquinero     -1.42 ± 0.93  z -3.0   veces   723   temporadas negativas 7 de 8
  falta safety        -0.12 ± 1.15  z -0.2   veces   510   temporadas negativas 4 de 8

2) Veces que gana, encima del precio (puntos de %)
  falta mariscal      -2.37 ± 4.51  z -1.0   veces   448   temporadas negativas 6 de 8
  falta corredor      -1.06 ± 5.00  z -0.4   veces   379   temporadas negativas 4 de 8
  falta receptor 1    -3.62 ± 5.19  z -1.4   veces   309   temporadas negativas 7 de 8
  falta ala cerrada   +1.71 ± 4.86  z +0.7   veces   444   temporadas negativas 3 de 8
  falta línea def.    +0.49 ± 2.84  z +0.3   veces  1028   temporadas negativas 3 de 8
  falta apoyador      +1.87 ± 3.10  z +1.2   veces   862   temporadas negativas 3 de 8
  falta esquinero     -5.19 ± 3.53  z -2.9   veces   723   temporadas negativas 6 de 8
  falta safety        -1.42 ± 4.09  z -0.7   veces   510   temporadas negativas 6 de 8

FÚTBOL 11935 partidos

1) Veces que gana o empata a medias, encima del precio de cierre (puntos de %)
  falta portero       -0.01 ± 1.54  z -0.0   veces  2920   temporadas negativas 3 de 8
  falta defensa       -0.71 ± 1.58  z -0.9   veces  2764   temporadas negativas 5 de 8
  falta medio         -1.02 ± 1.41  z -1.5   veces  3692   temporadas negativas 5 de 8
  falta ataque        +0.63 ± 1.29  z +1.0   veces  4679   temporadas negativas 2 de 8

2) Veces que GANA, encima del precio (una fila por equipo)
  falta portero       -0.69 ± 1.74  z -0.8   veces  2920   temporadas negativas 6 de 8
  falta defensa       -0.55 ± 1.77  z -0.6   veces  2764   temporadas negativas 5 de 8
  falta medio         -1.19 ± 1.57  z -1.5   veces  3692   temporadas negativas 5 de 8
  falta ataque        +0.48 ± 1.44  z +0.7   veces  4679   temporadas negativas 3 de 8

NFL, esquinero: separar la baja de verdad de «jugó pero no salió en la lista»
  volvió el juego siguiente: 257 veces, gana -6.5 contra el precio (z -2.2), margen -1.57 (z -2.1)
  ya faltó el juego anterior (se sabe antes), juegue o no hoy: 590 veces, gana -3.3 contra el precio (z -1.7), margen -0.58 (z -1.1)
  último juego: 73 veces, gana +4.2 contra el precio (z +0.8), margen -0.21 (z -0.1)
  siguió fuera: 285 veces, gana -6.4 contra el precio (z -2.5), margen -1.20 (z -1.6)
  faltó el anterior y hoy también: 314 veces, gana -5.1 contra el precio (z -2.1), margen -1.64 (z -2.3)
```

## Segunda parte: según la función del que falta (NBA, 5,810 juegos)

Pregunta de Osvaldo: ¿no depende de su función? Sí. Guion: `scripts/medicion/bajas_funcion.py`. Mirado después de la primera parte: explica, no es prueba para cambiar un %.

- Falta el que más **anota**: el equipo anota 2.4 menos y la defensa queda igual.
- Falta el que más **rebotea**: anota igual y le anotan 1.5 más.
- Falta el que más **reparte**: anota 1.0 menos y le anotan 0.8 menos: menos puntos de los dos lados.
- El que entra juega 25 minutos en vez de 19 y produce unos 4 más de lo suyo, pero el que falta producía 24. Los demás titulares suben poco más de medio punto cada uno.
- Encima de la línea casi no queda nada (|z| ≤ 2.4). Con suplente bueno o flojo, la diferencia (0.8) puede ser suerte.
- No se midió por qué lado se ataca ni quién controla la pelota: el archivo no trae zonas ni posesiones por jugador.

**¿Metida en la cuenta acierta más?** (pesos con temporadas anteriores, prueba en la siguiente)

- Quién gana: modelo 66.04% → 66.15%; con el precio, 68.19% → 68.19%. No.
- Puntos de un equipo contra su línea (`scripts/medicion/puntos_bajas.py`): 52.2% con quién jugó de verdad (z 4.1), pero **51.2% (z 2.2) contando solo las bajas que ya venían del juego
  anterior** y 51% en 2026-27, que no se usó para nada (635 filas). Cuando el ajuste es grande (1.5+ puntos) da 56%, 54% y 17 casos en 2026-27: vive en buena parte de bajas de última hora
  que el teléfono no sabría a tiempo. **No se aplica; en vigilancia** (`vigilancia.json`, `alero-nba`): hace falta la lista de bajas guardada antes de cada juego.

```
5810 juegos

CONTRA EL MODELO SIN BAJAS
  falta el que más anota     anota -2.4 (z -7.5)   le anotan +0.1 (z +0.5)   margen -2.5 (z -6.7)   veces 2567
  falta el que más reparte   anota -1.0 (z -3.2)   le anotan -0.8 (z -2.6)   margen -0.2 (z -0.4)   veces 2381
  falta el que más rebotea   anota +0.0 (z +0.1)   le anotan +1.5 (z +5.1)   margen -1.5 (z -4.1)   veces 2318

ENCIMA DE LA LÍNEA
  falta el que más anota     anota -0.4 (z -1.4)   le anotan +0.3 (z +0.9)   margen -0.7 (z -1.9)   veces 2567
  falta el que más reparte   anota +0.1 (z +0.4)   le anotan -0.6 (z -2.1)   margen +0.7 (z +2.0)   veces 2381
  falta el que más rebotea   anota +0.2 (z +0.6)   le anotan +0.7 (z +2.4)   margen -0.5 (z -1.4)   veces 2318

CUANDO FALTA UN SOLO TITULAR, según quién entra (margen contra el modelo)
  suplente bueno: 1462 juegos, contra el modelo -0.2 ± 0.7, contra la línea +0.3 ± 0.7
  suplente flojo: 1462 juegos, contra el modelo -1.0 ± 0.7, contra la línea -0.4 ± 0.7

EL QUE ENTRA (promedio normal → esa noche) 4152 veces
  minutos [19.3 25.1]  puntos [ 7.6 10.2]  producción [11.1 14.9] 
  el que falta: puntos y minutos [17.6 31.4]  producción 24.3 
  cada uno de los otros titulares, puntos [16.7 17.3]

¿SUBE LOS ACIERTOS?  Quién gana
  modelo + cuántos titulares faltan            aciertos 66.04% → 66.15%   pérdida 0.6157 → 0.6104   por temporada [-4, -10, 3, 16]  (4650 juegos)
  modelo + cuántos + función                   aciertos 66.04% → 66.15%   pérdida 0.6157 → 0.6086   por temporada [-3, -4, 7, 5]  (4650 juegos)
  PRECIO + cuántos titulares faltan            aciertos 68.19% → 68.19%   pérdida 0.5913 → 0.5920   por temporada [0, 0, 0, 0]  (4650 juegos)
  PRECIO + cuántos + función                   aciertos 68.19% → 68.19%   pérdida 0.5913 → 0.5921   por temporada [-2, -1, 3, 0]  (4650 juegos)
Puntos de un equipo, más o menos que la línea (sin ajuste es 50%)
  si el ajuste mueve 0+ puntos: 9169 veces, acierta 52.2% (z +4.3)  por temporada [51.6, 50.3, 53.3, 53.8]
  si el ajuste mueve 0.5+ puntos: 4940 veces, acierta 52.0% (z +2.8)  por temporada [51.5, 51.7, 52.0, 53.2]
  si el ajuste mueve 1+ puntos: 1892 veces, acierta 52.8% (z +2.4)  por temporada [51.6, 51.6, 53.6, 54.6]
  si el ajuste mueve 1.5+ puntos: 888 veces, acierta 56.3% (z +3.8)  por temporada [55.9, 51.3, 60.1, 59.2]

==== puntos_bajas.py ====
{2021: 2320, 2022: 2318, 2023: 2326, 2024: 2332, 2025: 2324, 2026: 644} filas (2 por juego)

0) Control: solo «la línea se queda corta», sin mirar bajas
  mueve 0+: 9804 veces, 50.6% (z +1.0) {2022: '51% de 2298', 2023: '50% de 2298', 2024: '51% de 2293', 2025: '51% de 2280', 2026: '49% de 635'}

1) Con quién jugó de verdad
  mueve 0+: 9804 veces, 52.2% (z +4.1) {2022: '52% de 2298', 2023: '50% de 2298', 2024: '53% de 2293', 2025: '54% de 2280', 2026: '51% de 635'}
  mueve 1+: 1962 veces, 52.3% (z +1.9) {2022: '52% de 529', 2023: '52% de 463', 2024: '54% de 455', 2025: '55% de 445', 2026: '39% de 70'}
  mueve 1.5+: 905 veces, 56.0% (z +3.5) {2022: '56% de 270', 2023: '51% de 236', 2024: '60% de 208', 2025: '59% de 174', 2026: '41% de 17'}
  mueve 2+: 417 veces, 54.7% (z +1.8) {2022: '56% de 169', 2023: '54% de 114', 2024: '54% de 81', 2025: '61% de 46', 2026: '14% de 7'}

2) Solo bajas que ya venían del juego anterior (se saben seguro antes)
  mueve 0+: 9804 veces, 51.2% (z +2.2) {2022: '53% de 2298', 2023: '51% de 2298', 2024: '51% de 2293', 2025: '50% de 2280', 2026: '50% de 635'}
  mueve 1+: 1233 veces, 53.5% (z +2.3) {2022: '55% de 327', 2023: '53% de 420', 2024: '50% de 254', 2025: '56% de 200', 2026: '53% de 32'}
  mueve 1.5+: 474 veces, 54.4% (z +1.8) {2022: '54% de 215', 2023: '52% de 161', 2024: '56% de 63', 2025: '63% de 30', 2026: '60% de 5'}
  mueve 2+: 163 veces, 49.1% (z -0.2) {2022: '51% de 78', 2023: '46% de 68', 2024: '50% de 14', 2025: '67% de 3'}

3) Con las del juego anterior, juegue o no hoy (se sabe el día antes)
  mueve 0+: 9804 veces, 50.6% (z +1.0) {2022: '51% de 2298', 2023: '51% de 2298', 2024: '50% de 2293', 2025: '51% de 2280', 2026: '49% de 635'}
  mueve 1+: 1161 veces, 52.5% (z +1.6) {2022: '52% de 326', 2023: '54% de 389', 2024: '49% de 213', 2025: '56% de 200', 2026: '48% de 33'}
  mueve 1.5+: 449 veces, 51.7% (z +0.7) {2022: '51% de 206', 2023: '51% de 166', 2024: '58% de 48', 2025: '55% de 20', 2026: '44% de 9'}
  mueve 2+: 92 veces, 51.1% (z +0.2) {2022: '57% de 46', 2023: '53% de 38', 2024: '17% de 6', 2026: '0% de 2'}

pesos (todas): {'fijo': np.float64(-0.42), 'suyo anota': np.float64(-0.62), 'suyo reparte': np.float64(-0.02), 'suyo rebotea': np.float64(0.02), 'suyos cuántos': np.float64(0.45), 'rival anota': np.float64(0.04), 'rival reparte': np.float64(-0.83), 'rival rebotea': np.float64(0.39), 'rival cuántos': np.float64(0.51)}
```
