# «Escucharla»: la voz de las lecturas (25-dic-2026)

**Problema:** Osvaldo no oía la lectura. La voz del teléfono (`speechSynthesis`) se calla con el iPhone en modo silencio. Se probó dos veces a arreglarla desde la app (`audioSession = 'playback'`, y además un WAV vacío en cada toque) y en su iPhone 17 Pro Max solo sonaba quitando el silencio. No volver a intentarlo por ahí.

**Solución:** `voz.yml` graba en mp3 lo que escribió el agente 1 (`lecturas.json` → `l`) con Piper, voz es_MX «claude» (Apache 2.0), y lo deja en la rama `voz`: `voz.json` y `<id>-<t>.mp3` (40 kbps, unos 380 KB por lectura, 48 horas, un solo commit). Lo dispara la liga cuando `scripts/voz_toca.js` dice que falta una. No gasta el plan de Claude.

**En la app:** `lector.js` (`grabada`) le pone `mp3` a la lectura solo si es la de ese mismo texto (misma `t`); `partido.js` (`tocar`) la toca, y si no arranca en 9 segundos o no existe sigue la voz del teléfono (`decir`), que avisa que hay que quitar el silencio.

**Límites:** no lee la conclusión (cambia con el precio y sale escrita arriba). Los juegos sin lectura del agente usan la voz del teléfono. Una lectura nueva tarda hasta unos 30 minutos en tener grabación.
