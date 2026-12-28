"""Convierte los originales CC0 a Opus y genera src/catalogo.js y recursos/SONIDOS.md.
Uso: python3 preparar_sonidos.py CARPETA_CC0 CARPETA_SFXKIT   (solo hace falta al cambiar la selección)"""
import sys, subprocess, json, pathlib, numpy as np, concurrent.futures as cf
R = pathlib.Path(__file__).parent.parent; CC0, KIT = map(pathlib.Path, sys.argv[1:3])
AUT = {'bb': 'Ben Burnes', 'ke': 'Kenney', 'wy': 'Wyzowl'}
L4, L4A = 'BB_2HTC Samples Vol 4/Loops/', 'BB_2HTC Samples Vol 4 Addendum/Loops/'
D, V, E, P = 'documental', 'videoblog', 'exposicion', 'videopoema'
# id, nombre, descripción, categoría, formatos, archivos (se unen en orden), palabras para buscar
MUS = [
 ('brisa', 'Brisa de luna', 'Relajada, nocturna', 'tranquila', [P, D], [L4A+'2023-09-06 Moonlit Chill Breeze - Chillout.wav'], 'noche calma suave'),
 ('rio', 'Río sinuoso', 'Teclado sereno', 'tranquila', [D, E], [L4+'* Geomorphology - Winding River.wav', L4+'* Geomorphology - Chill Rhodes.wav'], 'naturaleza calma piano electrico'),
 ('jazz', 'Jazz suave', 'Bajo y teclado', 'tranquila', [E, V], [L4A+'* At the Threshold - Smooth Jazz Loop.wav'], 'cafe elegante'),
 ('cafenoche', 'Café nocturno', 'Para conversar sin prisa', 'tranquila', [E, V, D], ["*Night Cafe Vibes.wav"], 'jazz entrevista'),
 ('nieve', 'Día de nieve', 'Pausada, con ritmo', 'tranquila', [P, D], ['*Snow Day - Vibes.wav'], 'invierno frio'),
 ('superchill', 'Sin apuro', 'Muy relajada', 'tranquila', [E, V], ['*Slowly Being Erased - Super Chill.wav'], 'lofi estudiar'),
 ('girasol', 'Girasol', 'Un amanecer que se abre', 'emotiva', [P, D], ['*Sunflower - Sunrise.wav'], 'esperanza manana sol'),
 ('deseos', 'Fuente de deseos', 'Arpa y piano', 'emotiva', [P], ['*Penny Wishes - Fairy Fountain.wav', '*Penny Wishes - Piano.wav'], 'magia cuento infancia'),
 ('infancia', 'Piano de infancia', 'Recuerdo lejano', 'emotiva', [P, D], ['*Child of the Past - Distant Loop.wav', '*Child of the Past - Chill Piano.wav'], 'nostalgia memoria'),
 ('perdidas', 'Llamadas perdidas', 'Triste', 'emotiva', [P, D], ['*Missed Calls - Sad Boi Loop.wav'], 'pena melancolia soledad'),
 ('pianocalma', 'Piano en calma', 'Íntima', 'emotiva', [P, D, E], ['*Disconnect and Reset - Piano Vibes.wav'], 'reflexion'),
 ('vacaciones', 'Vacaciones', 'Con onda, veraniega', 'alegre', [V], ['*A Vacation From My Vacation - Vibes.wav', '*A Vacation From My Vacation - Sunglasses Emoji.wav'], 'verano viaje playa'),
 ('atardecer', 'Café al atardecer', 'Ligera', 'alegre', [V, E], ['*Cafe Sunset - Bloop Loop.wav'], 'simpatica'),
 ('aprendiendo', 'Aprendiendo', 'Optimista, para explicar', 'alegre', [E, V], ['*Learning As I Go - Getting It Together.wav'], 'tutorial clase'),
 ('motivacion', 'Motivación', 'Para avanzar', 'alegre', [V, E], ['*Getting Over It - Motivated.wav'], 'deporte logro'),
 ('playa', 'Caminata en la playa', 'Con ritmo', 'alegre', [V], ['*Beachwalker - Shoreline Walk.wav', '*Beachwalker - Groovin.wav'], 'verano mar baile'),
 ('gatos', 'Gatos con manos', 'Curiosa y juguetona', 'alegre', [V, E], ['*What if Cats Had Hands - Chillout Loop.wav'], 'divertida humor'),
 ('lluvianoir', 'Lluvia negra', 'Cine policial', 'misterio', [D, P], ['*Midnight Murmurs - Rainy Noir.wav'], 'detective noche crimen investigacion'),
 ('sombras', 'Sombras', 'Inquietante', 'misterio', [D, P], ['*Chasing Crop Circles - Spooky.wav'], 'terror miedo'),
 ('enigma', 'Enigma', 'Abre una pregunta', 'misterio', [D, E], ['*Trapistry - Intro Mystery.wav'], 'intriga investigacion'),
 ('desolacion', 'Desolación', 'Paisaje vacío', 'misterio', [D, P], ['*Desolation.wav'], 'abandono triste oscuro'),
 ('deuda', 'Deuda', 'Tensión contenida', 'misterio', [D], ['*Life Debt - Mortgage.wav', '*Life Debt - Debt Forever.wav'], 'suspenso denuncia'),
 ('luminoso', 'Sueño luminoso', 'Sintetizadores que elevan', 'epica', [E, V, D], ['*Dream Sequence - Uplifting Synths.wav'], 'inspiradora'),
 ('aventura', 'Rumbo a la aventura', 'Energía que crece', 'epica', [D, V], ['*Bismuth - Going On An Adventure.wav', '*Bismuth - Love This Rhythm.wav'], 'viaje accion'),
 ('ascenso', 'El ascenso', 'Impulso constante', 'epica', [D, V], ['*The Ascent - Driving.wav', '*The Ascent - Lots Going On.wav'], 'accion deporte'),
 ('contrarreloj', 'Contrarreloj', 'Urgente', 'epica', [D, V], ['*Propagation - Pluck Intro.wav', '*Propagation - Stress.wav'], 'tension carrera noticia'),
 ('pasofirme', 'Paso firme', 'Bajo marcado', 'ritmo', [V], ['*Triple-C THICCC - Actual Thiccc.wav'], 'urbano hip hop trap'),
 ('electro', 'Electrónica suave', 'Para mostrar un proceso', 'ritmo', [V, E], ['*Emulsified - Chill EDM.wav'], 'baile tecnologia'),
 ('camara', 'Cámara oscura', 'Batería veloz', 'ritmo', [V, D], ['*Camera Obscura - Drum and Bass But Not the Genre.wav'], 'drum and bass rapida'),
 ('nivel1', 'Nivel 1', 'Videojuego antiguo', 'ritmo', [V], ['*Dusty Cartridges - Level 1-1.wav'], 'retro 8 bits juego'),
]
T = [D, V, E, P]; w = 'wy:'; k = 'ke:'
FX = [
 ('soplido', 'Soplido', 'Corte rápido', 'transicion', [V, E], w+'whoosh-fast-medium', 'whoosh paso'), ('soplidolento', 'Soplido lento', 'Cambio de escena', 'transicion', T, w+'whoosh-slow-medium', 'whoosh paso'),
 ('desliz', 'Desliz', 'Texto que entra', 'transicion', [V, E], w+'swipe-medium-soft', 'swipe'), ('cierrezas', 'Zas', 'Movimiento veloz', 'transicion', [V], w+'zip-out-medium', 'zip rapido'),
 ('aspirar', 'Aspirar', 'Lleva al corte', 'transicion', [V, D], w+'reverse-whoosh-long-strong', 'inverso'), ('subida2', 'Tensión en aumento', '4 segundos', 'transicion', [D, V], w+'riser-4s-strong', 'suspenso subida'),
 ('caida', 'Caída', 'Baja la energía', 'transicion', [D, V], w+'faller-2s-strong', 'bajada'), ('giro', 'Giro', 'Da vueltas', 'transicion', [V], w+'move-spin', ''), ('girocable', 'Remolino', 'Grabado, natural', 'transicion', [P, D], 'bb:Micro Pack - Organic Wooshes/Twirl 1.wav', 'viento whoosh'),
 ('tambor', 'Tambor épico', 'Abre un documental', 'golpe', [D], w+'cinematic-drum-massive', 'cine impacto'), ('metal', 'Golpe metálico', 'Título impactante', 'golpe', [D, V], w+'cinematic-metal-big', 'cine impacto'), ('truenocine', 'Trueno', 'Golpe con eco', 'golpe', [D, P], w+'cinematic-thunder-massive', 'tormenta cine'),
 ('808', 'Bajo profundo', 'Remate grave', 'golpe', [V], w+'bass-808-medium', 'urbano'), ('temblor', 'Temblor', 'Algo se acerca', 'golpe', [D], w+'bass-rumble-long', 'terremoto grave'), ('pesado', 'Objeto pesado', 'Cae y se detiene', 'golpe', [V, D], w+'impact-deep-hard', 'caida golpe'), ('punetazo', 'Puñetazo', 'Pelea', 'golpe', [V], k+'kenney_impactsounds/Audio/impactPunch_heavy_000.ogg', 'pelea'),
 ('vidrio', 'Vidrio', 'Se quiebra', 'golpe', [D, V], k+'kenney_impactsounds/Audio/impactGlass_heavy_000.ogg', 'romper cristal'), ('campanazo', 'Campanazo', 'Golpe de campana', 'golpe', [D, P], k+'kenney_impactsounds/Audio/impactBell_heavy_000.ogg', 'iglesia'),
 ('burbuja', 'Burbuja', 'Aparece un dato', 'aviso', [V, E], w+'pop-large-bubble', 'pop texto'), ('correcto', 'Correcto', 'Ding ding', 'aviso', [E, V], w+'notification-success-ding-ding', 'acierto bien respuesta'), ('incorrecto', 'Incorrecto', 'Respuesta errada', 'aviso', [E, V], w+'notification-error-clear', 'mal error'), ('logro', 'Logro', 'Pequeña fanfarria', 'aviso', [E, V], w+'notification-success-fanfare', 'premio'),
 ('brillo', 'Brillo', 'Revelación', 'aviso', T, w+'shimmer-long-sparkle', 'magia estrella'), ('mensaje', 'Mensaje recibido', 'Notificación', 'aviso', [V], w+'notification-message-in-clear', 'telefono chat'), ('enviado', 'Mensaje enviado', 'Notificación', 'aviso', [V], w+'notification-message-out-clear', 'telefono chat'), ('grafico', 'Gráfico', 'Aparece un gráfico', 'aviso', [E, D], w+'data-chart-reveal', 'datos barras'), ('contador', 'Contador', 'Números que suben', 'aviso', [E, D], w+'data-countup-long', 'datos cifras'),
 ('resorte', 'Resorte', 'Boing', 'humor', [V], 'bb:BB_Retail Therapy Sample Pack/Boyioioing 1.wav', 'boing rebote gracioso'), ('silbatosube', 'Silbato que sube', 'Dibujos animados', 'humor', [V], 'bb:bb - Slide Whistle (Aug 2021)/Quick Rise.wav', 'gracioso'), ('silbatocae', 'Silbato que cae', 'Tropiezo', 'humor', [V], 'bb:bb - Slide Whistle (Aug 2021)/Fast Drop.wav', 'gracioso caida'), ('silbatoebrio', 'Silbato mareado', 'Desorientación', 'humor', [V], 'bb:bb - Slide Whistle (Aug 2021)/Wobble Fall.wav', 'gracioso'),
 ('rebote', 'Pelota', 'Rebota', 'humor', [V], 'bb:BB_Retail Therapy Sample Pack/Bouncy Ball 1.wav', 'juego'), ('derrota', 'Derrota', 'Se desinfla', 'humor', [V, E], w+'notification-failure-fall', 'perder fracaso'), ('ovacion', 'Aplausos grandes', 'Público', 'humor', [V, E, D], w+'celebration-applause-big', 'celebracion aplauso'), ('confeti', 'Confeti', 'Celebración', 'humor', [V, E], w+'celebration-confetti', 'fiesta cumpleanos'), ('fuegos', 'Fuegos artificiales', 'Celebración', 'humor', [V, D], w+'celebration-fireworks', 'fiesta ano nuevo'),
 ('hojear', 'Hojear un libro', 'Grabado', 'objeto', [P, D, E], 'bb:bb - Books, Paper, Writing (Jan 2021)/Page Turn 1.wav', 'pagina lectura papel'), ('lapiz', 'Escribir a lápiz', 'Grabado', 'objeto', [P, D, E], 'bb:bb - Books, Paper, Writing (Jan 2021)/Mech Pencil Writing 1.wav', 'escritura cuaderno'), ('pluma', 'Escribir con lapicera', 'Grabado', 'objeto', [P, D], 'bb:bb - Books, Paper, Writing (Jan 2021)/Pen Writing 1.wav', 'escritura carta'), ('teclado', 'Teclado', 'Grabado', 'objeto', [V, E, D], 'bb:bb - Keyboard Sounds (Mar 2021)/Keyboard - Typing 1.wav', 'computador escribir'), ('tiza', 'Tiza', 'En la pizarra', 'objeto', [E], w+'writing-chalk-write', 'sala clase escuela'),
 ('timbre', 'Timbre', 'Alguien llega', 'objeto', [V, D], w+'props-doorbell', 'puerta casa'), ('telefono', 'Teléfono antiguo', 'Suena', 'objeto', [D, V], w+'phone-ring-classic', 'llamada'), ('vibra', 'Celular que vibra', 'Sobre la mesa', 'objeto', [V], w+'phone-vibrate-table', 'telefono'), ('camarafoto', 'Cámara', 'Foto', 'objeto', [D, V], w+'mechanical-shutter-heavy', 'fotografia'), ('gota', 'Gota', 'Cae al agua', 'objeto', [P, D], w+'props-drip', 'agua'), ('salpicar', 'Salpicadura', 'Agua', 'objeto', [P, V], w+'props-splash', 'agua'), ('puerta', 'Puerta que se abre', 'Madera', 'objeto', [D, P, V], k+'kenney_rpgaudio/Audio/doorOpen_1.ogg', 'casa'), ('portazo', 'Puerta que se cierra', 'Madera', 'objeto', [D, P, V], k+'kenney_rpgaudio/Audio/doorClose_1.ogg', 'casa'), ('crujido', 'Crujido', 'Casa antigua', 'objeto', [P, D], k+'kenney_rpgaudio/Audio/creak1.ogg', 'madera terror'), ('monedas', 'Monedas', 'Dinero', 'objeto', [V, E], k+'kenney_rpgaudio/Audio/handleCoins.ogg', 'plata pago'),
 ('reloj', 'Reloj', 'Pasa el tiempo', 'objeto', [P, D, E], w+'time-clock', 'tictac hora'), ('alarma', 'Despertador', 'Suena', 'objeto', [V], w+'time-alarm', 'reloj manana'), ('cuenta', 'Cuenta regresiva', 'Desafío', 'objeto', [V, E], w+'time-countdown', 'tiempo concurso'),
 ('disco', 'Disco de vinilo', 'Aguja y crujido', 'ambiente', [P, D], 'bb:Micro Pack - Record Fuzzies/Classic Record Fuzz.wav', 'antiguo epoca nostalgia'), ('aguja', 'Aguja en el disco', 'Comienza la música', 'ambiente', [P, D, V], 'bb:Micro Pack - Record Fuzzies/Needle Drop.wav', 'vinilo antiguo'), ('radio', 'Sintonizar radio', 'Época pasada', 'ambiente', [D, P], w+'digital-radio', 'antiguo'),
 ('escaner', 'Escáner', 'Análisis', 'tecno', [E, V], w+'digital-scan-clear', 'ciencia ficcion'), ('encender', 'Encendido', 'Máquina que parte', 'tecno', [E, V], w+'digital-power-up', ''), ('apagar', 'Apagado', 'Máquina que se detiene', 'tecno', [E, V], w+'digital-power-down', ''), ('interferencia', 'Interferencia', 'Señal que falla', 'tecno', [D, V], w+'digital-interference', 'glitch error'), ('hacker', 'Código', 'Datos en pantalla', 'tecno', [V, D], w+'digital-hacker', 'computador'),
 *[(f'pizzi{i}', f'Cuerdas pellizcadas {i}', 'Cortina breve', 'cortina', [E, V, P], k+f'kenney_musicjingles/Audio/Pizzicato jingles/jingles_PIZZI{n}.ogg', 'jingle entrada cierre violin') for i, n in ((1, '01'), (2, '07'), (3, '10'))],
 *[(f'saxo{i}', f'Saxofón {i}', 'Cortina breve', 'cortina', [V], k+f'kenney_musicjingles/Audio/Sax jingles/jingles_SAX{n}.ogg', 'jingle entrada cierre jazz') for i, n in ((1, '03'), (2, '10'))],
 *[(f'steel{i}', f'Tambor metálico {i}', 'Cortina breve', 'cortina', [V, E], k+f'kenney_musicjingles/Audio/Steel jingles/jingles_STEEL{n}.ogg', 'jingle entrada cierre caribe') for i, n in ((1, '04'), (2, '10'))],
 *[(f'bits{i}', f'Videojuego {i}', 'Cortina breve', 'cortina', [V], k+f'kenney_musicjingles/Audio/8-Bit jingles/jingles_NES{n}.ogg', 'jingle retro 8 bits') for i, n in ((1, '03'), (2, '09'))],
 ('logocalido', 'Presentación cálida', 'Para un logo o título', 'cortina', T, w+'sting-warm-long', 'jingle entrada inicio'), ('logotecno', 'Presentación tecnológica', 'Para un logo o título', 'cortina', [E, V], w+'sting-tech-long', 'jingle entrada inicio'), ('logojuego', 'Presentación juguetona', 'Para un logo o título', 'cortina', [V, E], w+'sting-playful-long', 'jingle entrada inicio'), ('logoaire', 'Presentación etérea', 'Para un logo o título', 'cortina', [P, D], w+'sting-airy-long', 'jingle entrada inicio'),
]
BUCLE = {'disco'}
def ruta(q):
    if q.startswith('wy:'): r = list(KIT.glob(f'sounds/*/{q[3:]}.flac'))
    else:
        q = q[3:] if q[2:3] == ':' else q; q = q.replace('* ', '*'); n = q.replace('/', '__')
        r = [f for f in CC0.iterdir() if (f.name == n if '*' not in q else f.name.endswith(q.split('*')[-1]) and (q.split('*')[0].replace('/', '__') in f.name))]
    assert r, q; return sorted(r)[0]
