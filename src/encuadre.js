// Recortar y acercar: se elige un rectángulo de la imagen original (rc, de 0 a 1) y solo eso se ve en la escena.
// Con "Llenar la pantalla" el rectángulo mantiene la proporción del video; con "Mostrar completa" es libre.
const LLENO = { x: 0, y: 0, w: 1, h: 1 }, ZOOM_MAX = 6, MIN_RC = 1 / ZOOM_MAX;
let corte = null; // id de la escena que se está recortando
const medida = c => { const m = media.get(c.media); return m?.w ? m : { w: W, h: H }; };
const razonRc = c => { const m = medida(c); return W / H * m.h / m.w; }; // ancho / alto del rectángulo para llenar la pantalla
const baseRc = c => { if (c.ajuste === 'completa') return LLENO; const r = razonRc(c); return r >= 1 ? { x: 0, y: .5 - .5 / r, w: 1, h: 1 / r } : { x: .5 - r / 2, y: 0, w: r, h: 1 }; };
function rcDe(c) { // lo que se ve ahora
  const b = c.rc || LLENO; if (c.ajuste === 'completa') return b; const r = razonRc(c), w = Math.min(b.w, b.h * r), h = w / r; return { x: b.x + (b.w - w) / 2, y: b.y + (b.h - h) / 2, w, h };
}
const acercado = c => { const b = baseRc(c), r = rcDe(c); return Math.min(b.w / r.w, b.h / r.h); };
function ponRc(c, r) {
  const w = lim(r.w, .02, 1), h = lim(r.h, .02, 1), q = { x: lim(r.x, 0, 1 - w), y: lim(r.y, 0, 1 - h), w, h }, b = baseRc(c);
  if (['x', 'y', 'w', 'h'].every(k => Math.abs(q[k] - b[k]) < .002)) delete c.rc; else c.rc = q;
}
function ponAcercado(c, z) { const b = baseRc(c), r = rcDe(c), k = b.w / r.w < b.h / r.h ? b.w / z / r.w : b.h / z / r.h, w = Math.min(1, r.w * k), h = Math.min(1, r.h * k); ponRc(c, { x: r.x + (r.w - w) / 2, y: r.y + (r.h - h) / 2, w, h }); }
const posRc = (c, e) => { const r = rcDe(c), [p, t] = e === 'x' ? [r.x, r.w] : [r.y, r.h]; return t > .999 ? .5 : p / (1 - t); };
const llevaRc = c => !!c.media && !c.color;
function controlesEncuadre(c) {
  const r = rcDe(c), z = acercado(c), si = corte === c.id;
  return `<div class="grupo"><h3>Recortar y acercar</h3><button class="b${si ? ' primario' : ''}" id="b-corte" data-a="corte" aria-pressed="${si}">${ico('recortar')}${si ? 'Listo' : 'Elegir qué se ve'}</button>
    ${cRan('zm', 'Acercar', { zm: +z.toFixed(2) }, 1, ZOOM_MAX, .05, 'x')}${r.w < .999 ? cRan('rx', 'De izquierda a derecha', { rx: posRc(c, 'x') }, 0, 1, .01, '%') : ''}${r.h < .999 ? cRan('ry', 'De arriba a abajo', { ry: posRc(c, 'y') }, 0, 1, .01, '%') : ''}
    ${z > 2.5 ? '<p class="nota">Con tanto acercamiento la imagen puede verse borrosa.</p>' : ''}${c.rc ? '<button class="b linea" data-a="sinCorte">Quitar el recorte</button>' : ''}</div>`;
}
function cambiarEncuadre(c, k, v) { if (k === 'zm') ponAcercado(c, v); else { const r = rcDe(c); ponRc(c, k === 'rx' ? { ...r, x: v * (1 - r.w) } : { ...r, y: v * (1 - r.h) }); } }

