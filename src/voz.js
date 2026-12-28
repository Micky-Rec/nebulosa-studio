// Cambio de voz: tono más agudo o más grave sin cambiar la duración, y efectos. Se usa en videos, grabaciones y audios propios.
const VOCES = [['', 'Original', 0], ['aguda', 'Aguda', 4], ['muyaguda', 'Muy aguda', 8], ['grave', 'Grave', -4], ['muygrave', 'Muy grave', -8], ['robot', 'Robot', 0], ['telefono', 'Teléfono', 0], ['eco', 'Eco', 0], ['cueva', 'Cueva', 0]];
const conVoz = x => !!(x.voz || x.vT);

// Alarga o acorta el sonido uniendo trozos donde la onda coincide (WSOLA) y luego lo lee a otra velocidad
async function cambiarTono(buf, r, vel = 1) { // r: cuánto sube el tono. vel: velocidad final
  const est = r / vel, largo = Math.round(buf.length / vel);
  const sr = buf.sampleRate, n = buf.length, nc = buf.numberOfChannels, A = Array.from({ length: nc }, (_, c) => buf.getChannelData(c)), S = Math.round(sr * .02), L = S * 2, B = Math.round(sr * .0125), D = 8;
  const m = new Float32Array(n); for (const a of A) for (let i = 0; i < n; i++) m[i] += a[i] / nc;
  const N = Math.ceil(n * est) + L * 2, Y = A.map(() => new Float32Array(N)), v = Float32Array.from({ length: L }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / L)); let ant = 0, reloj = performance.now();
  for (let k = 0; k * S < N - L; k++) {
    let p = Math.round(k * S / est); if (p >= n) break;
    if (k) { // busca el trozo que mejor continúa la onda anterior
      const o = ant + S, medir = (d, paso) => { let s = 0, e = 1e-9; const q = p + d; if (q < 0) return -1; for (let i = 0; i < S; i += paso) { const w = m[q + i] || 0; s += w * (m[o + i] || 0); e += w * w; } return s / Math.sqrt(e); };
      let mj = -Infinity, md = 0; for (let d = -B; d <= B; d += D) { const s = medir(d, D); if (s > mj) { mj = s; md = d; } }
      const c = md; mj = -Infinity; for (let d = c - D; d <= c + D; d++) { const s = medir(d, 3); if (s > mj) { mj = s; md = d; } } p = Math.max(0, p + md);
    }
    const y0 = k * S, f = Math.min(L, n - p); for (let c = 0; c < nc; c++) { const a = A[c], y = Y[c]; for (let i = 0; i < f; i++) y[y0 + i] += a[p + i] * (k || i >= S ? v[i] : 1); } ant = p;
    if (k % 64 === 0 && performance.now() - reloj > 30) { await new Promise(z => setTimeout(z)); reloj = performance.now(); } // deja respirar a la página
  }
  // Al subir el tono se quitan antes los agudos que ya no caben
  let Z = Y; if (r > 1.01) { const x = new OfflineAudioContext(nc, N, sr), b = x.createBuffer(nc, N, sr), s = x.createBufferSource(); Y.forEach((y, c) => b.copyToChannel(y, c)); s.buffer = b; let t = s; for (const q of [.54, 1.31]) { const f = x.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = sr * .46 / r; f.Q.value = 20 * Math.log10(q); t = t.connect(f); } t.connect(x.destination); s.start(); const w = await x.startRendering(); Z = Y.map((_, c) => w.getChannelData(c)); }
  const sal = new AudioBuffer({ numberOfChannels: nc, length: largo, sampleRate: sr });
  Z.forEach((y, c) => { const o = sal.getChannelData(c); for (let i = 0; i < largo; i++) { const q = i * r, j = Math.floor(q), f = q - j, a = y[j - 1] || 0, b = y[j] || 0, d = y[j + 1] || 0, e = y[j + 2] || 0; o[i] = b + .5 * f * (d - a + f * (2 * a - 5 * b + 4 * d - e + f * (3 * (b - d) + e - a))); } }); return sal;
}
async function cambiarVoz(buf, { voz, vT, vel = 1 }) {
  let b = vT || vel !== 1 ? await cambiarTono(buf, 2 ** ((vT || 0) / 12), vel) : buf; if (!['robot', 'telefono', 'eco', 'cueva'].includes(voz)) return b;
  const x = new OfflineAudioContext(2, b.length, b.sampleRate), s = x.createBufferSource(), N = v => { const g = x.createGain(); g.gain.value = v; return g; }, fin = x.destination; s.buffer = b;
  if (voz === 'robot') {
    const a = N(0), o = x.createOscillator(), d = x.createDelay(.1), f = N(.6), m = N(.9); o.type = 'sawtooth'; o.frequency.value = 62; d.delayTime.value = .009; o.connect(a.gain); s.connect(a); s.connect(N(.35)).connect(m); a.connect(m); m.connect(d); d.connect(f).connect(d); m.connect(N(.7)).connect(fin); d.connect(N(.5)).connect(fin); o.start();
  } else if (voz === 'telefono') {
    const h = x.createBiquadFilter(), l = x.createBiquadFilter(), w = x.createWaveShaper(); h.type = 'highpass'; h.frequency.value = 480; h.Q.value = 3; l.type = 'lowpass'; l.frequency.value = 2900; l.Q.value = 3; w.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 3) * .75); s.connect(h).connect(l).connect(w).connect(fin);
  } else if (voz === 'eco') { const d = x.createDelay(1), f = N(.42); d.delayTime.value = .27; s.connect(N(.9)).connect(fin); s.connect(d); d.connect(f).connect(d); d.connect(N(.55)).connect(fin); }
  else { const n = Math.round(b.sampleRate * 2.2), ir = x.createBuffer(2, n, b.sampleRate), c = x.createConvolver(); let q = 7; for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < n; i++) { q = (q * 16807) % 2147483647; d[i] = (q / 1073741823 - 1) * Math.exp(-i / b.sampleRate * 2.6); } } c.buffer = ir; s.connect(N(.6)).connect(fin); s.connect(c).connect(N(.9)).connect(fin); }
  s.start(); return x.startRendering();
}
// Lo ya calculado se guarda para no repetirlo
const cacheVoz = new Map();
function recordarVoz(k, f) { if (cacheVoz.has(k)) { const v = cacheVoz.get(k); cacheVoz.delete(k); cacheVoz.set(k, v); return v; } const r = f(); cacheVoz.set(k, r); r.catch(() => cacheVoz.delete(k)); if (cacheVoz.size > 8) cacheVoz.delete(cacheVoz.keys().next().value); return r; }
const claveVoz = x => `${x.voz || ''},${x.vT || 0}`;
const audioDeClip = (m, c) => conVoz(c) || velDe(c) !== 1 ? recordarVoz(`c|${m.id}|${c.in}|${c.out}|${claveVoz(c)}|${velDe(c)}`, async () => { const b = await audioDeVideo(m, c.in, c.out); return b && cambiarVoz(b, c); }) : audioDeVideo(m, c.in, c.out);

