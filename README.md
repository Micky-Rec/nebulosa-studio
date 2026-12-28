# Nebulosa Studio

Editor de video en español para estudiantes. Funciona en Google Chrome, sin instalar nada y sin subir los videos a internet.

## Cómo usarlo

Descarga `nebulosa-studio.html` y ábrelo en Google Chrome. Incluye los sonidos y las fuentes, así que también sirve sin conexión.

## Qué permite

- Cargar, cortar y ordenar videos e imágenes en una línea de tiempo.
- Cuatro formatos: documental (hasta 5 min), videoblog, exposición y videopoema (hasta 3 min).
- Biblioteca de sonidos con buscador, categorías, vista previa, recorte, volumen y fundidos.
- Biblioteca de fuentes con tamaño, color, negrita, cursiva, contorno, sombra y 13 diseños (neón, destellos, reflejo, dorado y otros).
- Vista previa en movimiento de animaciones, diseños y transiciones antes de aplicarlos.
- Transiciones con velocidad ajustable.
- Cámara lenta y rápida por escena (de 0,25× a 4×), sin alterar el tono de la voz.
- Recortar y acercar la imagen de cada escena.
- Guion por escenas: qué se ve y qué se oye, unido a la línea de tiempo.
- Lista de revisión: avisos automáticos y autoevaluación con criterios por formato. Se imprime o se guarda en PDF.
- Cambio de voz: más aguda, más grave, robot, teléfono, eco o cueva.
- Audios propios y grabación de voz.
- Textos animados y créditos.
- Guardado automático, copias del proyecto y descarga del video.

## Cómo está organizado

| Carpeta o archivo | Contenido |
|---|---|
| `src/` | Código de la página. No usa framework. |
| `src/app.js` | Editor, línea de tiempo y proyectos |
| `src/render.js` | Dibujo de cada cuadro, mezcla de sonido y exportación |
| `src/biblioteca.js`, `src/catalogo.js`, `src/recorte.js`, `src/audio.js` | Sonidos |
| `src/fuentes.js`, `src/disenos.js` | Fuentes, estilos y diseños de texto |
| `src/previa.js` | Vista previa de animaciones y transiciones |
| `src/voz.js` | Cambio de voz |
| `src/ritmo.js` | Cámara lenta y rápida |
| `src/encuadre.js` | Recortar y acercar |
| `src/guion.js` | Guion por escenas e impresión |
| `src/revision.js` | Lista de revisión. Los criterios de cada formato están en `CRITERIOS` |
| `vendor/` | Sonidos, fuentes y la biblioteca Mediabunny |
| `recursos/` | Origen y licencia de cada recurso |
| `herramientas/` | Preparación de los sonidos |

Después de cambiar algo en `src/`, vuelve a crear la página:

```bash
python3 construir.py
```

## Licencias de los recursos

Los sonidos externos son CC0 y las fuentes vienen de Google Fonts. El detalle está en [`recursos/LICENCIAS.md`](recursos/LICENCIAS.md).
