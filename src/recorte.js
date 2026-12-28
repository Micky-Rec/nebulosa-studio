// Recorte de audio: qué parte del archivo suena
// Sin repetición: el tramo es [off, off + d]. Con repetición: se repite el tramo [ri, rf].
const regionDe = x => x.bucle ? [x.ri || 0, x.rf || x.total] : [0, x.total];
const envolver = (x, q) => { const [a, b] = regionDe(x), L = b - a; return a + (((q - a) % L) + L) % L; };
const tramoDe = x => x.bucle ? regionDe(x) : [x.off, Math.min(x.total, x.off + finSonido(P, x) - x.ini)];
const minTramo = x => Math.min(.1, x.total);
function ponTramo(x, a, b) {
  const m = minTramo(x); a = lim(a, 0, x.total - m); b = lim(b, a + m, x.total);
  if (x.bucle) { x.ri = a; x.rf = b; x.off = a; } else { x.off = a; x.d = b - a; x.hasta = false; }
}
// Al activar o quitar la repetición se conserva el tramo elegido
function alternarBucle(x, si) {
  if (si === !!x.bucle) return;
  if (si) { const [a, b] = tramoDe(x); x.bucle = true; x.ri = a; x.rf = b; } else { const [, b] = regionDe(x); x.d = Math.min(finSonido(P, x) - x.ini, b - x.off); x.bucle = false; x.hasta = false; delete x.ri; delete x.rf; }
}
function recorteHTML(x) {
  const [a, b] = tramoDe(x), pc = v => (v / x.total * 100).toFixed(2) + '%', m = (k, v, n) => `<div class="asa" data-asa="${k}" role="slider" tabindex="0" aria-label="${n}" aria-valuemin="0" aria-valuemax="${x.total.toFixed(1)}" aria-valuenow="${v.toFixed(1)}" style="left:${pc(v)}"></div>`;
  return `<div class="grupo"><h3>Recorte</h3><p class="nota">${x.bucle ? 'Se repite solo la parte elegida.' : 'Suena solo la parte elegida.'}</p><div class="onda recorte"><canvas id="c-onda" width="560" height="112" aria-hidden="true"></canvas>${m('a', a, 'Inicio del recorte')}${m('b', b, 'Fin del recorte')}</div>
    <div class="dos">${cNum('ta', 'Desde (s)', a)}${cNum('tb', 'Hasta (s)', b)}</div><div class="dos"><button class="b" id="r-tramo" data-a="tramo">${ico('play')}Escuchar el recorte</button><button class="b" data-a="entero">Usar entero</button></div></div>`;
}
let bufTramo = null; const idTramo = x => x && x.id + claveVoz(x);
function pintarTramo(q = null) {
  const x = item(), c = $('#c-onda'); if (!c || !x) return; const [a, b] = tramoDe(x), T = x.total;
  for (const [k, v] of [['a', a], ['b', b]]) { const e = $(`[data-asa=${k}]`); e.style.left = v / T * 100 + '%'; e.setAttribute('aria-valuenow', v.toFixed(1)); const n = $('#c-t' + k); if (document.activeElement !== n) n.value = +v.toFixed(2); }
  if (bufTramo?.id === idTramo(x)) { dibujarOnda(c, bufTramo.b, a / T, b / T, q == null ? null : q / T); fundidos(c, x, a / T, b / T); }
}
function fundidos(c, x, a, b) { // muestra la entrada y la salida suaves sobre la onda
  if (x.bucle) return; const g = c.getContext('2d'), w = c.width, h = c.height; g.strokeStyle = '#ffc09b'; g.lineWidth = 3; g.beginPath();
  if (x.fi) { g.moveTo(a * w, h); g.lineTo(Math.min(b, a + x.fi / x.total) * w, 2); } if (x.fo) { g.moveTo(Math.max(a, b - x.fo / x.total) * w, 2); g.lineTo(b * w, h); } g.stroke();
}
async function vestirRecorte() {
  const x = item(); if (sel?.t !== 'sonido' || !$('#c-onda')) return; pintarTramo(); if (bufTramo?.id === idTramo(x)) return;
  try { const b = await bufferDe(x); if (item()?.id === x.id && idTramo(item()) === idTramo(x)) { bufTramo = { id: idTramo(x), b }; pintarTramo(); } } catch { }
}
let asa = null;
$('#panel').addEventListener('pointerdown', ev => { const e = ev.target.closest('.asa'); if (!e || ev.button) return; ev.preventDefault(); e.focus(); asa = { k: e.dataset.asa, id: ev.pointerId, r: e.parentNode.getBoundingClientRect(), n: e }; try { e.setPointerCapture(ev.pointerId); } catch {} pararMuestra(); });
addEventListener('pointermove', ev => {
  if (!asa || ev.pointerId !== asa.id) return; const x = item(); if (!x) return; const v = lim((ev.clientX - asa.r.left) / asa.r.width) * x.total, [a, b] = tramoDe(x), m = minTramo(x); asa.ya = true;
  if (asa.k === 'a') ponTramo(x, Math.min(v, b - m), b); else ponTramo(x, a, Math.max(v, a + m)); pintarTramo(); pintarTiempo();
});
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, ev => { if (asa && ev.pointerId === asa.id) { const y = asa.ya; asa = null; if (y) cambio(); } });
$('#panel').addEventListener('keydown', ev => {
  const e = ev.target.closest('.asa'), d = { ArrowLeft: -.1, ArrowDown: -.1, ArrowRight: .1, ArrowUp: .1 }[ev.key]; if (!e || !d) return; ev.preventDefault(); ev.stopPropagation();
  const x = item(), [a, b] = tramoDe(x), q = d * (ev.shiftKey ? 10 : 1), k = e.dataset.asa; if (k === 'a') ponTramo(x, Math.min(a + q, b - minTramo(x)), b); else ponTramo(x, a, Math.max(b + q, a + minTramo(x))); pintarTiempo(); cambio(); $(`[data-asa=${k}]`)?.focus();
});
function oirTramo() { const x = item(); if (prueba?.k === 'tramo') return pararMuestra(); if (bufTramo?.id !== idTramo(x)) return aviso('El audio aún se está cargando.', 2000); const [a, b] = tramoDe(x); tocar('tramo', bufTramo.b, { a, b, vol: x.vol, fi: x.bucle ? 0 : x.fi, fo: x.bucle ? 0 : x.fo, paso: pintarTramo }); }
