"""LA VOZ DE LAS LECTURAS (25-dic-2026): graba en mp3 lo que escribió el agente 1 (rama lecturas, lecturas.json → l) para que la app lo toque como un audio normal.
Por qué: la voz del iPhone (speechSynthesis) se calla con el teléfono en silencio y no se pudo cambiar desde la app; un mp3 sí suena.
Uso: python3 scripts/voz.py lecturas.json carpeta modelo.onnx
La carpeta trae lo de antes (rama voz: voz.json y <id>-<t>.mp3) y queda lista para subir. Solo se graba lo nuevo o lo que cambió (otra t) y se borra lo de más de 2 días.
La voz es de Piper (es_MX «claude», Apache 2.0): corre en el robot de GitHub, no gasta el plan de Claude ni cuesta. No lee la conclusión, porque esa cambia con el precio y sale escrita arriba."""
import json, os, re, subprocess, sys, tempfile, time, wave
DIAS2 = 48 * 36e5

def limpio(t):
    t = re.sub(r'[«»"“”]', '', t)
    t = re.sub(r'(\d)\s*[-–]\s*(\d)', r'\1 a \2', t)
    t = re.sub(r'(\d)\.5\b', r'\1 y medio', t)
    t = t.replace('¢', ' centavos')
    t = re.sub(r'\b([A-Z])\.(?=\s?[A-Z])', r'\1 ', t)          # A.J. Dillon: el punto cortaba la frase
    t = re.sub(r'\b([A-Z]) ([A-Z])\.\s', r'\1 \2 ', t)
    return re.sub(r'\s+', ' ', t).strip()

def faltan(lec, hay, ahora):
    """los que toca grabar: [(id, partido)], el más nuevo primero"""
    o = [(k, v) for k, v in lec.get('partidos', {}).items() if re.fullmatch(r'\d+', k) and v.get('t') and ahora - v['t'] < DIAS2 and v.get('l') and hay.get(k, {}).get('t') != v['t']]
    return sorted(o, key=lambda x: -x[1]['t'])

def main(f, car, modelo):
    ahora = time.time() * 1000; lec = json.load(open(f, encoding='utf8')); idx = os.path.join(car, 'voz.json')
    try: hay = json.load(open(idx, encoding='utf8'))['partidos']
    except Exception: hay = {}
    hay = {k: v for k, v in hay.items() if ahora - v['t'] < DIAS2 and os.path.exists(os.path.join(car, f"{k}-{v['t']}.mp3"))}
    toca = faltan(lec, hay, ahora)
    if toca:
        from piper_tts import PiperVoice
        voz = PiperVoice.load(modelo)
        for k, v in toca:
            with tempfile.TemporaryDirectory() as d:
                w, sal = os.path.join(d, 'a.wav'), os.path.join(car, f"{k}-{v['t']}.mp3")
                with wave.open(w, 'wb') as a: voz.synthesize_wav('\n'.join(limpio(x) for x in v['l']), a)
                with wave.open(w) as a: seg = round(a.getnframes() / a.getframerate())
                if seg < 5: print('muy corta, no se guarda', k); continue
                subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-ac', '1', '-b:a', '40k', sal], check=True)
            hay[k] = {'t': v['t'], 's': seg}; print('grabada', k, seg, 's')
    bien = {f"{k}-{v['t']}.mp3" for k, v in hay.items()}
    for n in os.listdir(car):
        if n.endswith('.mp3') and n not in bien: os.remove(os.path.join(car, n))
    json.dump({'hecho': int(ahora), 'partidos': hay}, open(idx, 'w', encoding='utf8'), separators=(',', ':'))
    print(len(toca), 'nuevas,', len(hay), 'en total')

if __name__ == '__main__': main(*sys.argv[1:4])