// ---------- Rectángulo sobre la pantalla ----------
$('#escenario').insertAdjacentHTML('beforeend', `<div id="corte" hidden><div class="marco" tabindex="0" role="group" aria-label="Parte visible. Flechas para mover, más y menos para acercar."><i data-e="nw"></i><i data-e="ne"></i><i data-e="sw"></i><i data-e="se"></i></div></div><button class="b primario" id="corte-ok" data-a="corte" hidden>Listo</button>`);
const clipCorte = () => corte && P?.clips.find(c => c.id === corte);
function abrirCorte(c) {
  if (andando) pausar(); previa = null; corte = c.id; const e = escenas(P).find(q => q.c === c), n = escenas(P)[e.i + 1]; cur = lim(cur, e.ini + e.ov + .02, Math.max(e.ini + e.ov + .02, e.fin - (n?.ov || 0) - .05)); document.body.classList.remove('hoja'); pintar(true); $('.marco').focus({ preventScroll: true });
}
function cerrarCorte() { corte = null; $('#corte').hidden = $('#corte-ok').hidden = true; }
function pintarCorte(t, fu) { // la llama cuadro(): muestra la imagen entera con el rectángulo encima
  const c = clipCorte(); if (!c || andando || sel?.id !== corte) { if (corte) cerrarCorte(); return false; }
  const e = escenas(P).find(q => q.c === c); dibujarEscena(g, { ini: e.ini, d: e.d, c: { ...c, rc: null, ajuste: 'completa', mov: '' } }, t, fu.get(c.id)); ponMarco(c); return true;
}
function ponMarco(c) {
  const m = medida(c), l = lienzo.getBoundingClientRect(), p = $('#escenario').getBoundingClientRect(), k = Math.min(l.width / W, l.height / H), s = Math.min(W / m.w, H / m.h) * k, w = m.w * s, h = m.h * s, r = rcDe(c), z = $('#corte'), q = $('.marco');
  z.hidden = $('#corte-ok').hidden = false; $('#corte-ok').style.setProperty('--bajo', p.bottom + 'px'); // en teléfono va bajo la pantalla, para no tapar la imagen
  z.style.cssText = `left:${l.left - p.left + (l.width - w) / 2}px;top:${l.top - p.top + (l.height - h) / 2}px;width:${w}px;height:${h}px`; q.style.cssText = `left:${r.x * 100}%;top:${r.y * 100}%;width:${r.w * 100}%;height:${r.h * 100}%`;
}
new ResizeObserver(() => { const c = clipCorte(); if (c) ponMarco(c); }).observe($('#escenario'));
let tira = null;
$('#corte').addEventListener('pointerdown', ev => { const c = clipCorte(); if (!c || ev.button || tira) return; ev.preventDefault(); $('.marco').focus({ preventScroll: true }); tira = { id: ev.pointerId, e: ev.target.dataset.e || '', x: ev.clientX, y: ev.clientY, r: rcDe(c), b: $('#corte').getBoundingClientRect() }; try { $('#corte').setPointerCapture(ev.pointerId); } catch {} });
$('#corte').addEventListener('pointermove', ev => {
  const c = clipCorte(); if (!tira || ev.pointerId !== tira.id || !c) return; const { r, b, e } = tira, dx = (ev.clientX - tira.x) / b.width, dy = (ev.clientY - tira.y) / b.height; tira.ya = true;
  if (!e) ponRc(c, { ...r, x: r.x + dx, y: r.y + dy });
  else {
    const o = e.includes('w'), n = e.includes('n'), ax = o ? r.x + r.w : r.x, ay = n ? r.y + r.h : r.y, mw = o ? ax : 1 - ax, mh = n ? ay : 1 - ay; let w = r.w + (o ? -dx : dx), h = r.h + (n ? -dy : dy);
    if (c.ajuste === 'completa') { w = lim(w, MIN_RC, mw); h = lim(h, MIN_RC, mh); } else { const z = razonRc(c), bw = baseRc(c).w; w = lim(Math.max(w, h * z), bw / ZOOM_MAX, Math.min(mw, mh * z)); h = w / z; }
    ponRc(c, { x: o ? ax - w : ax, y: n ? ay - h : ay, w, h });
  }
  ponMarco(c);
});
for (const k of ['pointerup', 'pointercancel']) $('#corte').addEventListener(k, ev => { if (tira?.id !== ev.pointerId) return; const y = tira.ya; tira = null; if (y) cambio(); });
$('.marco').addEventListener('keydown', ev => {
  const c = clipCorte(), k = ev.key, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (!c) return; if (k === 'Enter') { ev.preventDefault(); return ACC.corte(); } if (!d && !'+-'.includes(k)) return;
  ev.preventDefault(); ev.stopPropagation(); const r = rcDe(c), p = ev.shiftKey ? .05 : .01; if (d) ponRc(c, { ...r, x: r.x + d[0] * p, y: r.y + d[1] * p }); else ponAcercado(c, lim(acercado(c) * (k === '+' ? 1.1 : 1 / 1.1), 1, ZOOM_MAX)); cambio();
});
