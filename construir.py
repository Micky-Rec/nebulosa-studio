"""Une los archivos de src/ y vendor/ en un solo archivo: nebulosa-studio.html"""
import base64, json, pathlib
R = pathlib.Path(__file__).parent; lee = lambda p: (R / p).read_text('utf-8')
b64 = lambda f: base64.b64encode((R / 'vendor' / f).read_bytes()).decode()
LETRAS = [('DM Sans', 'DMSans', '100 1000'), ('DM Mono', 'DMMono', '400'), ('Archivo', 'Archivo', '100 900'), ('Anton', 'Anton', '400'), ('Caveat', 'Caveat', '400'), ('Special Elite', 'SpecialElite', '400'), ('Playfair Display', 'PlayfairItalic', '400 900', 'italic'),
    *[(n, 'fuentes/' + f, p, *e) for n, f, p, *e in [('Montserrat', 'Montserrat', '100 900'), ('Montserrat', 'Montserrat-i', '100 900', 'italic'), ('Poppins', 'Poppins', '400'), ('Poppins', 'Poppins-i', '400', 'italic'), ('Poppins', 'Poppins-b', '700'), ('Poppins', 'Poppins-bi', '700', 'italic'),
     ('Roboto', 'Roboto', '100 900'), ('Roboto', 'Roboto-i', '100 900', 'italic'), ('Playfair Display', 'PlayfairDisplay', '400 900'), ('Oswald', 'Oswald', '200 700'), ('Lora', 'Lora', '400 700'), ('Lora', 'Lora-i', '400 700', 'italic'), ('Bebas Neue', 'BebasNeue', '400'), ('Dancing Script', 'DancingScript', '400 700')]]]
css = ''.join("@font-face{font-family:'%s';src:url(data:font/woff2;base64,%s) format('woff2');font-weight:%s;font-style:%s;%sfont-display:swap}\n" % (n, b64(f + '.woff2'), p, e[0] if e else 'normal', 'font-stretch:62% 125%;' if n == 'Archivo' else '') for n, f, p, *e in LETRAS)
sonidos = json.dumps({f.stem: b64(f.relative_to(R / 'vendor')) for f in sorted((R / 'vendor/sonidos').glob('*.ogg'))}, separators=(',', ':'))
lib = '/* Mediabunny 1.66.6, licencia MPL-2.0, https://mediabunny.dev */\nvar Mediabunny=(()=>{var module={exports:{}},exports=module.exports;' + lee('vendor/mediabunny.min.cjs').split('//# sourceMappingURL')[0] + '\n;return module.exports})();'
h = lee('src/index.html')
for k, v in {'/*CSS*/': lee('src/style.css').replace('/*FUENTES*/', css), '/*LIB*/': lib, '/*ICONOS*/': lee('src/iconos.js'), '/*ARTE*/': lee('src/arte.js'), '/*AUDIO*/': lee('src/audio.js'), '/*LETRAS*/': lee('src/fuentes.js'), '/*RENDER*/': lee('src/render.js'), '/*CATALOGO*/': lee('src/catalogo.js'), '/*APP*/': lee('src/app.js'), '/*BIBLIOTECA*/': lee('src/biblioteca.js'), '/*RECORTE*/': lee('src/recorte.js'), '/*DISENOS*/': lee('src/disenos.js'), '/*VOZ*/': lee('src/voz.js'), '/*PREVIA*/': lee('src/previa.js'), '/*RITMO*/': lee('src/ritmo.js'), '/*ENCUADRE*/': lee('src/encuadre.js'), '/*GUION*/': lee('src/guion.js'), '/*REVISION*/': lee('src/revision.js'), '/*SONIDOS*/': sonidos}.items():
    assert '</script' not in v; h = h.replace(k, v, 1)
(R / 'nebulosa-studio.html').write_text(h, 'utf-8'); print('nebulosa-studio.html', len(h) // 1024, 'KB')
