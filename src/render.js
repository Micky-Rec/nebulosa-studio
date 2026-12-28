// Dibuja un instante del video. La vista previa y la exportación usan el mismo código.
const W = 1280, H = 720, FPS = 30;
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sale = x => 1 - (1 - x) ** 3;
const suave = x => x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;

const TRANSICIONES = [
  ['corte', 'Corte directo'], ['fundido', 'Fundido'], ['negro', 'Fundido a negro'], ['destello', 'Destello blanco'],
  ['deslizar', 'Deslizar'], ['subir', 'Subir'], ['barrido', 'Barrido'], ['circulo', 'Círculo'], ['zoom', 'Acercar'], ['desenfoque', 'Desenfoque'],
];
const ENTRADAS = [['ninguna', 'Sin animación'], ['aparecer', 'Aparecer'], ['subir', 'Deslizar hacia arriba'], ['lado', 'Deslizar desde el lado'],
  ['maquina', 'Máquina de escribir'], ['palabras', 'Palabra por palabra'], ['pop', 'Rebote'], ['enfoque', 'Enfocar'], ['cortina', 'Revelar'], ['rodar', 'Créditos en movimiento']];
const SALIDAS = [['ninguna', 'Sin animación'], ['aparecer', 'Desvanecer'], ['subir', 'Deslizar hacia arriba'], ['lado', 'Deslizar hacia el lado'], ['enfoque', 'Desenfocar']];
const FILTROS = [['', 'Original'], ['grayscale(1)', 'Blanco y negro'], ['sepia(.75)', 'Sepia'], ['saturate(1.35) sepia(.18)', 'Cálido'],
  ['saturate(.9) hue-rotate(-12deg) brightness(1.03)', 'Frío'], ['contrast(1.3) saturate(1.2)', 'Intenso'], ['contrast(.8) brightness(1.12) saturate(.7)', 'Desvanecido']];
const MOVIMIENTOS = [['', 'Quieta'], ['acercar', 'Acercar lento'], ['alejar', 'Alejar lento'], ['derecha', 'Mover a la derecha'], ['izquierda', 'Mover a la izquierda']];

// Posición de cada escena. Las transiciones superponen el final de una con el comienzo de la siguiente.
const velDe = c => c.vel || 1; // velocidad de la escena
function escenas(p) {
  let t = 0, ant = 0;
  return p.clips.map((c, i) => {
    const d = (c.out - c.in) / velDe(c), ov = i && c.tr !== 'corte' ? Math.min(c.trD, d / 2, ant / 2) : 0;
    const e = { c, i, d, ov, ini: t - ov, fin: t - ov + d }; t = e.fin; ant = d; return e;
  });
}
const finEscenas = p => { const e = escenas(p); return e.length ? e[e.length - 1].fin : 0; };
const total = p => p.clips.length ? finEscenas(p) : Math.max(0, ...p.textos.map(x => x.ini + x.d));

function dibujarEscena(g, e, t, fuente) {
  const c = e.c;
  if (c.rc && fuente?.w) { // solo la parte elegida de la imagen
    const f = fuente, r = c.rc, libre = c.ajuste === 'completa';
    fuente = { w: f.w * r.w, h: f.h * r.h, dibujar(g, x, y, w, h) { g.save(); if (libre) { g.beginPath(); g.rect(x, y, w, h); g.clip(); } f.dibujar(g, x - r.x * w / r.w, y - r.y * h / r.h, w / r.w, h / r.h); g.restore(); } };
  }
  if (c.color) { g.fillStyle = c.color; g.fillRect(0, 0, W, H); return; }
  if (!fuente || !fuente.w) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); return; }
  const poner = (modo, k = 1, dx = 0) => {
    const s = (modo === 'llenar' ? Math.max : Math.min)(W / fuente.w, H / fuente.h) * k, w = fuente.w * s, h = fuente.h * s;
    fuente.dibujar(g, (W - w) / 2 + dx * (w - W) / 2, (H - h) / 2, w, h);
  };
  g.save();
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  if (c.filtro) g.filter = c.filtro;
  if (c.ajuste === 'completa') poner('completa');
  else {
    const q = lim((t - e.ini) / e.d), m = c.mov;
    if (m === 'acercar') poner('llenar', 1 + q * .16); else if (m === 'alejar') poner('llenar', 1.16 - q * .16);
    else if (m === 'derecha') poner('llenar', 1.14, 1 - 2 * q); else if (m === 'izquierda') poner('llenar', 1.14, 2 * q - 1);
    else poner('llenar');
  }
  g.restore();
}
function velo(g, color, a) { g.save(); g.globalAlpha = lim(a); g.fillStyle = color; g.fillRect(0, 0, W, H); g.restore(); }

