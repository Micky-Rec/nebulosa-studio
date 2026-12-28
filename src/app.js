const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const nid = () => crypto.randomUUID().slice(0, 8);
const fmt = (t, dec) => { t = Math.max(0, dec ? Math.floor(t * 10 + 1e-6) / 10 : Math.round(t)); return `${Math.floor(t / 60)}:${(dec ? (t % 60).toFixed(1) : String(t % 60)).padStart(dec ? 4 : 2, '0')}`; };
const ico = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[n]}</svg>`;

const TX = { txt: '', d: 4, pos: 'centro', lado: 'centro', fuente: 'Archivo', tam: 'grande', color: '#ffffff', fondo: 'sombra', ent: 'aparecer', sal: 'aparecer', eD: .7 };
const FORMATOS = {
  documental: { n: 'Documental', max: 300, q: 'Investiga y muestra una realidad. Hasta 5 minutos.', tr: 'fundido', trD: 1, base: { fuente: 'Archivo', ent: 'aparecer', eD: .9 }, titulo: { fuente: 'Special Elite', ent: 'maquina' }, consejo: 'Muestra de dónde viene cada dato y nombra a tus entrevistados con un rótulo.' },
  videoblog: { n: 'Videoblog', max: 180, q: 'Cuenta algo en primera persona. Hasta 3 minutos.', tr: 'corte', trD: .4, base: { fuente: 'Anton', ent: 'pop', eD: .5 }, titulo: { color: '#ffc09b' }, consejo: 'Engancha en los primeros 5 segundos y corta los silencios.' },
  exposicion: { n: 'Exposición', max: 180, q: 'Explica un tema con ideas claras. Hasta 3 minutos.', tr: 'deslizar', trD: .6, base: { fuente: 'Archivo', ent: 'subir', eD: .5, fondo: 'caja' }, titulo: {}, consejo: 'Una idea por escena. En pantalla, pocas palabras.' },
  videopoema: { n: 'Videopoema', max: 180, q: 'Une versos, imagen y sonido. Hasta 3 minutos.', tr: 'fundido', trD: 1.6, base: { fuente: 'Lora', ent: 'enfoque', sal: 'aparecer', eD: 1.3 }, titulo: { ent: 'aparecer' }, consejo: 'La imagen no tiene que repetir el verso: puede sugerir otra cosa.' },
};
const TIPOS = {
  titulo: ['Título', 'La primera línea va más grande', { txt: 'Título\nTu nombre', tam: 'enorme' }],
  subtitulo: ['Subtítulo', 'Lo que se dice, abajo', { txt: 'Escribe aquí el subtítulo', tam: 'mediano', pos: 'abajo', fondo: 'caja', ent: 'aparecer', eD: .2, fuente: 'Archivo' }],
  rotulo: ['Rótulo', 'Nombre y cargo de una persona', { txt: 'Nombre\nCargo u oficio', tam: 'mediano', pos: 'abajo', lado: 'izquierda', fondo: 'caja', ent: 'lado', sal: 'lado', eD: .5 }],
  idea: ['Idea clave', 'Una frase para destacar', { txt: 'Idea clave' }],
  verso: ['Verso', 'Un verso en pantalla', { txt: 'Escribe aquí un verso', d: 5 }],
  creditos: ['Créditos', 'Suben sobre fondo negro, al final', { txt: 'Dirección\nTu nombre\n\nEdición\nTu nombre\n\nMúsica\nBiblioteca de Nebulosa Studio\n\nFuentes consultadas\nAutor, título, año', tam: 'mediano', ent: 'rodar', sal: 'ninguna', fondo: 'nada', color: '#ffffff', d: 10 }],
};

// ---------- Almacenamiento en este navegador ----------
let bd = null;
const pedir = r => new Promise((s, n) => { r.onsuccess = () => s(r.result); r.onerror = () => n(r.error); });
async function abrirBD() {
  try {
    const r = indexedDB.open('moviola', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('proyectos', { keyPath: 'id' }); r.result.createObjectStore('medios', { keyPath: 'k' }).createIndex('pid', 'pid'); };
    bd = await pedir(r);
  } catch { bd = null; }
}
const almacen = (n, m = 'readonly') => bd.transaction(n, m).objectStore(n);
function escribir(n, f) { return new Promise((s, x) => { const t = bd.transaction(n, 'readwrite'); t.oncomplete = s; t.onabort = t.onerror = () => x(t.error); f(t.objectStore(n)); }); }
async function borrarProyecto(id) {
  const ks = await pedir(almacen('medios').index('pid').getAllKeys(id));
  await escribir('medios', s => ks.forEach(k => s.delete(k))); await escribir('proyectos', s => s.delete(id));
}
let tGuardar, pendiente = false;
function guardarLuego() { pendiente = true; $('#guardado').textContent = 'Guardando…'; clearTimeout(tGuardar); tGuardar = setTimeout(guardar, 500); }
async function guardar() {
  clearTimeout(tGuardar); if (!P || !pendiente) return; pendiente = false;
  try {
    if (!bd) throw 0; P.fecha = Date.now(); const copia = structuredClone(P); await escribir('proyectos', s => s.put(copia));
    if (!pendiente) $('#guardado').textContent = 'Guardado en este computador, ' + new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
  } catch { $('#guardado').textContent = 'No se guardó solo. Usa "Guardar copia".'; }
}
addEventListener('visibilitychange', () => { if (document.hidden) guardar(); });

// ---------- Estado ----------
let P = null, media = new Map(), sel = null, pest = 'medios', sub = 'musica', parte = 'texto', pps = 40, hist = [], hi = -1;
const estado = () => JSON.stringify({ ...P, fecha: 0 });
function cambio(panel = true) { // cierra una acción: historial, guardado y dibujo
  const e = estado(); if (e !== hist[hi]) { hist = hist.slice(0, hi + 1); hist.push(e); if (hist.length > 80) hist.shift(); hi = hist.length - 1; guardarLuego(); }
  pintar(panel); resonar();
}
function historia(d) { if (!hist[hi + d]) return; hi += d; P = JSON.parse(hist[hi]); if (sel && !item()) sel = null; $('#nombre').value = P.nombre; $('#formato').value = P.formato; guardarLuego(); pintar(true); resonar(); }
const lista = t => ({ clip: P.clips, texto: P.textos, sonido: P.sonidos })[t];
const item = () => sel && lista(sel.t).find(x => x.id === sel.id);
const F_ = () => FORMATOS[P.formato];
let tAviso; function aviso(m, ms = 4500) { const a = $('#aviso'); a.textContent = m; a.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('on'), ms); }

// ---------- Reproducción ----------
const dlg = $('#dlg'), lienzo = $('#lienzo'), g = lienzo.getContext('2d', { alpha: false });
let ac = null, salida = null, T0 = 0, C0 = 0, cur = 0, andando = false, activos = [], vids = new Map(), urls = new Map(), imgs = new Map(), grab = null, turno = 0;
function audio() {
  if (!ac) { ac = new AudioContext(); salida = ac.createDynamicsCompressor(); salida.threshold.value = -3; salida.ratio.value = 12; salida.knee.value = 3; salida.attack.value = .003; salida.connect(ac.destination); }
  if (ac.state === 'suspended') ac.resume(); return ac;
}
const urlDe = m => { if (!urls.has(m.id)) urls.set(m.id, URL.createObjectURL(m.blob)); return urls.get(m.id); };
function imagenDe(m) {
  if (!imgs.has(m.id)) imgs.set(m.id, createImageBitmap(m.blob).then(b => ({ w: b.width, h: b.height, dibujar: (g, ...r) => g.drawImage(b, ...r) })).then(f => (imgs.get(m.id).f = f)));
  return imgs.get(m.id);
}
const bufs = new Map();
const bufferDe = s => conVoz(s) ? recordarVoz(`s|${s.lib || s.media}|${claveVoz(s)}`, async () => cambiarVoz(await bufferBase(s), s)) : bufferBase(s);
function bufferBase(s) {
  if (s.lib) return sonidoBiblioteca(s.lib);
  if (!bufs.has(s.media)) { const m = media.get(s.media); bufs.set(s.media, m ? m.blob.arrayBuffer().then(b => new OfflineAudioContext(2, 1, 48000).decodeAudioData(b)) : Promise.reject(new Error('Falta un audio'))); }
  return bufs.get(s.media);
}
function soltarVideo(id) { const v = vids.get(id); if (v) { v.pause(); v.removeAttribute('src'); v.load(); vids.delete(id); } }
const vozClip = new Set(); // escenas que suenan con la voz cambiada en vez de su audio original
let listo = { p: 0, t: 0 }; // último cuadro completo: se mantiene mientras un video busca su posición, para no mostrar negro
let pedido = false; const dibujarLuego = () => { if (!pedido && !andando) { pedido = true; requestAnimationFrame(() => { pedido = false; cuadro(); }); } };
function cuadro() {
  if (!P) return; const es = escenas(P), T = total(P), t = Math.min(cur, Math.max(0, T - .001)), fu = new Map(), cerca = new Set(); let falta = false;
  for (const e of es) {
    const m = media.get(e.c.media); if (!m || cur < e.ini - 2 || cur > e.fin + .5) continue;
    const vivo = t >= e.ini && t < e.fin;
    if (m.tipo === 'imagen') { const i = imagenDe(m); if (i.f) fu.set(e.c.id, i.f); else i.then(dibujarLuego); continue; }
    cerca.add(e.c.id); let v = vids.get(e.c.id);
    if (!v) { v = document.createElement('video'); v.playsInline = true; v.preload = 'auto'; v.src = urlDe(m); v.onseeked = v.onloadeddata = dibujarLuego; vids.set(e.c.id, v); }
    const q = Math.min(e.c.in + Math.max(0, t - e.ini) * velDe(e.c), e.c.out - .02);
    if (v.playbackRate !== velDe(e.c)) v.playbackRate = velDe(e.c);
    if (andando && vivo) { v.muted = !!grab || vozClip.has(e.c.id); v.volume = lim(volumenEscena(es, e, t)); if (v.paused) { if (Math.abs(v.currentTime - q) > .08) v.currentTime = q; v.play().catch(() => {}); } else if (Math.abs(v.currentTime - q) > .22 * Math.max(1, velDe(e.c)) && !v.seeking) v.currentTime = q; }
    else { if (!v.paused) v.pause(); if (Math.abs(v.currentTime - q) > .03 && !v.seeking) v.currentTime = q; }
    if (v.readyState >= 2) fu.set(e.c.id, { w: v.videoWidth, h: v.videoHeight, dibujar: (g, ...r) => g.drawImage(v, ...r) }); else if (vivo) falta = true;
  }
  for (const id of vids.keys()) if (!cerca.has(id)) soltarVideo(id);
  const ya = performance.now();
  if (falta && listo.p === P.id && ya - listo.t < 1200) { if (!andando) setTimeout(dibujarLuego, 1250); } else { if (!(corte && pintarCorte(t, fu)) && !pintarPrevia(t, fu)) dibujar(g, P, t, fu); if (!falta) listo = { p: P.id, t: ya }; }
  $('#cursor').style.transform = `translateX(${16 + cur * pps}px)`;
  const r = $('#reloj'), max = F_().max; r.textContent = `${fmt(cur, 1)} / ${fmt(T)} de ${fmt(max)}`; r.classList.toggle('pasado', T > max + .05);
}
function callar() { activos.forEach(s => { try { s.stop(); } catch {} s.disconnect(); }); activos = []; }
let tope = 0; // si no es 0, la reproducción se detiene ahí
async function reproducir(hasta = 0) {
  if (!P || (!total(P) && !grab)) return; const id = ++turno, a = audio(); detenerPrevia(false); tope = hasta; if (cur >= total(P) - .05 && !grab) cur = 0; pararMuestra();
  const T = total(P), ss = P.sonidos.filter(s => s.ini < T && finSonido(P, s) > cur && !(grab && s.pista !== 'efecto'));
  $('#b-play').disabled = true;
  const cv = grab ? [] : escenas(P).filter(e => (conVoz(e.c) || velDe(e.c) !== 1) && e.c.vol && e.fin > cur && media.get(e.c.media)?.audio), lento = cv.length || ss.some(conVoz) ? setTimeout(() => id === turno && aviso('Preparando las voces…', 60000), 500) : 0;
  const [bs, vz] = await Promise.all([Promise.all(ss.map(s => bufferDe(s).catch(() => null))), Promise.all(cv.map(e => audioDeClip(media.get(e.c.media), e.c).catch(() => null)))]); if (lento) { clearTimeout(lento); if ($('#aviso').textContent.startsWith('Preparando')) $('#aviso').classList.remove('on'); }
  $('#b-play').disabled = false; if (id !== turno) return;
  const en = a.currentTime + .06, vs = voces(P, media); callar(); T0 = cur; C0 = en; andando = true;
  ss.forEach((s, i) => { const n = bs[i] && programar(a, salida, bs[i], { ini: s.ini, fin: Math.min(T, finSonido(P, s)), off: s.off, bucle: s.bucle, reg: regionDe(s), vol: t => volumenSonido(P, s, t, vs) }, T0, en); if (n) activos.push(n); });
  vozClip.clear(); cv.forEach((e, i) => { const n = vz[i] && programar(a, salida, vz[i], { ini: e.ini, fin: e.fin, off: 0, bucle: false, vol: t => volumenEscena(escenas(P), e, t) }, T0, en); if (n) { activos.push(n); vozClip.add(e.c.id); } });
  botonPlay(); requestAnimationFrame(paso);
}
function paso() {
  if (!andando) return; cur = T0 + Math.max(0, ac.currentTime - C0); const T = total(P);
  if (tope && cur >= tope && !grab) { cur = tope; pausar(); return; }
  if (cur >= T && !grab) { cur = T; pausar(); return; }
  cuadro(); const z = $('#tiempo'), x = 16 + cur * pps; if (x > z.scrollLeft + z.clientWidth - 30 || x < z.scrollLeft) z.scrollLeft = x - 60; requestAnimationFrame(paso);
}
function pausar() { turno++; andando = false; $('#b-play').disabled = false; callar(); cuadro(); botonPlay(); }
let tRes; function resonar() { if (andando && !grab) { clearTimeout(tRes); tRes = setTimeout(() => andando && reproducir(), 120); } }
function ir(t) { cur = lim(t, 0, Math.max(total(P), 0)); if (andando) { andando = false; reproducir(); } dibujarLuego(); if (!andando) { const z = $('#tiempo'), x = 16 + cur * pps; if (x > z.scrollLeft + z.clientWidth || x < z.scrollLeft) z.scrollLeft = x - 60; } }
function botonPlay() { const b = $('#b-play'); b.innerHTML = ico(andando ? 'pausa' : 'play'); b.setAttribute('aria-label', andando ? 'Pausar' : 'Reproducir'); }

// ---------- Línea de tiempo ----------
const nodos = new Map(); let filas = [];
function repartir(l, fin) { const f = []; return l.slice().sort((a, b) => a.ini - b.ini).map(x => { let i = f.findIndex(t => t <= x.ini + .001); if (i < 0) i = f.length; f[i] = fin(x); return [x, i]; }).concat([[null, f.length]]); }
function nombreSonido(s) { return s.nombre; }
function pintarTiempo() {
  const T = total(P), max = F_().max, vistos = new Set(), y0 = 36; let y = y0;
  const poner = (t, x, ini, d, yy, cls, txt, extra) => {
    let n = nodos.get(x.id); vistos.add(x.id);
    if (!n) { n = document.createElement('div'); n.role = 'button'; n.tabIndex = 0; n.innerHTML = '<span></span><u></u><u></u><div class="tran"></div>'; n.dataset.id = x.id; n.dataset.t = t; $('#items').append(n); nodos.set(x.id, n); }
    const s = sel?.id === x.id; n.className = `it ${cls}${s ? ' sel' : ''}${n.dataset.mov ? ' mov' : ''}`; n.setAttribute('aria-pressed', s);
    n.style.width = Math.max(14, d * pps - 2) + 'px'; n.style.top = yy + 'px'; if (!n.dataset.mov) n.style.transform = `translateX(${16 + ini * pps}px)`;
    n.firstChild[cls === 'clip' ? 'innerHTML' : 'textContent'] = txt; n.lastChild.style.width = (extra || 0) * pps + 'px'; n.setAttribute('aria-label', n.firstChild.textContent + ', ' + fmt(d, 1)); return n;
  };
  for (const e of escenas(P)) { const m = media.get(e.c.media), n = poner('clip', e.c, e.ini, e.d, y, 'clip', `<em>${fmt(e.d, 1)}${velDe(e.c) === 1 ? '' : ' · ' + String(velDe(e.c)).replace('.', ',') + '×'}</em>`, e.ov); n.style.backgroundImage = m?.mini ? `url(${m.mini})` : 'none'; n.style.backgroundColor = e.c.color || ''; }
  y += 68;
  const ft = repartir(P.textos, x => x.ini + x.d), nt = ft.pop()[1]; ft.forEach(([x, i]) => poner('texto', x, x.ini, x.d, y + i * 44, 'texto', x.txt.split('\n')[0] || 'Texto vacío')); y += Math.max(1, nt) * 44 + 4;
  for (const k of ['musica', 'voz', 'efecto']) { const l = P.sonidos.filter(s => s.pista === k); if (!l.length) continue; const fs = repartir(l, s => finSonido(P, s)), n = fs.pop()[1]; fs.forEach(([x, i]) => poner('sonido', x, x.ini, finSonido(P, x) - x.ini, y + i * 44, k, nombreSonido(x))); y += n * 44 + 4; }
  for (const [id, n] of nodos) if (!vistos.has(id)) { n.remove(); nodos.delete(id); }
  const largo = Math.max(T + 10, max + 8), ps = [1, 2, 5, 10, 15, 30, 60].find(s => s * pps >= 52) || 60;
  $('#pista').style.width = 16 + largo * pps + 'px'; $('#pista').style.height = y + 10 + 'px';
  let r = ''; for (let s = 0; s <= largo; s += ps) r += `<i style="left:${s * pps}px">${fmt(s)}</i>`; $('#regla').innerHTML = r;
  $('#limite').style.left = 16 + max * pps + 'px'; $('#limite span').textContent = 'Máximo ' + max / 60 + ' min';
}
let arr = null;
$('#items').addEventListener('pointerdown', ev => {
  const n = ev.target.closest('.it'); if (!n || ev.button) return; const ya = sel?.id === n.dataset.id;
  if (!ya) elegir(n.dataset.t, n.dataset.id, false);
  if (ev.pointerType !== 'mouse' && !ya) return; // en pantallas táctiles: primero tocar, luego arrastrar
  const x = item(), us = n.querySelectorAll('u'), modo = ev.target === us[0] ? 'ini' : ev.target === us[1] ? 'fin' : 'mover';
  arr = { n, x, t: sel.t, modo, x0: ev.clientX, s0: $('#tiempo').scrollLeft, o: structuredClone(x), e: sel.t === 'clip' && escenas(P).find(e => e.c === x), pid: ev.pointerId, ya: false, fin0: sel.t === 'sonido' ? finSonido(P, x) : 0 };
  try { n.setPointerCapture(ev.pointerId); } catch {} ev.preventDefault(); n.focus({ preventScroll: true });
});
const iman = t => { const ps = [0, cur, total(P), ...escenas(P).map(e => e.ini)]; const c = ps.find(p => Math.abs(p - t) * pps < 7); return Math.max(0, c ?? t); };
addEventListener('pointermove', ev => {
  if (!arr || ev.pointerId !== arr.pid) return; const { n, x, t, modo, o, e } = arr, z = $('#tiempo'), dpx = ev.clientX - arr.x0 + z.scrollLeft - arr.s0, d = dpx / pps;
  if (!arr.ya && Math.abs(dpx) < 4) return; arr.ya = true;
  const caja = z.getBoundingClientRect(); if (ev.clientX > caja.right - 30) z.scrollLeft += 12; if (ev.clientX < caja.left + 30) z.scrollLeft -= 12;
  if (t === 'clip') {
    const m = media.get(x.media), esV = m?.tipo === 'video';
    if (modo === 'mover') {
      n.dataset.mov = 1; n.classList.add('mov'); n.style.transform = `translateX(${16 + e.ini * pps + dpx}px)`;
      const c = e.ini + d + e.d / 2, otros = escenas(P).filter(q => q.c !== x); let i = otros.findIndex(q => c < (q.ini + q.fin) / 2); if (i < 0) i = otros.length; arr.pos = i;
      const mk = $('#marca'); mk.hidden = false; mk.style.left = 14 + (otros[i] ? otros[i].ini : otros.length ? otros[otros.length - 1].fin : 0) * pps + 'px'; return;
    }
    const v = velDe(x); if (modo === 'fin') x.out = lim(o.out + d * v, x.in + .3 * v, esV ? m.dur : 300); else if (esV) x.in = lim(o.in + d * v, 0, x.out - .3 * v); else x.out = lim(o.out - d, x.in + .3, 300);
    if (esV && !andando) { const e2 = escenas(P).find(q => q.c === x); cur = modo === 'fin' ? e2.fin - .05 : e2.ini + e2.ov; }
  } else if (modo === 'mover') x.ini = iman(o.ini + d);
  else {
    const f0 = t === 'texto' ? o.ini + o.d : arr.fin0;
    if (modo === 'fin') { x.d = Math.max(.3, iman(f0 + d) - x.ini); if (t === 'sonido') { x.hasta = false; if (!x.bucle) x.d = Math.min(x.d, x.total - x.off); } }
    else { let i = Math.min(iman(o.ini + d), f0 - .3); if (t === 'sonido') { if (!x.bucle) i = Math.max(i, o.ini - o.off); const q = o.off + i - o.ini; x.off = x.bucle ? envolver(x, q) : q; } x.ini = i; x.d = f0 - i; }
  }
  pintarTiempo(); dibujarLuego();
});
function soltar(ev) {
  if (!arr || ev.pointerId !== arr.pid) return; const a = arr; arr = null; delete a.n.dataset.mov; $('#marca').hidden = true;
  if (ev.type === 'pointercancel') { Object.assign(a.x, a.o); return pintar(true); }
  if (a.ya && a.modo === 'mover' && a.t === 'clip') { P.clips.splice(P.clips.indexOf(a.x), 1); P.clips.splice(a.pos, 0, a.x); }
  if (a.ya) cambio();
}
addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar);
$('#items').addEventListener('keydown', ev => { if (ev.key === 'Enter') { const n = ev.target.closest('.it'); if (n) { elegir(n.dataset.t, n.dataset.id); $('#panel').querySelector('input,textarea,select,button')?.focus(); } } });
let bus = false; const buscar = ev => { const r = $('#pista').getBoundingClientRect(); ir((ev.clientX - r.left - 16) / pps); };
$('#regla').addEventListener('pointerdown', ev => { bus = true; $('#regla').setPointerCapture(ev.pointerId); if (andando) pausar(); buscar(ev); });
$('#regla').addEventListener('pointermove', ev => bus && buscar(ev)); for (const k of ['pointerup', 'pointercancel']) $('#regla').addEventListener(k, () => bus = false);
$('#tiempo').addEventListener('click', ev => { if (!ev.target.closest('.it,#regla')) { sel = null; pintar(true); if (ev.target.closest('#pista')) buscar(ev); } });
function zoom(v) { const z = $('#tiempo'), x = cur * pps - z.scrollLeft; pps = v; $('#zoom').value = v; pintarTiempo(); z.scrollLeft = cur * pps - x; cuadro(); }
$('#zoom').addEventListener('input', ev => zoom(+ev.target.value));
$('#tiempo').addEventListener('wheel', ev => { if (ev.ctrlKey) { ev.preventDefault(); zoom(lim(pps * (ev.deltaY < 0 ? 1.15 : .87), 4, 140)); } }, { passive: false });
function elegir(t, id, hoja = false) { sel = t ? { t, id } : null; if (hoja) document.body.classList.add('hoja'); pintar(true); }

// ---------- Acciones ----------
const velocidad = () => P.trD || F_().trD; // duración de las transiciones de este proyecto
const clipNuevo = o => ({ id: nid(), in: 0, out: 5, vol: 1, ajuste: 'llenar', mov: '', filtro: '', tr: P.clips.length ? F_().tr : 'corte', trD: velocidad(), ...o });
function agregarClip(m) {
  const v = m.tipo === 'video', mv = MOVIMIENTOS[1 + P.clips.length % 4][0];
  P.clips.push(clipNuevo({ media: m.id, out: v ? m.dur : 5, mov: v ? '' : mv, ajuste: !v && m.h > m.w ? 'completa' : 'llenar' }));
}
function agregarTexto(tipo, txt, ini, d) {
  const [, , o] = TIPOS[tipo], f = F_(), x = { ...TX, ...f.base, ...o, ...(tipo === 'titulo' ? f.titulo : {}), id: nid(), tipo, ini: ini ?? cur }; if (txt) x.txt = txt; if (d) x.d = d;
  if (tipo === 'creditos' && ini == null) { P.clips.push(clipNuevo({ color: '#000000', out: x.d, tr: P.clips.length ? 'fundido' : 'corte', trD: .8 })); const e = escenas(P).at(-1); x.ini = e.ini + e.ov; e.c.out = x.d + e.ov; }
  P.textos.push(x); return x;
}
function agregarSonido(o, buf) {
  const mus = o.pista === 'musica', hay = P.sonidos.some(s => s.pista === 'musica');
  P.sonidos.push({ id: nid(), ini: mus && !hay ? 0 : cur, d: mus ? Math.max(5, Math.min(30, (total(P) || 30) - (hay ? cur : 0))) : buf.duration, total: buf.duration, off: 0, vol: mus ? .5 : .8, fi: mus ? .5 : 0, fo: mus ? 2 : 0, bucle: mus, hasta: mus && !hay, ...o });
}
async function leerMedio(file) {
  const m = { id: nid(), nombre: file.name || 'Archivo', tipo: '', blob: file, dur: 0, w: 0, h: 0, audio: false, mini: '' }, tp = file.type, ext = m.nombre.split('.').pop().toLowerCase();
  const reducir = (f, w, h) => { const s = Math.max(120 / w, 60 / h), c = document.createElement('canvas'); c.width = 107; c.height = 60; const k = Math.max(107 / w, 60 / h); c.getContext('2d').drawImage(f, (107 - w * k) / 2, (60 - h * k) / 2, w * k, h * k); return c.toDataURL('image/jpeg', .7); };
  if (tp.startsWith('image/')) {
    const b = await createImageBitmap(file), k = Math.min(1, 1920 / Math.max(b.width, b.height)); m.tipo = 'imagen'; m.w = Math.round(b.width * k); m.h = Math.round(b.height * k); m.mini = reducir(b, b.width, b.height);
    if (k < 1 || tp === 'image/svg+xml') { const c = new OffscreenCanvas(m.w, m.h); c.getContext('2d').drawImage(b, 0, 0, m.w, m.h); m.blob = await c.convertToBlob({ type: 'image/webp', quality: .9 }); } return m;
  }
  if (tp.startsWith('audio/') || ['mp3', 'wav', 'm4a', 'ogg', 'opus', 'aac', 'flac'].includes(ext)) { m.tipo = 'audio'; m.audio = true; const b = await new OfflineAudioContext(2, 1, 48000).decodeAudioData(await file.arrayBuffer()); bufs.set(m.id, Promise.resolve(b)); m.dur = b.duration; return m; }
  m.tipo = 'video'; const v = document.createElement('video'), u = URL.createObjectURL(file); v.muted = true; v.preload = 'auto'; v.src = u;
  try {
    await new Promise((s, n) => { v.onloadeddata = s; v.onerror = n; setTimeout(n, 20000); });
    const inp = new Mediabunny.Input({ source: new Mediabunny.BlobSource(file), formats: Mediabunny.ALL_FORMATS });
    try { m.audio = !!(await inp.getPrimaryAudioTrack()); if (!isFinite(v.duration)) m.dur = await inp.computeDuration(); } catch {}
    m.dur ||= v.duration; m.w = v.videoWidth; m.h = v.videoHeight; if (!m.w || !isFinite(m.dur)) throw 0;
    await new Promise(s => { v.onseeked = s; setTimeout(s, 3000); v.currentTime = Math.min(1, m.dur / 3); }); m.mini = reducir(v, m.w, m.h);
  } finally { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(u); } return m;
}
let avisoEspacio = false;
async function registrar(m) {
  media.set(m.id, m); const pid = P.id;
  if (bd) try { await escribir('medios', s => s.put({ ...m, k: pid + '/' + m.id, pid })); } catch { if (!avisoEspacio) { avisoEspacio = true; aviso('Queda poco espacio en este computador. El proyecto no se guardará completo: usa "Guardar copia".', 9000); } }
}
async function importar(files) {
  if (!P) return; let n = 0; const malos = [], pid = P.id;
  for (const f of files) {
    aviso(`Cargando ${f.name}…`, 30000);
    try { const m = await leerMedio(f); if (!P || P.id !== pid) return; await registrar(m); if (m.tipo === 'audio') { agregarSonido({ media: m.id, nombre: m.nombre, pista: m.dur > 20 ? 'musica' : 'efecto' }, { duration: m.dur }); } else agregarClip(m); n++; }
    catch { malos.push(f.name); }
  }
  if (n) { if (!sel && pest === 'sonido' && files.every(f => !/^(video|image)/.test(f.type))) sub = 'propio'; cambio(); } aviso(malos.length ? `Chrome no pudo leer: ${malos.join(', ')}. Prueba con MP4, JPG, PNG o MP3.` : n === 1 ? 'Archivo agregado al final.' : `${n} archivos agregados.`, malos.length ? 9000 : 3000);
}
function dividir() {
  let x = item(), t = sel?.t; if (!x) { const e = escenas(P).find(e => cur > e.ini + .2 && cur < e.fin - .2); if (!e) return aviso('Pon el cursor sobre una escena para dividirla.'); x = e.c; t = 'clip'; }
  const l = lista(t), e = t === 'clip' && escenas(P).find(q => q.c === x), a = e ? e.ini : x.ini, b = e ? e.fin : t === 'texto' ? x.ini + x.d : finSonido(P, x);
  if (cur < a + .2 || cur > b - .2) return aviso('Pon el cursor sobre el elemento elegido, lejos de sus bordes.');
  const y = { ...structuredClone(x), id: nid() }, c = cur - a;
  if (e) { x.out = x.in + c * velDe(x); y.in += c * velDe(x); y.tr = 'corte'; if (y.color || media.get(y.media)?.tipo === 'imagen') { y.out -= y.in; y.in = 0; } }
  else { y.ini = cur; y.d = b - cur; x.d = c; if (t === 'sonido') { x.hasta = false; y.off = x.bucle ? envolver(x, x.off + c) : x.off + c; x.fo = 0; y.fi = 0; } }
  l.splice(l.indexOf(x) + 1, 0, y); sel = { t, id: y.id }; cambio();
}
function duplicar() { const x = item(); if (!x) return aviso('Elige primero un elemento de la línea de tiempo.'); const y = { ...structuredClone(x), id: nid() }, l = lista(sel.t); if (sel.t === 'texto') y.ini += y.d; if (sel.t === 'sonido') { y.d = finSonido(P, x) - x.ini; y.hasta = false; y.ini += y.d; } l.splice(l.indexOf(x) + 1, 0, y); sel.id = y.id; cambio(); }
function borrar() { const x = item(); if (!x) return aviso('Elige primero un elemento de la línea de tiempo.'); const l = lista(sel.t); l.splice(l.indexOf(x), 1); soltarVideo(x.id); sel = null; cur = Math.min(cur, total(P)); document.body.classList.remove('hoja'); cambio(); }

// Voz con micrófono
async function grabar() {
  if (grab) { grab.r.stop(); return; }
  let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch { return aviso('No hay acceso al micrófono. Revisa el permiso en la barra de direcciones de Chrome.', 7000); }
  pausar(); const r = new MediaRecorder(st), ts = [], ini = cur; r.ondataavailable = e => ts.push(e.data);
  r.onstop = async () => {
    st.getTracks().forEach(t => t.stop()); grab = null; pausar();
    try { const m = await leerMedio(new File(ts, 'Voz grabada', { type: 'audio/webm' })); await registrar(m); cur = ini; agregarSonido({ media: m.id, nombre: 'Voz', pista: 'voz', vol: 1 }, { duration: m.dur }); cambio(); aviso('Voz agregada.'); } catch { aviso('No se pudo guardar la grabación. Inténtalo otra vez.'); pintar(true); }
  };
  grab = { r }; r.start(); pintar(true); reproducir();
}

// ---------- Paneles ----------
const PEST = [['guion', 'Guion'], ['medios', 'Medios'], ['textos', 'Textos'], ['sonido', 'Sonido'], ['transiciones', 'Transición']];
$('#tabs').innerHTML = PEST.map(([k, n]) => `<button role="tab" data-p="${k}">${ico(k)}${n}</button>`).join('');
const opts = (l, v) => l.map(([k, n]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${n}</option>`).join('');
const cSel = (k, n, l, x) => `<label class="campo">${n}<select id="c-${k}" data-k="${k}">${opts(l, x[k])}</select></label>`;
const cRan = (k, n, x, a, b, p, u) => `<label class="campo"><span>${n}<output>${valor(x[k], u)}</output></span><input id="c-${k}" type="range" data-k="${k}" data-u="${u}" min="${a}" max="${b}" step="${p}" value="${x[k]}"></label>`;
const cNum = (k, n, v) => `<label class="campo">${n}<input id="c-${k}" type="number" data-k="${k}" min="0" step="0.1" value="${+v.toFixed(2)}"></label>`;
const cChk = (k, n, v) => `<label class="chk"><input id="c-${k}" type="checkbox" data-k="${k}"${v ? ' checked' : ''}>${n}</label>`;
const VELOCIDADES = [['0.3', 'Muy rápida'], ['0.6', 'Rápida'], ['1', 'Normal'], ['1.8', 'Lenta'], ['3', 'Muy lenta']];
const cVel = v => `<div class="grupo"><h3>Velocidad</h3><div class="chips">${botones(VELOCIDADES, String(v), 'vel')}</div>${cRan('trD', 'Duración exacta', { trD: v }, .1, 5, .1, 's')}</div>`;
const valor = (v, u) => u === 'x' ? String(+(+v).toFixed(2)).replace('.', ',') + ' ×' : u === 't' ? (v > 0 ? '+' : '') + v : u === 'px' ? String(+v).replace('.', ',') + ' px' : u === '%' ? Math.round(v * 100) + ' %' : (+v).toFixed(1).replace('.', ',') + ' s';
const botones = (l, v, a) => l.map(([k, n]) => `<button data-a="${a}" data-v="${k}" aria-pressed="${k === v}">${n}</button>`).join('');
const cabeza = n => `<div class="fila" style="justify-content:space-between"><h2>${n}</h2><button class="b" data-a="cerrar">Listo</button></div>`;
function inspector() {
  const x = item();
  if (sel.t === 'clip') {
    const m = media.get(x.media), i = P.clips.indexOf(x), v = m?.tipo === 'video';
    return cabeza(`Escena ${i + 1}`) + (x.media && !m ? '<p class="nota">Falta el archivo de esta escena. Elimínala y vuelve a cargarlo.</p>' : '') +
      `<div class="dos"><button class="b" data-a="antes"${i ? '' : ' disabled'}>Mover antes</button><button class="b" data-a="despues"${i < P.clips.length - 1 ? '' : ' disabled'}>Mover después</button></div>` +
      (v ? `<div class="dos">${cNum('in', 'Empieza en (s)', x.in)}${cNum('out', 'Termina en (s)', x.out)}</div>` : cNum('dur', 'Duración (s)', x.out - x.in)) + (v ? controlesRitmo(x) : '') + (m ? controlesEncuadre(x) : '') +
      (x.color ? `<label class="campo">Color de fondo<input id="c-color" type="color" data-k="color" value="${x.color}"></label>` : cSel('filtro', 'Filtro', FILTROS, x) + cSel('ajuste', 'Encuadre', [['llenar', 'Llenar la pantalla'], ['completa', 'Mostrar completa']], x) + (x.ajuste === 'llenar' ? cSel('mov', 'Movimiento', MOVIMIENTOS, x) : '')) +
      (m?.audio ? cRan('vol', 'Volumen del video', x, 0, 1, .05, '%') : '') +
      (i ? `<div class="grupo"><h3>Transición al entrar</h3><div class="tr">${botones(TRANSICIONES, x.tr, 'tr')}</div></div>` + (x.tr !== 'corte' ? cVel(x.trD) + notaVel(x) + `<button class="b" data-a="verTr">${ico('play')}Ver la transición</button>` : '') : '') +
      (m?.audio ? controlesVoz(x) : '');
  }
  if (sel.t === 'texto') return cabeza((TIPOS[x.tipo] || ['Texto'])[0]) + `<div class="seg">${botones([['texto', 'Texto'], ['estilo', 'Estilo'], ['animacion', 'Animación']], parte, 'parte')}</div>` + (
    parte === 'estilo' ? controlesTexto(x) :
    parte === 'animacion' ? `<div class="grupo"><h3>Entrada</h3><div class="tr">${botones(ENTRADAS, x.ent, 'ent')}</div><button class="b" data-a="verEnt">${ico('play')}Ver la entrada</button></div>` +
      (x.ent !== 'rodar' ? `<div class="grupo"><h3>Salida</h3><div class="tr">${botones(SALIDAS, x.sal, 'sal')}</div><button class="b" data-a="verSal">${ico('play')}Ver la salida</button></div>` + cRan('eD', 'Duración de la animación', x, .1, 3, .1, 's') : '') :
    `<label class="campo">Texto<textarea id="c-txt" data-k="txt" maxlength="1500">${esc(x.txt)}</textarea></label><div class="dos">${cNum('ini', 'Aparece en (s)', x.ini)}${cNum('d', 'Duración (s)', x.d)}</div>` +
      `<div class="dos">${cSel('pos', 'Altura', [['arriba', 'Arriba'], ['centro', 'Centro'], ['abajo', 'Abajo']], x)}${cSel('lado', 'Alineación', [['centro', 'Centro'], ['izquierda', 'Izquierda']], x)}</div>`);
  return cabeza(esc(x.nombre)) + cRan('vol', 'Volumen', x, 0, 1, .05, '%') + cRan('fi', 'Entrada suave', x, 0, 5, .1, 's') + cRan('fo', 'Salida suave', x, 0, 8, .1, 's') + recorteHTML(x) +
    `<div class="dos">${cNum('ini', 'Empieza en (s)', x.ini)}${cNum('d', 'Duración (s)', finSonido(P, x) - x.ini)}</div>` + cChk('bucle', 'Repetir hasta completar la duración', x.bucle) + cChk('hasta', 'Que dure hasta el final del video', x.hasta) + cSel('pista', 'Tipo de sonido', [['musica', 'Música'], ['voz', 'Voz'], ['efecto', 'Efecto']], x) + (x.media ? controlesVoz(x) : '');
}
function notaVel(x) { const e = escenas(P).find(q => q.c === x); return e.ov < x.trD - .05 ? `<p class="nota">Una de las escenas es corta, así que durará ${valor(e.ov, 's')}.</p>` : ''; }
const PANEL = {
  medios() {
    const l = [...media.values()].filter(m => m.tipo !== 'audio');
    return `<h2>Videos e imágenes</h2><button class="b primario" data-a="cargar">${ico('subir')}Cargar archivos</button><p class="nota">También puedes arrastrarlos hasta aquí. Van quedando al final del video. Los audios se suman a la línea de tiempo.</p>` +
      l.map(m => `<div class="medio"><i style="background-image:url(${m.mini})"></i><div><b title="${esc(m.nombre)}">${esc(m.nombre)}</b><small>${m.tipo === 'video' ? fmt(m.dur) : 'Imagen'}</small></div><button class="b" data-a="usar" data-v="${m.id}">Agregar</button><button class="b ico" data-a="quitar" data-v="${m.id}" aria-label="Quitar ${esc(m.nombre)}">${ico('borrar')}</button></div>`).join('') +
      `<button class="op" data-a="fondo"><span><b>Fondo de color</b><small>Una escena lisa para poner textos</small></span>${ico('mas')}</button><p class="nota"><b>${F_().n}:</b> ${F_().consejo}</p>`;
  },
  textos: () => `<h2>Textos</h2><p class="nota">Aparecen donde está el cursor rosado.</p><div class="grupo">${Object.entries(TIPOS).map(([k, [n, d]]) => `<button class="op" data-a="texto" data-v="${k}"><span><b>${n}</b><small>${d}</small></span>${ico('mas')}</button>`).join('')}</div>
    <div class="grupo"><h3>Varias líneas a la vez</h3><p class="nota">Pega un poema o lo que se dice en el video. Cada línea aparecerá después de la anterior.</p><label class="campo">Una línea por texto<textarea id="varias"></textarea></label><div class="dos"><button class="b" data-a="varias" data-v="verso">Como versos</button><button class="b" data-a="varias" data-v="subtitulo">Subtítulos</button></div></div>`,
  sonido() {
    let h = `<h2>Sonido</h2><div class="seg">${botones([['musica', 'Música'], ['efectos', 'Efectos'], ['propio', 'Mi audio']], sub, 'sub')}</div>`;
    if (sub === 'propio') return h + `<button class="b primario" data-a="cargarAudio">${ico('subir')}Subir mi propio audio</button><p class="nota">MP3, WAV, M4A u OGG. También sirven los audios de WhatsApp.</p><button class="b ${grab ? 'rojo' : ''}" data-a="grabar">${ico('mic')}${grab ? 'Detener la grabación' : 'Grabar mi voz'}</button><p class="nota">${grab ? 'Grabando. Mira el video y narra.' : 'La voz se graba desde el cursor rosado. Usa audífonos si puedes.'}</p>` +
      [...media.values()].filter(m => m.tipo === 'audio').map(m => filaSonido({ n: m.nombre, e: fmt(m.dur) }, 'm:' + m.id)).join('') + `<p class="nota">Si usas música de otras personas, revisa que su licencia lo permita y nómbrala en los créditos.</p>` + cChk('baja', 'Bajar la música cuando alguien habla', P.baja) + repHTML();
    return h + `<button class="b linea" data-a="cargarAudio">${ico('subir')}Subir mi propio audio</button>` + panelBiblioteca() + repHTML();
  },
  transiciones: () => `<h2>Transiciones</h2><p class="nota">Elige una para todas las escenas. Para cambiar solo una, tócala en la línea de tiempo.</p>${P.clips.length < 2 ? '<p class="nota">Agrega al menos dos escenas para verlas en movimiento.</p>' : ''}<div class="tr">${botones(TRANSICIONES, iguales('tr'), 'todas')}</div>${cVel(velocidad())}${cChk('abre', 'Comenzar desde negro', P.abre)}${cChk('cierra', 'Terminar en negro', P.cierra)}`,
};
const iguales = k => { const l = P.clips.slice(1).map(c => c[k]); return l.length && l.every(v => v === l[0]) ? l[0] : null; };
let firma = '';
function pintarPanel() {
  const p = $('#panel'), k = sel ? sel.id + (sel.t === 'texto' ? parte : '') : pest + sub, arriba = k === firma ? p.scrollTop : 0, act = p.contains(document.activeElement) && document.activeElement, foco = act && (act.id ? '#' + act.id : act.dataset.a ? `[data-a="${act.dataset.a}"][data-v="${CSS.escape(act.dataset.v || '')}"]` : act.dataset.asa ? `[data-asa=${act.dataset.asa}]` : ''), borr = $('#varias')?.value; firma = k; pararMuestra(); previa = null; if (corte && sel?.id !== corte) cerrarCorte();
  p.innerHTML = sel ? inspector() : PANEL[pest](); p.scrollTop = arriba; if (borr && $('#varias')) $('#varias').value = borr; if (foco) p.querySelector(foco)?.focus({ preventScroll: true }); pintarRep(); vestirRecorte(); vestirDisenos();
  $$('#tabs button').forEach(b => b.setAttribute('aria-selected', !sel && b.dataset.p === pest));
}
function pintar(panel) {
  pintarTiempo(); if (panel) pintarPanel(); cuadro();
  $('[data-a=deshacer]').disabled = hi <= 0; $('[data-a=rehacer]').disabled = hi >= hist.length - 1; $('[data-a=editar]').disabled = !sel;
  $('#vacio').innerHTML = P.clips.length || P.textos.length ? '' : `<h2>Carga tus <em>videos</em></h2><p>Arrastra videos o imágenes hasta aquí, o elígelos en tu equipo.</p><button class="b primario" data-a="cargar">${ico('subir')}Cargar archivos</button>`;
}
$('#panel').addEventListener('input', ev => {
  const c = ev.target, k = c.dataset.k; if (!k) return; let x = sel ? item() : P, v = c.type === 'checkbox' ? c.checked : c.type === 'range' ? +c.value : c.value;
  if (c.type === 'number') {
    v = parseFloat(c.value); if (!isFinite(v)) return; const m = media.get(x.media);
    if (k === 'dur') { x.out = x.in + lim(v, .3, 300); } else if (k === 'in') x.in = lim(v, 0, x.out - .3 * velDe(x)); else if (k === 'out') x.out = lim(v, x.in + .3 * velDe(x), m.dur);
    else if (k === 'ta') ponTramo(x, v, Math.max(tramoDe(x)[1], v)); else if (k === 'tb') ponTramo(x, tramoDe(x)[0], v);
    else if (k === 'd') { x.d = lim(v, .3, 300); if (sel.t === 'sonido') { x.hasta = false; if (!x.bucle) x.d = Math.min(x.d, x.total - x.off); } } else x[k] = Math.max(0, v);
  } else if (k === 'zm' || k === 'rx' || k === 'ry') cambiarEncuadre(x, k, v);
  else if (k === 'vel') { ponRitmo(x, v); v = velDe(x); }
  else if (k === 'bucle') alternarBucle(x, v);
  else if (k === 'tam') { if (v === 'medida') x.px = tamPx(x); else { x.tam = v; delete x.px; } }
  else {
    if (k === 'hasta') { if (!v) x.d = finSonido(P, x) - x.ini; else if (x.total - x.off < total(P) - x.ini) alternarBucle(x, true); }
    x[k] = v; if (k === 'trD' && !sel) P.clips.forEach(c => c.trD = v);
  }
  if (c.type === 'range') c.parentNode.querySelector('output').textContent = valor(v, c.dataset.u);
  if (['ent', 'sal', 'eD'].includes(k) && !andando) { cur = x.ini + Math.min(x.d / 2, x.ent === 'rodar' ? x.d / 2 : x.eD + .1); } else if (sel?.t === 'texto' && !['ini', 'd'].includes(k)) verTexto(x); if (sel?.t === 'sonido') pintarTramo();
  pintarTiempo(); dibujarLuego();
});
$('#panel').addEventListener('change', ev => { const k = ev.target.dataset.k; if (!k) return; cambio(k !== 'txt'); if (k === 'eD') verEntrada(); if (k === 'dI' || k === 'dC') verDiseno(); if (k === 'trD') verTransicion(sel ? P.clips.indexOf(item()) : cercana()); if (k === 'vT') oirVoz(); if (k === 'vel') verRitmo(); });