const controlesVoz = x => `<div class="grupo"><h3>Voz</h3><p class="nota">Cambia cómo suena la voz de este ${sel.t === 'clip' ? 'video' : 'audio'}, sin alterar su duración.</p><div class="tr">${botones(VOCES, x.voz || '', 'voz')}</div>${cRan('vT', 'Tono (grave o agudo)', { vT: x.vT || 0 }, -12, 12, 1, 't')}<button class="b" id="b-voz" data-a="oirVoz">${ico('play')}Escuchar la voz</button></div>`;
let pideVoz = 0;
async function oirVoz() { // cinco segundos desde el cursor
  if (prueba?.k === 'voz') return pararMuestra(); const x = item(); if (!x) return; pararMuestra(); if (andando) pausar(); audio(); const id = ++pideVoz;
  try {
    let b, a = 0, f;
    if (sel.t === 'clip') { const e = escenas(P).find(q => q.c === x), u = velDe(x), t = lim(cur - e.ini, 0, Math.max(0, e.d - 5)) * u, r = await audioDeVideo(media.get(x.media), x.in + t, Math.min(x.out, x.in + t + 5 * u)); b = r && await cambiarVoz(r, x); f = b?.duration; }
    else { b = await bufferDe(x); const [p, q] = tramoDe(x); a = lim(x.off + cur - x.ini, p, Math.max(p, q - 5)); f = Math.min(q, a + 5); }
    if (id !== pideVoz || item()?.id !== x.id) return; if (!b) return aviso('Este video no tiene sonido.'); tocar('voz', b, { a, b: f, vol: x.vol || .8 });
  } catch { if (id === pideVoz) aviso('No se pudo cambiar la voz de este archivo.'); }
}