def leer(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-ac', '2', '-ar', '48000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, 'f4').reshape(-1, 2).copy()
def hacer(x):
    id, n, e, c, f, src, tag = x; mus = isinstance(src, list); fs = [ruta(q) for q in (src if mus else [src])]; a = []
    for p in fs:
        b = leer(p); r = np.sqrt((b**2).mean()); 
        if mus: b *= .12 / r; b *= min(1, .8 / abs(b).max())
        else:
            v = np.flatnonzero(abs(b).max(1) > abs(b).max() * .004); b = b[max(0, v[0]-96):v[-1]+960][:48000*8]; b *= .8 / abs(b).max()
        m = 144; b[:m] *= np.linspace(0, 1, m)[:, None]; k = m if len(b) < 48000*8 or mus else 24000; b[-k:] *= np.linspace(1, 0, k)[:, None]; a.append(b)
    a = np.concatenate(a); mono = not mus and abs(a[:, 0]-a[:, 1]).max() < .02
    o = R / 'vendor/sonidos' / f'{id}.ogg'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', '48000', '-ac', '1' if mono else '2', '-i', '-', '-map_metadata', '-1', '-c:a', 'libopus', '-b:a', '56k' if mus else '48k' if mono else '64k', str(o)], input=(a[:, :1] if mono else a).astype('f4').tobytes(), check=True)
    s = str(fs[0]); au = 'wy' if src[:3] == 'wy:' else 'ke' if 'kenney' in s else 'bb'
    r = dict(id='cc-' + id, n=n, e=e, c=c, f=f, d=round(len(a) / 48000, 3), a=AUT[au], t=tag); 
    if mus: r['mus'] = 1
    if id in BUCLE: r['bucle'] = 1
    return r, [p.name.replace('__', '/') if au != 'wy' else f'{p.parent.name}/{p.name}' for p in fs], o.stat().st_size