const verTexto = x => { if (!andando && (cur < x.ini || cur >= x.ini + x.d)) cur = x.ini + x.d / 2; }; // los cambios de estilo se ven al instante
const ACC = {
  deshacer: () => historia(-1), rehacer: () => historia(1), inicio: () => ir(0), play: () => grab ? grabar() : andando ? pausar() : reproducir(), dividir, duplicar, borrar, grabar,
  editar: () => elegir(sel.t, sel.id, true), cerrar() { sel = null; document.body.classList.remove('hoja'); pintar(true); },
  cargar: () => $('#f-medios').click(), cargarAudio: () => $('#f-audio').click(), usar(v) { agregarClip(media.get(v)); cambio(); },
  async quitar(v) { if (P.clips.some(c => c.media === v)) return aviso('Ese archivo está en uso. Elimina antes sus escenas.'); media.delete(v); if (bd) await escribir('medios', s => s.delete(P.id + '/' + v)).catch(() => {}); hist = [estado()]; hi = 0; pintar(true); },
  fondo() { const c = clipNuevo({ color: '#5f258e' }); P.clips.push(c); sel = { t: 'clip', id: c.id }; cambio(); ir(escenas(P).at(-1).ini + 1); },
  texto(v) { const x = agregarTexto(v); sel = { t: 'texto', id: x.id }; parte = 'texto'; cur = Math.min(x.ini + Math.min(x.d / 2, 2), Math.max(x.ini, total(P) - .05)); cambio(); const c = $('#c-txt'); if (c && matchMedia('(pointer:fine)').matches) { c.focus(); c.select(); } },
  varias(v) { const l = $('#varias').value.split('\n').map(s => s.trim()).filter(Boolean); if (!l.length) return aviso('Escribe o pega primero las líneas.'); const T = total(P) - cur, d = P.clips.length && T > l.length ? Math.min(6, T / l.length) : 4; l.forEach((s, i) => agregarTexto(v, s, cur + i * d, d)); $('#varias').value = ''; cambio(); aviso(`${l.length} textos agregados. Ajusta sus tiempos en la línea lila.`); },
  sub(v) { sub = v; cat = ''; pintarPanel(); }, probar(v) { probar(v.startsWith('m:') ? { media: v.slice(2) } : { lib: v }); },
  repro: () => rep && ACC.probar(rep.k), tramo: () => oirTramo(), entero() { const x = item(); ponTramo(x, 0, x.total); cambio(); }, licencias: () => mostrar(LICENCIAS()),
  cat(v) { cat = v; $$('.chips button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); $('#lista-s').innerHTML = listaSonidos(); },
  fuente(v) { const x = item(); x.fuente = v; verTexto(x); cambio(); },
  parte(v) { parte = v; pintarPanel(); }, dis(v) { const x = item(); x.dis = v; delete x.dC; delete x.dI; verTexto(x); cambio(); verDiseno(); },
  ent(v) { const x = item(); x.ent = v; verTexto(x); cambio(); verEntrada(); }, sal(v) { const x = item(); x.sal = v; verTexto(x); cambio(); verSalida(); }, verEnt: () => verEntrada(), verSal: () => verSalida(), verTr: () => verTransicion(P.clips.indexOf(item())),
  vel(v) { const x = item(); if (x) x.trD = +v; else { P.trD = +v; P.clips.forEach(c => c.trD = +v); } cambio(); verTransicion(x ? P.clips.indexOf(x) : cercana()); },
  voz(v) { const x = item(); x.voz = v; x.vT = VOCES.find(q => q[0] === v)[2]; cambio(); oirVoz(); }, oirVoz: () => oirVoz(),
  ritmo(v) { ponRitmo(item(), +v); cambio(); verRitmo(); }, verRitmo: () => verRitmo(),
  corte() { const x = item(); if (corte || !x) { cerrarCorte(); pintar(true); } else abrirCorte(x); }, sinCorte() { delete item().rc; cambio(); },
  alterna(v) { const x = item(); x[v] = !(v === 'negrita' ? esNegrita : esCursiva)(x); verTexto(x); cambio(); },
  async sonar(v, b) {
    pararMuestra(); b.disabled = true; try {
      if (v.startsWith('m:')) { const m = media.get(v.slice(2)); agregarSonido({ media: m.id, nombre: m.nombre, pista: m.nombre === 'Voz grabada' ? 'voz' : m.dur > 20 ? 'musica' : 'efecto' }, { duration: m.dur }); }
      else { const s = enBiblioteca(v), buf = await sonidoBiblioteca(v); agregarSonido({ lib: v, nombre: s.n, pista: s.tipo === 'musica' ? 'musica' : 'efecto', ...(s.bucle ? { bucle: true, d: 10, fi: 1, fo: 1.5, vol: .5 } : {}) }, buf); }
      cambio(); aviso('Sonido agregado. Tócalo en la línea de tiempo para recortarlo.', 3000);
    } catch { aviso('No se pudo leer ese sonido.'); } finally { b.disabled = false; }
  },
  tr(v) { const x = item(); x.tr = v; if (v !== 'corte') { const e = escenas(P).find(e => e.c === x); if (!andando) cur = e.ini + e.ov / 2; } cambio(); verTransicion(P.clips.indexOf(x)); },
  todas(v) { P.clips.forEach((c, i) => { if (i) { c.tr = v; c.trD = velocidad(); } }); cambio(); verTransicion(cercana()); aviso('Transición aplicada a todas las escenas.', 2500); },
  color(v) { const x = item(); x.color = v; if (sel.t === 'texto') verTexto(x); cambio(); }, antes: () => mover(-1), despues: () => mover(1),
};
function mover(d) { const x = item(), i = P.clips.indexOf(x); P.clips.splice(i, 1); P.clips.splice(i + d, 0, x); cambio(); }
$('#editor').addEventListener('click', ev => {
  const t = ev.target.closest('[data-p]'); if (t) { const igual = document.body.classList.contains('hoja') && !sel && pest === t.dataset.p; pest = t.dataset.p; sel = null; document.body.classList.toggle('hoja', !igual); return pintar(true); }
  const b = ev.target.closest('[data-a]'); if (b && !b.disabled) return ACC[b.dataset.a]?.(b.dataset.v, b);
  if (ev.target.closest('#escenario') && !corte) document.body.classList.remove('hoja');
});
$('#f-medios').onchange = $('#f-audio').onchange = ev => { const f = [...ev.target.files]; ev.target.value = ''; importar(f); };
for (const k of ['dragover', 'dragleave', 'drop']) addEventListener(k, ev => { if (!ev.dataTransfer?.types.includes('Files')) return; ev.preventDefault(); document.body.classList.toggle('soltar', k === 'dragover' && !!P); if (k === 'drop' && P) importar([...ev.dataTransfer.files]); });
addEventListener('keydown', ev => {
  if (!P || $('#dlg').open) return; const k = ev.key.toLowerCase(), en = ev.target.closest?.('input:not([type=range],[type=checkbox]),textarea,select');
  if (en) return;
  if (ev.ctrlKey || ev.metaKey) { if (k === 'z') { ev.preventDefault(); historia(ev.shiftKey ? 1 : -1); } else if (k === 'y') { ev.preventDefault(); historia(1); } else if (k === 's') { ev.preventDefault(); $('#b-copia').click(); } return; }
  if (k === ' ' && !(ev.target.matches('button') && !ev.target.closest('#transporte'))) { ev.preventDefault(); ACC.play(); }
  else if (k === 's') dividir(); else if (k === 'd') duplicar(); else if (k === 'delete' || k === 'backspace') borrar(); else if (k === 'escape') corte ? ACC.corte() : ACC.cerrar();
  else if (k === 'arrowleft' && !ev.target.matches('input')) { ev.preventDefault(); ir(cur - (ev.shiftKey ? 1 : 1 / FPS)); } else if (k === 'arrowright' && !ev.target.matches('input')) { ev.preventDefault(); ir(cur + (ev.shiftKey ? 1 : 1 / FPS)); }
});
addEventListener('keyup', ev => { if (ev.key === ' ' && ev.target.closest?.('#transporte')) ev.preventDefault(); });

// ---------- Proyectos ----------
const nuevo = (formato, nombre) => ({ v: 1, id: nid(), nombre: nombre || FORMATOS[formato].n + ' sin título', formato, etapa: 'Guion', notas: '', clips: [], textos: [], sonidos: [], baja: true, abre: false, cierra: formato !== 'videoblog', fecha: Date.now() });
function entrar(p, ms) {
  P = p; media = new Map(ms.map(m => [m.id, m])); sel = null; pest = 'medios'; sub = 'musica'; cur = 0; hist = [estado()]; hi = 0; avisoEspacio = false; rep = null; busca = cat = ''; imgs.clear(); bufs.clear(); cacheVoz.clear(); previa = null; cerrarCorte();
  $('#inicio').hidden = true; $('#editor').hidden = false; $('#nombre').value = P.nombre; $('#formato').value = P.formato; $('#guardado').textContent = bd ? '' : 'Aquí no se guarda solo. Usa "Guardar copia".';
  const T = total(P); pps = T ? lim(($('#tiempo').clientWidth - 60) / T, 8, 60) : 40; $('#zoom').value = pps; $('#tiempo').scrollLeft = 0; botonPlay(); pintar(true); navigator.storage?.persist?.().catch(() => {});
}
async function salir() { if (grab) grab.r.stop(); pausar(); pararMuestra(); await guardar(); for (const id of [...vids.keys()]) soltarVideo(id); urls.forEach(u => URL.revokeObjectURL(u)); urls.clear(); P = null; scrollTo(0, 0); document.body.classList.remove('hoja'); $('#editor').hidden = true; $('#inicio').hidden = false; pintarInicio(); }
async function abrir(id) { const p = await pedir(almacen('proyectos').get(id)), ms = await pedir(almacen('medios').index('pid').getAll(id)); if (p) entrar(p, ms); }
const ETAPAS = ['Guion', 'Grabación', 'Edición', 'Finalizado'];
const PLANTILLAS = {
  documental: ['Una historia real contada con entrevistas y observación.', 'Tema y enfoque:\nPersonas a entrevistar:\nPlanos de apoyo:\nFuentes:'],
  videoblog: ['Una experiencia u opinión contada en primera persona.', 'Tema:\nGancho de los primeros 5 segundos:\nIdeas en orden:\nCierre:'],
  exposicion: ['Un tema explicado con pocas ideas y buenas imágenes.', 'Pregunta o tema:\nTres ideas clave:\nImágenes de apoyo:\nFuentes:'],
  videopoema: ['Un poema que se cuenta con imagen, ritmo y sonido.', 'Versos:\nImágenes que sugieren:\nSonido y montaje:'],
};
const GUIA = [
  ['Escribe el guion', 'Resume tu historia en una frase. Luego divide la acción en escenas y decide qué debe verse y oírse en cada una, en la pestaña Guion.'],
  ['Prepara la grabación', 'Haz una lista de planos, elige las locaciones y prueba la luz y el sonido antes de grabar.'],
  ['Da forma a la edición', 'Ordena los clips, ajusta el ritmo y revisa el audio y los subtítulos antes de compartir tu video.'],
  ['Revisa, descarga y respalda', 'Pasa la lista de revisión de la pestaña Guion y corrige lo que falte. Luego baja el video terminado. Si vas a seguir en otro computador, usa "Guardar copia" y ábrela allá.'],
];
const dosCifras = n => String(n).padStart(2, '0');
const tarjeta = (k, n, t, sub, ab, extra = '') => `<article class="tarjeta">${ab[0]}<span class="mini">${miniatura(k)}<span class="num">P / ${n}</span></span><span class="pie"><span><b>${esc(t)}</b><small><span>${FORMATOS[k].n}</span>${sub}</small></span><span class="ir">${ico('salir')}</span></span>${ab[1]}${extra}</article>`;
async function pintarInicio() {
  const ps = bd ? (await pedir(almacen('proyectos').getAll())).filter(p => FORMATOS[p.formato]).sort((a, b) => b.fecha - a.fecha) : [];
  $('#cuenta').textContent = `${dosCifras(ps.length)} ${ps.length === 1 ? 'PROYECTO' : 'PROYECTOS'}`;
  $('#proyectos').innerHTML = ps.map((p, i) => { const e = ETAPAS.includes(p.etapa) ? p.etapa : 'Edición'; return tarjeta(p.formato, dosCifras(i + 1), p.nombre || 'Sin título', `<i${e === 'Finalizado' ? ' class="fin"' : ''}>${e}</i><i>${fmt(total(p))}</i>`, [`<button data-abrir="${p.id}" aria-label="Abrir ${esc(p.nombre)}">`, '</button>'], `<button class="b ficha" data-ficha="${p.id}" aria-label="Ficha de ${esc(p.nombre)}" title="Ficha, notas y opciones">${ico('guion')}</button>`); }).join('') ||
    (bd ? tarjeta('videopoema', '00', 'Fuera de órbita', '<i>Proyecto de muestra</i>', ['<button data-muestra aria-label="Abrir el proyecto de muestra">', '</button>']) + `<article class="tarjeta nueva"><button data-v="nuevo"><span class="ir">${ico('mas')}</span>Aquí aparecerá tu primer proyecto</button></article>`
      : '<p class="vacia">Este navegador no permite guardar proyectos. Usa "Guardar copia" antes de cerrar.</p>');
}
const cab = (t, x = true) => `<div class="cab"><div><span>${ico('orbita')}Nebulosa Studio</span><h2 id="d-t" tabindex="-1" autofocus>${t}</h2></div>${x ? `<button class="b ico" data-cierra aria-label="Cerrar">${ico('cerrar')}</button>` : ''}</div>`;
const cFormato = v => `<label class="campo">Formato<select name="formato">${opts(Object.entries(FORMATOS).map(([k, f]) => [k, `${f.n} (máximo ${f.max / 60} min)`]), v)}</select></label>`;
const cTitulo = v => `<label class="campo">Título<input name="titulo" required maxlength="75" autocomplete="off" placeholder="Mi próximo video" value="${esc(v)}"></label>`;
const cNotas = v => `<label class="campo">Notas de producción<textarea name="notas" rows="4" maxlength="8000" placeholder="Escribe aquí tu idea, guion o lista de planos…">${esc(v)}</textarea></label>`;
const nota = t => `<p class="nota-i">${ico('libro')}<span>${t}</span></p>`;
function mostrar(h) { dlg.innerHTML = h; if (!dlg.open) dlg.showModal(); }
const alEnviar = f => { $('#dlg form').onsubmit = ev => { ev.preventDefault(); const d = Object.fromEntries(new FormData(ev.target)); d.titulo = d.titulo.trim(); if (!d.titulo) { ev.target.titulo.value = ''; ev.target.titulo.reportValidity(); return; } f(d); }; };
const VENTANA = {
  nuevo(k) {
    mostrar(`${cab('Nuevo proyecto')}<form>${cTitulo('')}${cFormato(k || 'documental')}${cNotas(k ? PLANTILLAS[k][1] : '')}${nota('Tus videos no se suben a internet. El proyecto se guarda solo en este computador.')}<div class="fila derecha"><button class="b primario">Crear proyecto ${ico('derecha')}</button></div></form>`);
    dlg.querySelector('[name=titulo]').focus();
    alEnviar(d => { dlg.close(); entrar({ ...nuevo(d.formato, d.titulo), notas: d.notas }, []); guardarLuego(); });
  },
  plantillas: () => mostrar(`${cab('Plantillas de video')}<p>Elige un punto de partida para tu próximo video.</p><div class="grupo">${Object.entries(PLANTILLAS).map(([k, [d]]) => `<button class="op" data-plantilla="${k}"><span><b>${FORMATOS[k].n}</b><small>${d} Hasta ${FORMATOS[k].max / 60} minutos.</small></span>${ico('derecha')}</button>`).join('')}</div>`),
  guia: () => mostrar(`${cab('Guía de producción')}<ol class="pasos">${GUIA.map(([t, d], i) => `<li><span>${dosCifras(i + 1)}</span><div><h3>${t}</h3><p>${d}</p></div></li>`).join('')}</ol>`),
};
function ficha(p, guardarF, borrarF) {
  mostrar(`${cab('Tu proyecto')}<form>${cTitulo(p.nombre)}<div class="dos">${cFormato(p.formato)}<label class="campo">Etapa<select name="etapa">${opts(ETAPAS.map(e => [e, e]), p.etapa || 'Edición')}</select></label></div>${cNotas(p.notas || '')}<div class="fila derecha">${borrarF ? `<button type="button" class="b linea aparte" id="d-borrar">${ico('borrar')}Eliminar</button>` : ''}<button class="b primario">Guardar cambios ${ico('derecha')}</button></div></form>`);
  alEnviar(d => { dlg.close(); guardarF({ nombre: d.titulo, formato: d.formato, etapa: d.etapa, notas: d.notas }); }); if (borrarF) $('#d-borrar').onclick = borrarF;
}
async function fichaInicio(id) {
  const p = await pedir(almacen('proyectos').get(id)); if (!p) return;
  ficha(p, async d => { await escribir('proyectos', s => s.put({ ...p, ...d })); pintarInicio(); },
    () => confirmar('¿Eliminar este proyecto?', 'Se borrará de este computador con sus videos. No se puede recuperar.', 'Eliminar', async () => { await borrarProyecto(id); pintarInicio(); }));
}
$$('[data-i]').forEach(e => e.innerHTML = ico(e.dataset.i)); $('#nebula').innerHTML = nebulosa(); $('#chapa').insertAdjacentHTML('afterbegin', destelloSVG()); $('#lema').insertAdjacentHTML('afterbegin', destelloSVG());
$('#formato').innerHTML = opts(Object.entries(FORMATOS).map(([k, f]) => [k, f.n]));
$('#galeria').innerHTML = GALERIA.filter(v => /^https:\/\//.test(v.enlace) && FORMATOS[v.formato]).map((v, i) => tarjeta(v.formato, dosCifras(i + 1), v.titulo, '<i>Ver video</i>', [`<a href="${esc(v.enlace)}" target="_blank" rel="noopener">`, '</a>']).replace('P / ', 'E / ')).join('') || '<p class="vacia">Aquí aparecerán los videos de otros cursos que elija tu docente.</p>';
$('#inicio').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.v) VENTANA[d.v](); if (d.abrir) abrir(d.abrir); if (d.ficha) fichaInicio(d.ficha); if ('muestra' in d) $('#b-muestra').click();
});
$('#b-guion').onclick = () => { if (andando) pausar(); ficha(P, d => { Object.assign(P, d); $('#nombre').value = P.nombre; $('#formato').value = P.formato; cambio(); aviso('Ficha guardada.', 2000); }); };
$('#b-inicio').onclick = salir; $('#nombre').oninput = ev => { P.nombre = ev.target.value; guardarLuego(); }; $('#nombre').onchange = () => cambio(false);
$('#formato').onchange = ev => { P.formato = ev.target.value; cambio(); aviso(`${F_().n}: máximo ${F_().max / 60} minutos. ${F_().consejo}`, 6000); };
$('#b-abrir').onclick = () => $('#f-copia').click();