function transicion(g, tipo, p, A, B) {
  const q = suave(p), con = (fn, f) => { g.save(); fn(); f(); g.restore(); };
  // Las capas semitransparentes se dibujan en un lienzo aparte para que no se vea el fondo entre ellas
  const capa = f => { const k = transicion.k ||= new OffscreenCanvas(W, H).getContext('2d'); k.clearRect(0, 0, W, H); f(k); return k.canvas; };
  if (tipo === 'negro' || tipo === 'destello') {
    (p < .5 ? A : B)(g); velo(g, tipo === 'negro' ? '#000' : '#fff', p < .5 ? p * 2 : 2 - p * 2);
  } else if (tipo === 'deslizar') { con(() => g.translate(-q * W, 0), () => A(g)); con(() => g.translate((1 - q) * W, 0), () => B(g)); }
  else if (tipo === 'subir') { con(() => g.translate(0, -q * H), () => A(g)); con(() => g.translate(0, (1 - q) * H), () => B(g)); }
  else if (tipo === 'barrido') { A(g); con(() => { g.beginPath(); g.rect(0, 0, q * W, H); g.clip(); }, () => B(g)); }
  else if (tipo === 'circulo') { A(g); con(() => { g.beginPath(); g.arc(W / 2, H / 2, q * Math.hypot(W, H) / 2, 0, 7); g.clip(); }, () => B(g)); }
  else if (tipo === 'zoom') {
    B(g); const im = capa(A), s = 1 + q * .6;
    con(() => { g.globalAlpha = 1 - q; g.translate(W / 2, H / 2); g.scale(s, s); }, () => g.drawImage(im, -W / 2, -H / 2));
  } else if (tipo === 'desenfoque') {
    const r = Math.sin(p * Math.PI) * 16, f = `blur(${r.toFixed(1)}px)`;
    const a = capa(A); con(() => { g.filter = f; }, () => g.drawImage(a, 0, 0));
    const b = capa(B); con(() => { g.filter = f; g.globalAlpha = q; }, () => g.drawImage(b, 0, 0));
  } else { A(g); const b = capa(B); con(() => { g.globalAlpha = p; }, () => g.drawImage(b, 0, 0)); }
}

function lineas(g, x) {
  const px = tamPx(x), res = [];
  x.txt.split('\n').forEach((l, i) => {
    const s = (x.tipo === 'titulo' || x.tipo === 'rotulo') && i ? px * .52 : px;
    g.font = fuenteDe(x, s); let act = '';
    for (const pal of l.split(' ')) {
      const n = act ? act + ' ' + pal : pal;
      if (g.measureText(n).width > W - 180 && act) { res.push({ s, l: act }); act = pal; } else act = n;
    }
    res.push({ s, l: act });
  });
  return res;
}
const claro = c => { const n = parseInt(c.slice(1), 16); return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 > 140; };