if __name__ == '__main__':
    if len(sys.argv) > 3: print('\n'.join(q[3:] for x in FX for q in [x[5]] if q[:3] != 'wy:')); sys.exit()
    for v in (R / 'vendor/sonidos').glob('*.ogg'): v.unlink()
    with cf.ProcessPoolExecutor(4) as ex: z = list(ex.map(hacer, MUS + FX))
    assert len({r['id'] for r, *_ in z}) == len(z)
    (R / 'src/catalogo.js').write_text('// Generado por herramientas/preparar_sonidos.py. Grabaciones CC0: detalle en recursos/SONIDOS.md\nconst CATALOGO = [\n' + ''.join(' ' + json.dumps(r, ensure_ascii=False) + ',\n' for r, *_ in z) + '];\n')
    (R / 'recursos/SONIDOS.md').write_text('# Origen de cada sonido\n\nTodos con licencia CC0 1.0 (dominio público). Textos originales en `licencias/`.\n\n- Ben Burnes y Kenney: https://github.com/lavenderdotpet/CC0-Public-Domain-Sounds (versión f2b6264)\n- Wyzowl, SFX Kit 1.0.0: https://github.com/wyzowl/sfx-kit (paquete npm @fastmotion/sfx 0.7.0)\n\n| Sonido | Autor | Archivo original |\n|---|---|---|\n' + ''.join(f"| {r['n']} | {r['a']} | {'<br>'.join(o)} |\n" for r, o, _ in z))
    print(len(MUS), 'músicas,', len(FX), 'efectos,', sum(t for *_, t in z) // 1024, 'KB')