// Copia del proyecto: un encabezado con los datos y, a continuación, los archivos originales
function empaquetar() {
  const ms = [...media.values()], j = new TextEncoder().encode(JSON.stringify({ p: P, m: ms.map(({ blob, ...m }) => ({ ...m, peso: blob.size, mime: blob.type })) }));
  return new Blob(['MOVIOLA1', new Uint32Array([j.length]), j, ...ms.map(m => m.blob)], { type: 'application/octet-stream' });
}
async function desempaquetar(f) {
  if (await f.slice(0, 8).text() !== 'MOVIOLA1') throw 0; const n = new Uint32Array(await f.slice(8, 12).arrayBuffer())[0], { p, m } = JSON.parse(await f.slice(12, 12 + n).text()); let o = 12 + n;
  if (!FORMATOS[p.formato] || !Array.isArray(p.clips)) throw 0;
  const color = c => /^#[0-9a-f]{6}$/i.test(c) ? c : '#000000', id = x => { if (!/^[\w-]{1,40}$/.test(x)) throw 0; }; // la copia puede venir de otra persona: se revisa
  id(p.id); p.nombre = String(p.nombre ?? ''); p.notas = String(p.notas ?? '').slice(0, 8000); m.forEach(x => { id(x.id); if (!/^(data:image\/jpeg;base64,[\w+/=]*)?$/.test(x.mini)) x.mini = ''; }); p.clips.forEach(c => { id(c.id); if (c.color) c.color = color(c.color); }); p.textos.forEach(x => { id(x.id); x.color = color(x.color); });
  p.sonidos.forEach(x => { id(x.id); if (!x.lib) return; if (!enBiblioteca(x.lib)) throw 0; });
  for (const l of [p.clips, p.textos, p.sonidos]) for (const x of l) for (const k of ['in', 'out', 'ini', 'd', 'off', 'total', 'vol', 'fi', 'fo', 'eD', 'trD']) if (k in x) x[k] = +x[k] || 0;
  for (const x of p.textos) { // estilos de letra
    if (!TIPOGRAFIAS.some(t => t.f === x.fuente)) x.fuente = 'Archivo'; for (const k of ['cC', 'sC']) if (k in x) x[k] = color(x[k]); for (const k of ['negrita', 'cursiva', 'som']) if (k in x) x[k] = x[k] === true;
    if (x.dis && !Object.hasOwn(DISENOS, x.dis)) x.dis = ''; if (x.dC != null) x.dC = color(x.dC); if ('dI' in x) x.dI = lim(+x.dI || 0);
    for (const [k, a, b] of [['px', 20, 220], ['cG', 0, 16], ['sB', 0, 40], ['sD', 0, 30]]) if (k in x) x[k] = lim(+x[k] || 0, a, b);
  }
  limpiarGuion(p);
  for (const c of p.clips) { // velocidad y recorte
    if ('vel' in c) { c.vel = lim(+c.vel || 1, .25, 4); if (c.vel === 1) delete c.vel; }
    if (c.rc) { const [w, h] = [c.rc.w, c.rc.h].map(v => lim(+v || 1, .02, 1)); c.rc = { x: lim(+c.rc.x || 0, 0, 1 - w), y: lim(+c.rc.y || 0, 0, 1 - h), w, h }; } else delete c.rc;
  }
  if ('trD' in p) p.trD = lim(+p.trD || 1, .1, 5); for (const x of [...p.clips, ...p.sonidos]) { if (x.voz && !VOCES.some(v => v[0] === x.voz)) x.voz = ''; if ('vT' in x) x.vT = lim(Math.round(+x.vT || 0), -12, 12); }
  for (const x of p.sonidos) if ('ri' in x || 'rf' in x) { x.ri = lim(+x.ri || 0, 0, x.total); x.rf = lim(+x.rf || 0, 0, x.total); if (!(x.rf - x.ri > .01)) { delete x.ri; delete x.rf; } }
  return [p, m.map(({ peso, mime, ...x }) => { const blob = f.slice(o, o + peso, mime); o += peso; return { ...x, blob }; })];
}
$('#f-copia').onchange = async ev => {
  const f = ev.target.files[0]; ev.target.value = ''; if (!f) return;
  try { const [p, ms] = await desempaquetar(f); p.id = nid(); entrar(p, []); for (const m of ms) await registrar(m); guardarLuego(); pintar(true); aviso('Copia abierta.'); } catch { aviso('Ese archivo no es una copia de Nebulosa Studio o está dañado.', 6000); }
};
const limpio = s => (s.trim().replace(/[\\/:*?"<>|]+/g, '-') || 'video').slice(0, 80);
async function descargar(blob, nombre) {
  if (window.claude?.use) { const d = await claude.use('downloads').catch(() => null); if (!d) { aviso('Esta vista no permite descargar. Abre el archivo nebulosa-studio.html en Chrome.', 9000); return false; } try { await d.save({ filename: nombre, data: blob }); return true; } catch { aviso('La descarga se canceló.'); return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return true;
}
$('#b-copia').onclick = async () => { if (await descargar(empaquetar(), limpio(P.nombre) + '.nebulosa')) aviso('Copia descargada. En cualquier computador, ábrela desde el inicio con "Abrir una copia".', 6000); };

function confirmar(t, m, si, f) { dlg.innerHTML = `${cab(t)}<p>${m}</p><div class="fila"><button class="b rojo" id="d-si">${si}</button><button class="b" id="d-no">Cancelar</button></div>`; if (!dlg.open) dlg.showModal(); $('#d-no').onclick = () => dlg.close(); $('#d-si').onclick = () => { dlg.close(); f(); }; }
let exp = null; dlg.addEventListener('cancel', ev => { if (exp) ev.preventDefault(); }); dlg.addEventListener('click', ev => { if (ev.target.closest('[data-cierra]')) dlg.close(); const b = ev.target.closest('[data-plantilla]'); if (b) VENTANA.nuevo(b.dataset.plantilla); });
$('#b-exportar').onclick = () => {
  const T = total(P), max = F_().max; if (!T) return aviso('Agrega al menos una escena o un texto.'); if (T > max + .05) return aviso(`El video dura ${fmt(T)} y el máximo para ${F_().n.toLowerCase()} es ${fmt(max)}. Acorta ${Math.ceil(T - max)} segundos.`, 8000);
  pausar(); dlg.innerHTML = `${cab('Descargar video')}<p>Dura ${fmt(T)}. Puede tardar varios minutos: deja esta pestaña abierta.</p>${resumenRevision()}<label class="campo">Calidad<select id="d-cal"><option value="1">Alta (720p)</option><option value="0.667">Liviana (480p), para equipos lentos</option></select></label><div class="fila"><button class="b primario" id="d-ok">Crear video</button><button class="b" id="d-no">Cancelar</button></div>`;
  dlg.showModal(); $('#d-rev').onclick = abrirRevision; $('#d-no').onclick = () => dlg.close(); $('#d-ok').onclick = () => crear(+$('#d-cal').value);
};
async function crear(escala) {
  const e = exp = { parar: false }, t0 = Date.now(), p = structuredClone(P);
  dlg.innerHTML = `${cab('Creando el video', false)}<progress id="d-p" max="1" value="0" aria-labelledby="d-t"></progress><p id="d-m">Preparando</p><button class="b" id="d-x">Cancelar</button>`; $('#d-x').onclick = () => { e.parar = true; $('#d-m').textContent = 'Cancelando'; };
  try {
    await cargarFuentes(); const r = await exportar(p, media, bufferDe, imagenDe, { escala, parar: () => e.parar, avance(q, m) { $('#d-p').value = q; const s = (Date.now() - t0) / 1000; $('#d-m').textContent = q > .04 && q < 1 ? `${Math.round(q * 100)} %. Falta cerca de ${fmt(s / q - s)}` : m; } });
    exp = null; if (!r) return dlg.close(); const n = limpio(p.nombre) + '.' + r.ext, u = URL.createObjectURL(r.blob);
    dlg.innerHTML = `${cab('Tu video está listo')}<video src="${u}" controls playsinline style="width:100%;border-radius:10px;background:#000"></video><p>${(r.blob.size / 1048576).toFixed(1).replace('.', ',')} MB, formato ${r.ext.toUpperCase()}.</p><div class="fila"><button class="b primario" id="d-g">${ico('bajar')}Descargar</button><button class="b" id="d-no">Cerrar</button></div>`;
    dlg.onclose = () => { URL.revokeObjectURL(u); dlg.onclose = null; dlg.innerHTML = ''; }; $('#d-no').onclick = () => dlg.close(); $('#d-g').onclick = () => descargar(r.blob, n);
  } catch (err) { console.error(err); exp = null; dlg.innerHTML = `${cab('No se pudo crear el video')}<p>${esc(err?.message || 'Ocurrió un error')}. Tu proyecto sigue guardado. Prueba con la calidad liviana o quita la última escena agregada.</p><button class="b" id="d-no">Cerrar</button>`; $('#d-no').onclick = () => dlg.close(); }
}

// ---------- Proyecto de muestra ----------
async function svgAImagen(k) { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(miniatura(k, false).replace('<svg', '<svg width="1280" height="720"')); await i.decode(); const c = document.createElement('canvas'); c.width = 1280; c.height = 720; c.getContext('2d').drawImage(i, 0, 0); return new Promise(r => c.toBlob(r, 'image/png')); }
$('#b-muestra').onclick = async () => {
  entrar(nuevo('videopoema', 'Fuera de órbita (muestra)'), []);
  for (const k of ['videopoema', 'documental']) { const m = await leerMedio(new File([await svgAImagen(k)], FORMATOS[k].n + ' (dibujo)', { type: 'image/png' })); await registrar(m); agregarClip(m); P.clips.at(-1).out = 9; }
  agregarTexto('titulo', 'Fuera de órbita\nUn videopoema', .5, 4); Object.assign(P.textos[0], { pos: 'arriba', lado: 'izquierda' }); ['Un planeta se enciende', 'en el borde de la noche.', 'Acá abajo, la arena', 'también aprende a girar.'].forEach((s, i) => agregarTexto('verso', s, [4.8, 8, 10.6, 13][i], [3, 2.6, 2.4, 3][i]).pos = 'arriba');
  agregarTexto('creditos', 'Texto e imágenes\nProyecto de muestra\n\nMúsica\nBiblioteca de Nebulosa Studio').tam = 'mediano';
  agregarSonido({ lib: 'niebla', nombre: 'Niebla', pista: 'musica' }, await sonidoBiblioteca('niebla')); agregarSonido({ lib: 'fx-mar', nombre: 'Mar', pista: 'efecto', bucle: true, ini: 0, d: 10, fi: 1, fo: 2, vol: .35 }, await sonidoBiblioteca('fx-mar'));
  cur = 2.5; cambio(); hist = [estado()]; hi = 0; zoom(lim(($('#tiempo').clientWidth - 60) / total(P), 8, 60)); $('#tiempo').scrollLeft = 0; pintar(true);
};
$$('#transporte .ico').forEach(b => b.innerHTML = ico(b.dataset.a));
cargarFuentes().then(dibujarLuego);
abrirBD().then(pintarInicio);

// ---------- Destello al hacer clic, como en el diseño ----------
let estela = { hasta: 0, ult: 0 };
function chispa(x, y, t) { const e = document.createElement('span'); e.className = 'chispa'; e.setAttribute('aria-hidden', 'true'); e.style.cssText = `left:${x}px;top:${y}px;width:${t}px`; e.innerHTML = destelloSVG() + destelloSVG(); (dlg.open ? dlg : document.body).append(e); setTimeout(() => e.remove(), 550); }
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
addEventListener('click', ev => { if (!ev.detail || quieto.matches || !ev.target.closest?.('button, a, select')) return; const { clientX: x, clientY: y } = ev; setTimeout(() => chispa(x, y, 33)); estela = { hasta: performance.now() + 250, ult: performance.now() }; }, true);
addEventListener('pointermove', ev => { const t = performance.now(); if (ev.pointerType !== 'mouse' || t > estela.hasta || t - estela.ult < 35) return; estela.ult = t; chispa(ev.clientX, ev.clientY, 13); });