function dibujarTexto(g, x, t) {
  const u = t - x.ini; if (u < 0 || u >= x.d || !x.txt.trim()) return;
  const esc = g.getTransform().a; g.save(); g.textBaseline = 'middle';
  const ls = lineas(g, x), alto = ls.reduce((a, l) => a + l.s * 1.22, 0), pad = 24;
  const anchos = ls.map(l => { g.font = fuenteDe(x, l.s); return g.measureText(l.l).width; }), ancho = Math.max(...anchos);
  const eD = Math.min(x.eD, x.d * .45), sD = Math.min(x.eD * .8, x.d * .4);
  const e = eD ? lim(u / eD) : 1, s = sD ? lim((x.d - u) / sD) : 1;
  let y = x.pos === 'arriba' ? 64 : x.pos === 'abajo' ? H - 64 - alto : (H - alto) / 2, dx = 0, dy = 0, a = 1, k = 1, bl = 0, corte = 1, letras = Infinity;
  const izq = x.lado === 'izquierda', cx = izq ? 90 : W / 2, largo = ls.reduce((n, l) => n + l.l.length, 0);
  if (x.ent === 'rodar') y = H + (-(alto + H)) * lim(u / x.d);
  else {
    if (x.ent === 'aparecer') a = e;
    if (x.ent === 'subir') { a = e; dy = (1 - sale(e)) * 70; }
    if (x.ent === 'lado') { a = e; dx = (sale(e) - 1) * 180; }
    if (x.ent === 'pop') { a = lim(e * 3); k = e < 1 ? 1 - Math.exp(-6 * e) * Math.cos(e * 9) * .45 : 1; }
    if (x.ent === 'enfoque') { a = e; bl = (1 - sale(e)) * 22; }
    if (x.ent === 'cortina') corte = suave(e);
    if (x.ent === 'maquina') letras = Math.floor(lim(u / Math.min(x.d * .7, largo * .065)) * largo);
    if (s < 1) {
      if (x.sal !== 'ninguna') a *= s;
      if (x.sal === 'subir') dy -= (1 - s) ** 2 * 60; if (x.sal === 'lado') dx += (1 - s) ** 2 * 180; if (x.sal === 'enfoque') bl = Math.max(bl, (1 - s) * 18);
    }
  }
  const X0 = izq ? cx - pad : cx - ancho / 2 - pad, bw = ancho + pad * 2, bh = alto + pad;
  g.globalAlpha = a; if (bl > .3) g.filter = `blur(${(bl * esc).toFixed(1)}px)`;
  g.translate(cx + dx, y + alto / 2 + dy); g.scale(k, k); g.translate(-cx, -(y + alto / 2));
  if (corte < 1) { g.beginPath(); g.rect(X0, y - pad, bw * corte, bh + pad); g.clip(); }
  if (x.fondo === 'caja') { g.fillStyle = claro(x.color) ? 'rgba(12,14,20,.72)' : 'rgba(255,255,255,.88)'; g.beginPath(); g.roundRect(X0, y - pad / 2, bw, bh, 10); g.fill(); }
  const nPal = ls.reduce((n, l) => n + l.l.split(' ').length, 0), pD = Math.min(x.d * .7, nPal * .28), caja = { x0: izq ? cx : cx - ancho / 2, w: ancho || 1, u, bl };
  const escribir = f => { // recorre el texto visible en este instante
    let yy = y, vistas = 0, np = 0;
    ls.forEach((l, i) => {
      g.font = fuenteDe(x, l.s); let lx = izq ? cx : cx - anchos[i] / 2; const ly = yy + l.s * .61; yy += l.s * 1.22;
      if (x.ent === 'palabras') for (const pal of l.l.split(' ')) {
        const q = lim((u - np++ / nPal * pD) / .35); g.globalAlpha = a * q; f(pal, lx, ly + (1 - sale(q)) * 16, l.s); lx += g.measureText(pal + ' ').width;
      } else { f(letras === Infinity ? l.l : l.l.slice(0, Math.max(0, letras - vistas)), lx, ly, l.s); vistas += l.l.length; }
    });
    g.globalAlpha = a;
  };
  const dis = disDe(x), sF = ls[ls.length - 1].s;
  if (dis === 'reflejo') dibujarReflejo(g, x, escribir, y + alto - sF * .16, Math.min(alto, ls[0].s * 1.3));
  escribir((txt, X, Y, s) => trazarTexto(g, x, txt, X, Y, esc, { ...caja, s }));
  if (dis === 'destellos') dibujarDestellos(g, x, esc, { ...caja, x0: caja.x0 - 10, w: caja.w + 20, y0: y, h: alto, s: ls[0].s });
  g.restore();
}

