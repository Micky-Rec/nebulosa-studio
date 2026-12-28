// Cámara lenta y rápida. "in" y "out" son tiempos del video original; en la línea de tiempo la escena dura (out - in) / vel.
const RITMOS = [['0.25', 'Muy lenta'], ['0.5', 'Lenta'], ['1', 'Normal'], ['1.5', 'Rápida'], ['2', 'Muy rápida'], ['4', 'Turbo']];
const ponRitmo = (c, v) => { v = lim(v, .25, Math.max(.25, Math.min(4, (c.out - c.in) / .3))); if (Math.abs(v - 1) < .01) delete c.vel; else c.vel = +v.toFixed(2); };
const controlesRitmo = c => { const v = velDe(c); return `<div class="grupo"><h3>Cámara lenta y rápida</h3><div class="chips">${botones(RITMOS, String(v), 'ritmo')}</div>${cRan('vel', 'Velocidad exacta', { vel: v }, .25, 4, .05, 'x')}<p class="nota">La escena dura ${valor((c.out - c.in) / v, 's')}. ${media.get(c.media)?.audio && v !== 1 ? 'La voz conserva su tono. Para dejarla en silencio, baja el volumen del video.' : ''}</p><button class="b" data-a="verRitmo">${ico('play')}Ver la escena</button></div>`; };
function verRitmo() { // reproduce unos segundos de la escena elegida
  const e = escenas(P).find(q => q.c === item()); if (!e || grab) return; if (andando) return; if (cur < e.ini + e.ov || cur > e.fin - 1) cur = e.ini + e.ov; reproducir(Math.min(e.fin - .03, cur + 4));
}
