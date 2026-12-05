# Fútbol: No favorito + Empate cuando el favorito está bajo 50% (dic-2026)

Pregunta de Osvaldo (Chelsea 28.3% · Empate 24.5% · Liverpool 47.1%): si el favorito no llega a 50%,
¿cuántas veces pega la suma «no favorito + empate» (doble oportunidad), cuánto gana el favorito,
cuánto empata y cuánto gana el no favorito?

Datos: precio de cierre Pinnacle sin margen + marcador final, 14,737 partidos de Premier, LaLiga,
Serie A, Bundesliga y Ligue 1 (2018-19 a 2026-27; ramas `resultados-futbol-6t` y
`resultados-futbol-actual`). Script: `scripts/medicion/empate_nofav.py`.

## Resultado (real · lo que decía el mercado)

| Grupo | Partidos | Fav gana | Empate | No fav gana | No fav + empate |
|---|---|---|---|---|---|
| Favorito bajo 50% | 7,233 | 42.7 · 42.1 | 29.9 · 28.8 | 27.5 · 29.1 | **57.3 · 57.9** |
| Fav 30-40% | 2,613 | 37.4 · 37.5 | 32.0 · 29.9 | 30.6 · 32.6 | 62.6 · 62.5 |
| Fav 40-45% | 2,514 | 44.2 · 42.4 | 27.8 · 28.7 | 28.1 · 28.9 | 55.8 · 57.6 |
| Fav 45-50% | 2,106 | 47.4 · 47.4 | 29.8 · 27.6 | 22.8 · 25.0 | 52.6 · 52.6 |
| Visita fav 45-50% (como Liverpool) | 744 | 50.8 · 47.3 | 27.6 · 27.2 | 21.6 · 25.5 | 49.2 · 52.7 |
| Parecidos al Chelsea-Liv (visita fav 44-50%, empate ≤26%) | 226 | 46.9 · 47.6 | 28.8 · 25.0 | 24.3 · 27.4 | 53.1 · 52.4 |

## Lectura

- La suma pega lo que dice el mercado (57.3 contra 57.9). No hay ventaja en la doble oportunidad.
- Dentro de la suma sí se mueve el reparto: el empate sale ~1 punto más y el no favorito ~1.6 menos
  (el no favorito se queda corto en 7 de 9 temporadas). Es el sesgo favorito-longshot de siempre.
- Visita favorita 45-50%: el favorito gana 3.5 pts más (7 de 9 temporadas, z 1.9), pero es uno de
  ~25 cortes probados; con Holm no pasa. **En vigilancia**, no entra.
- No se cambia nada en la app.