// fuentes: Map id de escena -> { w, h, dibujar(g, x, y, w, h) }
function dibujar(g, p, t, fuentes) {
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const es = escenas(p), T = total(p), act = es.filter(e => t >= e.ini && t < e.fin);
  if (!act.length && es.length && t >= T - .05) act.push(es[es.length - 1]);
  const f = e => k => dibujarEscena(k, e, t, fuentes.get(e.c.id));
  if (act.length > 1) { const [A, B] = act; transicion(g, B.c.tr, lim((t - B.ini) / B.ov), f(A), f(B)); }
  else if (act.length) f(act[0])(g);
  if (es.length && p.abre) velo(g, '#000', 1 - t / .8);
  for (const x of p.textos) dibujarTexto(g, x, t);
  if (es.length && p.cierra) velo(g, '#000', 1 - (T - t - .05) / .9);
}

// ---- Sonido: volumen de cada elemento en un instante ----
const finSonido = (p, s) => s.hasta ? Math.max(s.ini + .1, total(p)) : s.ini + s.d;
function voces(p, media) {
  const v = p.sonidos.filter(s => s.pista === 'voz').map(s => [s.ini, finSonido(p, s)]);
  for (const e of escenas(p)) if (e.c.media && media.get(e.c.media)?.audio && e.c.vol > 0) v.push([e.ini, e.fin]);
  return v;
}
function volumenSonido(p, s, t, vs) {
  const f = finSonido(p, s), T = total(p); let v = s.vol;
  if (s.fi) v *= lim((t - s.ini) / s.fi); if (s.fo) v *= lim((Math.min(f, T) - t) / s.fo);
  if (p.baja && s.pista === 'musica') { let k = 1; for (const [a, b] of vs) { const dist = Math.max(a - t, t - b, 0); k = Math.min(k, .28 + .72 * lim(dist / .5)); } v *= k; }
  return v;
}
function volumenEscena(es, e, t) {
  let v = e.c.vol; if (e.ov) v *= lim((t - e.ini) / e.ov);
  const n = es[e.i + 1]; if (n && n.ov) v *= lim((e.fin - t) / n.ov); return v;
}
// Programa un sonido desde el instante t0 del video. "en" es la hora del reloj de audio.
function programar(ctx, dest, buf, { ini, fin, off, bucle, reg, vol }, t0, en) {
  const a = Math.max(ini, t0), dur = fin - a; if (dur <= .02) return null;
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; s.loop = bucle;
  let o = off + (a - ini); if (bucle) { const b = Math.min(reg[1], buf.duration), a0 = Math.min(reg[0], b - .01); if (a0 > 0 || b < buf.duration) { s.loopStart = a0; s.loopEnd = b; } o = a0 + (((o - a0) % (b - a0)) + b - a0) % (b - a0); } else if (o >= buf.duration) return null;
  const n = Math.max(2, Math.ceil(dur * 20)), k = new Float32Array(n); for (let i = 0; i < n; i++) k[i] = vol(a + dur * i / (n - 1));
  g.gain.value = 0; g.gain.setValueCurveAtTime(k, en + a - t0, dur); s.connect(g).connect(dest); s.start(en + a - t0, o); s.stop(en + a - t0 + dur); return s;
}

// ---- Exportación ----
async function lectorVideo(m, desde) {
  const MB = Mediabunny;
  try {
    const inp = new MB.Input({ source: new MB.BlobSource(m.blob), formats: MB.ALL_FORMATS }), v = await inp.getPrimaryVideoTrack();
    if (!v || !(await v.canDecode())) throw 0;
    const it = new MB.VideoSampleSink(v).samples(desde); let a = (await it.next()).value, b = (await it.next()).value; if (!a) throw 0;
    return {
      async en(t) { while (b && b.timestamp <= t + 1e-3) { a.close(); a = b; b = (await it.next()).value; } const s = a; return { w: s.displayWidth, h: s.displayHeight, dibujar: (g, ...r) => s.draw(g, ...r) }; },
      async cerrar() { a?.close(); b?.close(); await it.return?.(); inp.dispose?.(); },
    };
  } catch { // Formato que solo el reproductor del navegador entiende: se avanza cuadro a cuadro
    const el = document.createElement('video'), url = URL.createObjectURL(m.blob); el.muted = true; el.preload = 'auto'; el.src = url;
    await new Promise((s, n) => { el.onloadeddata = s; el.onerror = () => n(new Error('No se pudo leer ' + m.nombre)); });
    return {
      async en(t) { const q = Math.min(t, el.duration - .05); if (Math.abs(el.currentTime - q) > .005) await new Promise(s => { el.onseeked = s; el.currentTime = q; }); return { w: el.videoWidth, h: el.videoHeight, dibujar: (g, ...r) => g.drawImage(el, ...r) }; },
      async cerrar() { el.removeAttribute('src'); el.load(); URL.revokeObjectURL(url); },
    };
  }
}
async function audioDeVideo(m, desde, hasta) {
  const MB = Mediabunny, inp = new MB.Input({ source: new MB.BlobSource(m.blob), formats: MB.ALL_FORMATS });
  const a = await inp.getPrimaryAudioTrack(); if (!a) return null;
  if (!(await a.canDecode())) throw new Error('No se pudo leer el audio de ' + m.nombre);
  let r = null;
  for await (const { buffer: b, timestamp } of new MB.AudioBufferSink(a).buffers(desde, hasta)) {
    r ||= new AudioBuffer({ numberOfChannels: Math.min(2, b.numberOfChannels), length: Math.ceil((hasta - desde) * b.sampleRate) + 1, sampleRate: b.sampleRate });
    const pos = Math.round((timestamp - desde) * b.sampleRate), cut = Math.max(0, -pos), q = Math.max(0, pos), n = Math.min(b.length - cut, r.length - q);
    if (n > 0) for (let c = 0; c < r.numberOfChannels; c++) r.copyToChannel(b.getChannelData(c).subarray(cut, cut + n), c, q);
  }
  return r;
}
async function mezclar(p, media, bufferDe, solo) { // solo: 'voz' o 'fondo', para medir cada parte
  const T = total(p), c = new OfflineAudioContext(2, Math.ceil(T * 48000), 48000), es = escenas(p), vs = voces(p, media);
  const lz = c.createDynamicsCompressor(); lz.threshold.value = -3; lz.ratio.value = 12; lz.knee.value = 3; lz.attack.value = .003; lz.connect(c.destination);
  for (const s of p.sonidos) if (s.ini < T && (!solo || (s.pista === 'voz') === (solo === 'voz'))) programar(c, lz, await bufferDe(s), { ini: s.ini, fin: Math.min(T, finSonido(p, s)), off: s.off, bucle: s.bucle, reg: regionDe(s), vol: t => volumenSonido(p, s, t, vs) }, 0, 0);
  if (solo !== 'fondo') for (const e of es) { const m = media.get(e.c.media); if (!m?.audio || !e.c.vol) continue; const b = await audioDeClip(m, e.c); if (b) programar(c, lz, b, { ini: e.ini, fin: e.fin, off: 0, bucle: false, vol: t => volumenEscena(es, e, t) }, 0, 0); }
  return c.startRendering();
}
async function exportar(p, media, bufferDe, imagenDe, { escala = 1, avance, parar }) {
  const MB = Mediabunny, T = total(p), w = Math.round(W * escala / 2) * 2, h = Math.round(H * escala / 2) * 2, bitrate = escala < 1 ? 1.8e6 : 4.5e6;
  const cv = new OffscreenCanvas(w, h), g = cv.getContext('2d', { alpha: false }); g.scale(w / W, h / H);
  const vc = await MB.getFirstEncodableVideoCodec(['avc', 'vp9', 'vp8'], { width: w, height: h, bitrate });
  if (!vc) throw new Error('Este navegador no puede crear videos. Usa Google Chrome actualizado.');
  const mp4 = vc === 'avc', ac = await MB.getFirstEncodableAudioCodec(mp4 ? ['aac', 'opus'] : ['opus'], { numberOfChannels: 2, sampleRate: 48000, bitrate: 160000 });
  avance(0, 'Mezclando el sonido');
  const mezcla = await mezclar(p, media, bufferDe); if (parar()) return null;
  const out = new MB.Output({ format: mp4 ? new MB.Mp4OutputFormat({ fastStart: 'in-memory' }) : new MB.WebMOutputFormat(), target: new MB.BufferTarget() });
  const vs = new MB.CanvasSource(cv, { codec: vc, bitrate, keyFrameInterval: 2 }); out.addVideoTrack(vs, { frameRate: FPS });
  const as = ac && new MB.AudioBufferSource({ codec: ac, bitrate: 160000 }); if (as) out.addAudioTrack(as);
  const lect = new Map(); let ok = false;
  try {
    await out.start();
    const sr = mezcla.sampleRate, trozo = sr * 2; let ap = 0;
    const es = escenas(p), N = Math.max(1, Math.round(T * FPS));
    for (let i = 0; i < N; i++) {
      if (parar()) return null;
      const t = i / FPS, fu = new Map();
      if (as) while (ap < mezcla.length && ap / sr <= t + 1) { // sonido e imagen avanzan juntos
        const n = Math.min(trozo, mezcla.length - ap), b = new AudioBuffer({ numberOfChannels: 2, length: n, sampleRate: sr });
        for (let c = 0; c < 2; c++) b.copyToChannel(mezcla.getChannelData(c).subarray(ap, ap + n), c); await as.add(b); ap += n;
      }
      for (const e of es) {
        const m = media.get(e.c.media), vivo = t >= e.ini && (t < e.fin || e.i === es.length - 1);
        if (!vivo) { if (t >= e.fin && lect.has(e.c.id)) { await lect.get(e.c.id).cerrar(); lect.delete(e.c.id); } continue; }
        if (!m) continue;
        if (m.tipo === 'imagen') fu.set(e.c.id, await imagenDe(m));
        else { if (!lect.has(e.c.id)) lect.set(e.c.id, await lectorVideo(m, e.c.in)); fu.set(e.c.id, await lect.get(e.c.id).en(Math.min(e.c.in + (t - e.ini) * velDe(e.c), e.c.out))); }
      }
      dibujar(g, p, t, fu); await vs.add(t, 1 / FPS);
      if (i % 10 === 0) { avance((i + 1) / N, 'Creando el video'); await new Promise(r => { const k = new MessageChannel(); k.port1.onmessage = r; k.port2.postMessage(0); }); }
    }
    avance(1, 'Terminando el archivo'); await out.finalize(); ok = true;
    return { blob: new Blob([out.target.buffer], { type: mp4 ? 'video/mp4' : 'video/webm' }), ext: mp4 ? 'mp4' : 'webm' };
  } finally { for (const l of lect.values()) await l.cerrar(); if (!ok) await out.cancel().catch(() => {}); }
}
