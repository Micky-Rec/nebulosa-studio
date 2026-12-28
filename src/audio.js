// Sonidos originales de Nebulosa Studio, creados por síntesis. No usan grabaciones de terceros.
const SR = 44100;
const mtof = m => 440 * 2 ** ((m - 69) / 12);
const azar = semilla => () => ((semilla = (semilla * 16807) % 2147483647) - 1) / 2147483646;

function ruido(ctx, seg, semilla = 7) {
  const b = ctx.createBuffer(1, Math.ceil(seg * SR), SR), d = b.getChannelData(0), r = azar(semilla);
  for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
  return b;
}
function eco(ctx, seg, caida = 3) {
  const b = ctx.createBuffer(2, Math.ceil(seg * SR), SR);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c), r = azar(11 + c * 5);
    for (let i = 0; i < d.length; i++) d[i] = (r() * 2 - 1) * (1 - i / d.length) ** caida;
  }
  const n = ctx.createConvolver(); n.buffer = b; return n;
}
// Envolvente: ataque, mantener, caída
function env(ctx, dest, t, vol, a, h, r) {
  const g = ctx.createGain(); g.connect(dest);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + a);
  g.gain.setValueAtTime(vol, t + a + h);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + h + r);
  return g;
}
function osc(ctx, dest, tipo, f, t, dur, detune = 0) {
  const o = ctx.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f, t); o.detune.value = detune;
  o.connect(dest); o.start(t); o.stop(t + dur); return o;
}
function filtro(ctx, dest, tipo, f, q = 0.7) {
  const n = ctx.createBiquadFilter(); n.type = tipo; n.frequency.value = f; n.Q.value = q; n.connect(dest); return n;
}
function soplo(ctx, dest, t, dur, semilla) {
  const s = ctx.createBufferSource(); s.buffer = ruido(ctx, Math.min(dur, 4), semilla); s.loop = true;
  s.connect(dest); s.start(t); s.stop(t + dur); return s;
}

const INST = {
  piano(c, d, m, t, l, v) {
    const f = mtof(m), g = env(c, filtro(c, d, 'lowpass', 900 + f * 4), t, v * .5, .005, .02, Math.max(l, 1.6));
    osc(c, g, 'triangle', f, t, l + 2); osc(c, g, 'sine', f * 2.001, t, l + 2);
  },
  epiano(c, d, m, t, l, v) {
    const f = mtof(m), g = env(c, d, t, v * .4, .006, .05, l + .5), p = osc(c, g, 'sine', f, t, l + .7);
    const k = env(c, p.frequency, t, f * 1.2, .002, 0, .4); osc(c, k, 'sine', f * 2, t, l + .7);
  },
  pad(c, d, m, t, l, v) {
    const g = env(c, filtro(c, d, 'lowpass', 1100), t, v * .16, l * .35, l * .5, l * .5);
    for (const k of [-9, 0, 9]) osc(c, g, 'sawtooth', mtof(m), t, l * 1.4, k);
  },
  cuerdas(c, d, m, t, l, v) {
    const g = env(c, filtro(c, d, 'lowpass', 2400), t, v * .15, .12, l * .7, l * .35);
    for (const k of [-12, 5, 11]) osc(c, g, 'sawtooth', mtof(m), t, l * 1.3, k);
  },
  pluck(c, d, m, t, l, v) {
    const fl = filtro(c, d, 'lowpass', 600, 3), g = env(c, fl, t, v * .35, .003, .01, l + .2);
    fl.frequency.setValueAtTime(4200, t); fl.frequency.exponentialRampToValueAtTime(500, t + .25);
    osc(c, g, 'sawtooth', mtof(m), t, l + .3, -5); osc(c, g, 'square', mtof(m), t, l + .3, 5);
  },
  uke(c, d, m, t, l, v) {
    const g = env(c, filtro(c, d, 'lowpass', 3200), t, v * .5, .002, 0, .45);
    osc(c, g, 'triangle', mtof(m), t, .6); osc(c, env(c, d, t, v * .1, .001, 0, .08), 'square', mtof(m) * 3, t, .1);
  },
  caja(c, d, m, t, l, v) {
    const f = mtof(m + 12);
    osc(c, env(c, d, t, v * .4, .002, 0, 1.6), 'sine', f, t, 1.7); osc(c, env(c, d, t, v * .12, .001, 0, .3), 'sine', f * 4.1, t, .4);
  },
  cencerro(c, d, m, t, l, v) {
    const g = env(c, filtro(c, d, 'bandpass', 1700, 1.2), t, v * .55, .001, .03, .22), f = mtof(m);
    osc(c, g, 'square', f, t, .4); osc(c, g, 'square', f * 1.48, t, .4);
  },
  lead(c, d, m, t, l, v) {
    const g = env(c, filtro(c, d, 'lowpass', 2600, 2), t, v * .22, .02, l * .7, .2);
    osc(c, g, 'sawtooth', mtof(m), t, l + .4, -7); osc(c, g, 'sawtooth', mtof(m), t, l + .4, 7);
  },
  bajo(c, d, m, t, l, v) {
    const g = env(c, filtro(c, d, 'lowpass', 480), t, v * .55, .008, l * .6, .12);
    osc(c, g, 'triangle', mtof(m), t, l + .3); osc(c, g, 'sawtooth', mtof(m), t, l + .3);
  },
  b808(c, d, m, t, l, v) {
    const s = c.createWaveShaper(), k = new Float32Array(257);
    for (let i = 0; i < 257; i++) k[i] = Math.tanh((i / 128 - 1) * 3); s.curve = k; s.connect(filtro(c, d, 'lowpass', 900));
    const o = osc(c, env(c, s, t, v * .6, .004, l * .5, l * .7), 'sine', mtof(m) * 2.2, t, l * 1.4);
    o.frequency.exponentialRampToValueAtTime(mtof(m), t + .05);
  },
};
const BAT = {
  k(c, d, t, v) { const o = osc(c, env(c, d, t, v, .001, .03, .28), 'sine', 150, t, .4); o.frequency.exponentialRampToValueAtTime(46, t + .09); },
  s(c, d, t, v) { soplo(c, filtro(c, env(c, d, t, v * .55, .001, .01, .16), 'highpass', 1400), t, .2, 3); osc(c, env(c, d, t, v * .4, .001, 0, .1), 'triangle', 190, t, .15); },
  c(c, d, t, v) { for (const k of [0, .012, .026]) soplo(c, filtro(c, env(c, d, t + k, v * .45, .001, 0, k > .02 ? .18 : .02), 'bandpass', 1500, 1), t + k, .22, 5); },
  h(c, d, t, v) { soplo(c, filtro(c, env(c, d, t, v * .25, .001, 0, .045), 'highpass', 8000), t, .06, 9); },
  o(c, d, t, v) { soplo(c, filtro(c, env(c, d, t, v * .22, .001, .03, .22), 'highpass', 7000), t, .3, 9); },
  r(c, d, t, v) { osc(c, env(c, d, t, v * .35, .001, 0, .05), 'square', 820, t, .08); },
  m(c, d, t, v) { soplo(c, filtro(c, env(c, d, t, v * .12, .015, 0, .05), 'highpass', 5000), t, .09, 13); },
  t(c, d, t, v) { const o = osc(c, env(c, d, t, v * .8, .002, .05, .7), 'sine', 110, t, .9); o.frequency.exponentialRampToValueAtTime(55, t + .3); },
};

// acordes: notas MIDI por compás. capas: [instrumento, patrón de 16 pasos, octava, volumen, compás inicial]
// En el patrón: x = acorde completo, 0-4 = nota del acorde, . = silencio
const MUSICA = [
  { id: 'amanecer', n: 'Amanecer', e: 'Piano emotivo', f: ['documental', 'videopoema'], bpm: 72, ac: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], rev: .45,
    capas: [['piano', '0.1.2.1.0.2.1.2.', 12, .8, 0], ['pad', 'x...............', 0, .7, 2], ['bajo', '0.......0.......', -12, .35, 4], ['cuerdas', 'x...............', 12, .45, 4]] },
  { id: 'archivo', n: 'Archivo secreto', e: 'Tensión de investigación', f: ['documental'], bpm: 96, ac: [[50, 53, 57], [50, 53, 57], [46, 50, 53], [45, 49, 52]], rev: .4,
    capas: [['pad', 'x...............', 0, 1, 0], ['pluck', '0.0.2.0.1.0.2.0.', 0, .45, 0], ['b808', '0...............', -24, .5, 2], ['cuerdas', 'x...............', 12, .4, 4]], bat: { t: 'x...............', m: '..x...x...x...x.' }, desde: 2 },
  { id: 'horizonte', n: 'Horizonte', e: 'Cinematográfica épica', f: ['documental'], bpm: 88, ac: [[45, 52, 57, 60], [41, 48, 53, 57], [48, 55, 60, 64], [43, 50, 55, 59]], rev: .5,
    capas: [['cuerdas', '3.2.3.2.3.2.3.2.', 0, .8, 0], ['pad', 'x...............', 0, .9, 0], ['cuerdas', 'x...............', 12, .7, 4], ['b808', '0.......0.......', -12, .5, 4]], bat: { t: 'x.....x.x.......', k: 'x.......x.......' }, desde: 4 },
  { id: 'tarde', n: 'Tarde lo-fi', e: 'Lo-fi para estudiar', f: ['videoblog', 'exposicion', 'videopoema'], bpm: 78, swing: .16, ac: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]], rev: .2, vinilo: 1, lp: 4200,
    capas: [['epiano', 'x......x..x.....', 0, .5, 0], ['bajo', '0......0..0.....', -12, .6, 1], ['caja', '..3...2.....1...', 0, .25, 4]], bat: { k: 'x......x..x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' }, desde: 1 },
  { id: 'derrape', n: 'Derrape', e: 'Phonk', f: ['videoblog'], bpm: 132, ac: [[52, 55, 59], [52, 55, 59], [48, 52, 55], [50, 54, 57]], rev: .15,
    capas: [['cencerro', '0..0..1.0..2.1..', 12, 1, 0], ['b808', '0..0..0...0.0...', -24, 1, 1], ['cencerro', '....2.......1...', 24, .5, 4]], bat: { k: 'x..x..x...x.x...', c: '....x.......x...', h: 'x.xxx.x.x.xxx.x.' }, desde: 1 },
  { id: 'barrio', n: 'Barrio', e: 'Reguetón', f: ['videoblog'], bpm: 94, ac: [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]], rev: .2,
    capas: [['pluck', 'x..x..x.x..x..x.', 0, .5, 0], ['b808', '0.....0.0.....0.', -24, .8, 1], ['caja', '2...1...0..1..2.', 0, .4, 4]], bat: { k: 'x...x...x...x...', s: '...x..x....x..x.', h: '..x...x...x...x.' }, desde: 1 },
  { id: 'fiesta', n: 'Fiesta', e: 'Pop bailable', f: ['videoblog'], bpm: 122, ac: [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]], rev: .2,
    capas: [['pluck', 'x..x..x..x..x.x.', 0, .65, 0], ['bajo', '..0...0...0...0.', -24, .9, 1], ['lead', '2...1.2...0.1...', 12, .5, 4]], bat: { k: 'x...x...x...x...', c: '....x.......x...', o: '..x...x...x...x.' }, desde: 1 },
  { id: 'patio', n: 'Patio', e: 'Ukelele alegre', f: ['videoblog', 'exposicion'], bpm: 112, ac: [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]], rev: .12,
    capas: [['uke', 'x...x.xx..x.x.x.', 0, .5, 0], ['bajo', '0.......2.......', -12, .5, 1], ['caja', '3...2.3.....1...', 0, .4, 4]], bat: { k: 'x.......x.......', c: '....x.......x...', m: 'x.x.x.x.x.x.x.x.' }, desde: 1 },
  { id: 'azotea', n: 'Azotea', e: 'Trap', f: ['videoblog'], bpm: 140, ac: [[49, 52, 56], [49, 52, 56], [45, 49, 52], [47, 51, 54]], rev: .3,
    capas: [['caja', '0...2.1...2.0...', 12, .6, 0], ['b808', '0.........0..0..', -12, 1, 1], ['pad', 'x...............', 12, .5, 4]], bat: { k: 'x.........x..x..', c: '........x.......', h: 'x.x.x.xxx.x.xxxx' }, desde: 1 },
  { id: 'foco', n: 'Foco', e: 'Suave para explicar', f: ['exposicion', 'documental'], bpm: 100, ac: [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]], rev: .3,
    capas: [['pluck', '0.1.2.1.0.1.2.1.', 0, .4, 0], ['pad', 'x...............', 0, .7, 1], ['bajo', '0.......0.......', -12, .4, 2]], bat: { k: 'x.......x.......', m: '..x...x...x...x.', r: '....x.......x...' }, desde: 4 },
  { id: 'cafe', n: 'Café', e: 'Jazz relajado', f: ['exposicion', 'videoblog'], bpm: 88, swing: .2, ac: [[50, 53, 57, 60], [55, 59, 62, 65], [48, 52, 55, 59], [57, 61, 64, 67]], rev: .22, lp: 6000,
    capas: [['epiano', 'x.....x....x....', 0, .45, 0], ['bajo', '0...1...2...1...', -12, .65, 0], ['piano', '....3..2....1...', 12, .3, 4]], bat: { h: 'x...x.x.x...x.x.', r: '....x.......x...' }, desde: 1 },
  { id: 'autopista', n: 'Autopista', e: 'Sintetizador retro', f: ['exposicion', 'videoblog'], bpm: 108, ac: [[45, 52, 57, 60], [41, 48, 53, 57], [48, 55, 60, 64], [43, 50, 55, 59]], rev: .35,
    capas: [['bajo', '0.0.0.0.0.0.0.0.', -12, .7, 0], ['pad', 'x...............', 12, .9, 0], ['pluck', '1.2.3.2.1.2.3.2.', 12, .35, 2], ['lead', '3.......2...1...', 12, .5, 4]], bat: { k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.' }, desde: 2 },
  { id: 'niebla', n: 'Niebla', e: 'Ambiente etéreo', f: ['videopoema', 'documental'], bpm: 60, ac: [[48, 55, 62, 64], [45, 52, 59, 64], [41, 48, 55, 60], [43, 50, 57, 62]], rev: .7,
    capas: [['pad', 'x...............', 0, 1, 0], ['pad', '........x.......', 12, .5, 2], ['caja', '..3.......2.....', 0, .22, 1]] },
  { id: 'vals', n: 'Caja de música', e: 'Nostálgica', f: ['videopoema'], bpm: 84, ac: [[60, 64, 67], [59, 62, 67], [57, 60, 64], [53, 57, 60]], rev: .45,
    capas: [['caja', '0..1..2..1..2..1', 0, .7, 0], ['pad', 'x...............', -12, .5, 4]] },
  { id: 'carta', n: 'Carta', e: 'Piano íntimo', f: ['videopoema'], bpm: 60, ac: [[52, 59, 64, 67], [48, 55, 60, 64], [55, 59, 62, 67], [50, 57, 62, 66]], rev: .5, lp: 3800,
    capas: [['piano', '0...1...2...3...', 0, .8, 0], ['piano', '......3.......2.', 12, .4, 2], ['pad', 'x...............', 0, .4, 4]] },
];

const F = ['documental', 'videoblog', 'exposicion', 'videopoema'];
const barrido = (a, b, dur) => (c, d) => {
  const f = filtro(c, env(c, d, 0, .9, dur * .5, 0, dur * .45), 'bandpass', a, 1.4);
  f.frequency.setValueAtTime(a, 0); f.frequency.exponentialRampToValueAtTime(b, dur * .6); soplo(c, f, 0, dur);
};
const tonos = (tipo, lista, v = .5) => (c, d) => { for (const [t, m, l] of lista) osc(c, env(c, d, t, v, .005, l * .3, l), tipo, mtof(m), t, l * 1.5); };
const EFECTOS = [
  { id: 'barrido', n: 'Barrido', e: 'Transición', f: F, d: .7, h: barrido(300, 4200, .7) },
  { id: 'rapido', n: 'Barrido rápido', e: 'Transición', f: ['videoblog', 'exposicion'], d: .35, h: barrido(900, 7000, .35) },
  { id: 'pop', n: 'Pop', e: 'Aparece un texto', f: ['videoblog', 'exposicion'], d: .2, h(c, d) { osc(c, env(c, d, 0, .9, .002, .02, .1), 'sine', 380, 0, .2).frequency.exponentialRampToValueAtTime(1100, .07); } },
  { id: 'ding', n: 'Ding', e: 'Idea clave', f: ['videoblog', 'exposicion'], d: 1.4, h: tonos('sine', [[0, 88, 1.1], [0, 100, .5]], .4) },
  { id: 'clic', n: 'Clic', e: 'Botón', f: ['videoblog', 'exposicion'], d: .1, h(c, d) { BAT.r(c, d, 0, 1.5); BAT.h(c, d, .04, 2); } },
  { id: 'acierto', n: 'Acierto', e: 'Respuesta correcta', f: ['videoblog', 'exposicion'], d: 1, h: tonos('triangle', [[0, 79, .2], [.12, 84, .7]]) },
  { id: 'error', n: 'Error', e: 'Respuesta incorrecta', f: ['videoblog', 'exposicion'], d: .7, h: tonos('sawtooth', [[0, 46, .18], [.24, 42, .4]], .35) },
  { id: 'golpe', n: 'Golpe grave', e: 'Remate cómico o dramático', f: ['videoblog', 'documental'], d: 2.2, h(c, d) { const r = eco(c, 1.8); r.connect(d); for (const x of [d, r]) { osc(c, env(c, x, 0, .9, .002, .08, 1.3), 'sine', 120, 0, 1.6).frequency.exponentialRampToValueAtTime(38, .5); soplo(c, filtro(c, env(c, x, 0, .4, .001, 0, .12), 'lowpass', 900), 0, .2); } } },
  { id: 'subida', n: 'Subida', e: 'Crea expectativa', f: ['videoblog', 'documental'], d: 2.6, h(c, d) { const f = filtro(c, env(c, d, 0, .7, 2.3, 0, .2), 'bandpass', 300, 2); f.frequency.exponentialRampToValueAtTime(7000, 2.3); soplo(c, f, 0, 2.5); osc(c, env(c, d, 0, .18, 2.3, 0, .15), 'sawtooth', 110, 0, 2.5).frequency.exponentialRampToValueAtTime(880, 2.3); } },
  { id: 'disco', n: 'Rayón de disco', e: 'Pausa cómica', f: ['videoblog'], d: .7, h(c, d) { const f = filtro(c, env(c, d, 0, 1, .01, .3, .25), 'bandpass', 700, 4); f.frequency.setValueCurveAtTime(new Float32Array([500, 3200, 700, 2600, 300]), 0, .55); soplo(c, f, 0, .65); } },
  { id: 'glitch', n: 'Falla digital', e: 'Transición', f: ['videoblog'], d: .6, h(c, d) { const r = azar(23); for (let i = 0; i < 14; i++) osc(c, env(c, d, i * .038, .35, .001, .012, .015), 'square', 120 + r() * 2600, i * .038, .035); } },
  { id: 'trombon', n: 'Trombón triste', e: 'Algo salió mal', f: ['videoblog'], d: 2.6, h(c, d) { [[0, 58, .35], [.42, 57, .35], [.84, 56, .35], [1.26, 55, .95]].forEach(([t, m, l], i) => { const o = osc(c, env(c, filtro(c, d, 'lowpass', 1100, 3), t, .45, .05, l * .7, l * .3), 'sawtooth', mtof(m), t, l * 1.2); if (i === 3) for (let k = 0; k < 8; k++) o.detune.linearRampToValueAtTime(k % 2 ? -60 : 30, t + .12 * (k + 1)); }); } },
  { id: 'redoble', n: 'Redoble', e: 'Suspenso', f: ['videoblog', 'exposicion'], d: 2.4, h(c, d) { for (let i = 0; i < 46; i++) BAT.s(c, d, i * .042, .25 + i / 90); BAT.k(c, d, 1.98, 1); BAT.o(c, d, 1.98, 3); } },
  { id: 'aplausos', n: 'Aplausos', e: 'Celebración', f: ['videoblog', 'exposicion'], d: 3.2, h(c, d) { const r = azar(31), g = env(c, d, 0, .8, .3, 1.5, 1.3), n = ruido(c, .03, 5); for (let i = 0; i < 420; i++) { const s = c.createBufferSource(), v = c.createGain(); s.buffer = n; v.gain.value = r() * .35; s.connect(v).connect(filtro(c, g, 'bandpass', 900 + r() * 1400, 1)); s.start(r() * 3); } } },
  { id: 'caja', n: 'Caja registradora', e: 'Dinero o logro', f: ['videoblog'], d: 1.3, h(c, d) { BAT.r(c, d, 0, 1); BAT.s(c, d, .07, .6); tonos('sine', [[.16, 96, .9], [.16, 103, .6]], .35)(c, d); } },
  { id: 'obturador', n: 'Obturador', e: 'Foto o archivo', f: ['documental', 'exposicion'], d: .3, h(c, d) { soplo(c, filtro(c, env(c, d, 0, 1, .001, .01, .04), 'highpass', 2500), 0, .08); soplo(c, filtro(c, env(c, d, .11, .8, .001, .01, .06), 'bandpass', 1800), .11, .1); } },
  { id: 'maquina', n: 'Máquina de escribir', e: 'Para títulos', f: ['documental', 'videopoema'], d: 2, h(c, d) { const r = azar(41); let t = 0; while (t < 1.75) { soplo(c, filtro(c, env(c, d, t, .6 + r() * .3, .001, .003, .03), 'bandpass', 1800 + r() * 1600, 1.5), t, .05); BAT.r(c, d, t, .3); t += .09 + r() * .09; } } },
  { id: 'rebobinar', n: 'Rebobinar', e: 'Volver al pasado', f: ['documental', 'videoblog'], d: 1.3, h(c, d) { const o = osc(c, env(c, filtro(c, d, 'bandpass', 1600, 1), 0, .5, .05, .9, .25), 'sawtooth', 300, 0, 1.3); o.frequency.setValueCurveAtTime(Float32Array.from({ length: 60 }, (_, i) => 350 + i * 22 + (i % 2) * 380), 0, 1.2); } },
  { id: 'suspenso', n: 'Suspenso', e: 'Revelación', f: ['documental'], d: 3, h(c, d) { const r = eco(c, 2); r.connect(d); for (const m of [38, 44, 50, 51]) INST.cuerdas(c, r, m, 0, 1.6, .9); BAT.t(c, d, 0, .9); } },
  { id: 'campana', n: 'Campana', e: 'Solemne', f: ['videopoema', 'documental'], d: 4, h(c, d) { for (const [k, v, l] of [[1, .4, 3], [2.02, .25, 2], [2.76, .2, 1.4], [5.4, .1, .6]]) osc(c, env(c, d, 0, v, .003, 0, l), 'sine', 262 * k, 0, l + .3); } },
  { id: 'latido', n: 'Latido', e: 'Emoción o tensión', f: ['videopoema', 'documental'], d: 3.6, bucle: 1, h(c, d) { for (let t = 0; t < 3.5; t += .9) { BAT.k(c, d, t, .9); BAT.k(c, d, t + .22, .55); } } },
  { id: 'lluvia', n: 'Lluvia', e: 'Ambiente', f: ['videopoema', 'documental'], d: 10, bucle: 1, h(c, d) { const g = c.createGain(); g.gain.value = .35; g.connect(d); soplo(c, filtro(c, g, 'highpass', 1500), 0, 11); const r = azar(51), n = ruido(c, .01, 3); for (let i = 0; i < 260; i++) { const s = c.createBufferSource(), v = c.createGain(); s.buffer = n; v.gain.value = r() * .5; s.connect(v).connect(filtro(c, d, 'bandpass', 2000 + r() * 3500, 5)); s.start(r() * 9.9); } } },
  { id: 'mar', n: 'Mar', e: 'Ambiente', f: ['videopoema', 'documental'], d: 12, bucle: 1, h(c, d) { const g = c.createGain(), f = filtro(c, g, 'lowpass', 500); g.connect(d); for (let i = 0; i <= 2; i++) { g.gain.setValueAtTime(.12, i * 6); g.gain.linearRampToValueAtTime(.8, i * 6 + 2.4); g.gain.linearRampToValueAtTime(.12, i * 6 + 6); f.frequency.setValueAtTime(400, i * 6); f.frequency.linearRampToValueAtTime(2200, i * 6 + 2.6); f.frequency.linearRampToValueAtTime(400, i * 6 + 6); } soplo(c, f, 0, 13); } },
  { id: 'viento', n: 'Viento', e: 'Ambiente', f: ['videopoema', 'documental'], d: 12, bucle: 1, h(c, d) { const f = filtro(c, d, 'bandpass', 400, 3); f.frequency.setValueCurveAtTime(Float32Array.from({ length: 80 }, (_, i) => 450 + 220 * Math.sin(i / 80 * 4 * Math.PI) + 90 * Math.sin(i / 80 * 14 * Math.PI)), 0, 12); soplo(c, f, 0, 13); } },
  { id: 'fogata', n: 'Fogata', e: 'Ambiente', f: ['videopoema', 'documental'], d: 10, bucle: 1, h(c, d) { const g = c.createGain(); g.gain.value = .3; g.connect(d); soplo(c, filtro(c, g, 'lowpass', 350), 0, 11); const r = azar(61); for (let i = 0; i < 90; i++) { const t = r() * 9.8; soplo(c, filtro(c, env(c, d, t, r() ** 2 * .9, .001, .002, .02), 'bandpass', 1500 + r() * 3000, 2), t, .04, i + 2); } } },
  { id: 'pajaros', n: 'Pájaros', e: 'Ambiente', f: ['videopoema', 'documental'], d: 10, bucle: 1, h(c, d) { const r = azar(71); for (let i = 0; i < 13; i++) { let t = r() * 8.6; const b = 2400 + r() * 2200, v = .1 + r() * .3; for (let k = 0; k < 2 + r() * 4; k++) { const o = osc(c, env(c, d, t, v, .01, .02, .07), 'sine', b, t, .14); o.frequency.exponentialRampToValueAtTime(b * (1.15 + r() * .4), t + .05); o.frequency.exponentialRampToValueAtTime(b * .9, t + .11); t += .13; } } } },
  { id: 'grillos', n: 'Grillos', e: 'Noche o silencio incómodo', f: ['videopoema', 'videoblog', 'documental'], d: 6, bucle: 1, h(c, d) { for (let t = 0; t < 5.6; t += .75) for (let k = 0; k < 4; k++) osc(c, env(c, d, t + k * .055, .3, .008, .012, .02), 'sine', 4300, t + k * .055, .06); } },
  { id: 'estatica', n: 'Radio antigua', e: 'Época pasada', f: ['documental', 'videopoema'], d: 6, bucle: 1, h(c, d) { vinilo(c, d, 6, 1.6); const g = c.createGain(); g.gain.value = .2; g.connect(d); soplo(c, filtro(c, g, 'bandpass', 1800, .8), 0, 7); } },
];
function vinilo(c, d, dur, v) {
  const r = azar(81), n = ruido(c, .004, 3);
  for (let t = 0; t < dur; t += .03 + r() * .22) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = n; g.gain.value = r() * .16 * v; s.connect(g).connect(d); s.start(t); }
}

function normalizar(b, tope) {
  let p = 0; for (let c = 0; c < b.numberOfChannels; c++) for (const x of b.getChannelData(c)) if (Math.abs(x) > p) p = Math.abs(x);
  if (p) for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= tope / p; }
  return b;
}
// La cola del sonido se suma al comienzo para que el bucle no tenga cortes
function plegar(b, seg) {
  const n = Math.round(seg * SR), r = new AudioBuffer({ numberOfChannels: 2, length: n, sampleRate: SR });
  for (let c = 0; c < 2; c++) { const a = b.getChannelData(c), d = r.getChannelData(c); d.set(a.subarray(0, n)); for (let i = n; i < a.length; i++) d[i - n] += a[i]; }
  return r;
}
async function crearMusica(m) {
  const paso = 60 / m.bpm / 4, comp = paso * 16, N = 8, largo = comp * N;
  const c = new OfflineAudioContext(2, Math.ceil((largo + 3) * SR), SR);
  const sal = filtro(c, c.destination, 'lowpass', m.lp || 16000), seco = c.createGain(), rev = eco(c, 2.4), mojado = c.createGain();
  seco.connect(sal); seco.connect(mojado); mojado.gain.value = m.rev; mojado.connect(rev); rev.connect(sal);
  const bat = c.createGain(); bat.gain.value = .8; bat.connect(sal);
  const r = azar(91);
  for (let b = 0; b < N; b++) {
    const ac = m.ac[b % m.ac.length];
    for (let i = 0; i < 16; i++) {
      const t = b * comp + i * paso + (i % 2 ? paso * (m.swing || 0) * 2 : 0);
      for (const [ins, pat, oct, vol, desde] of m.capas) {
        const x = pat[i]; if (x === '.' || b < desde) continue;
        let j = i + 1; while (j < 16 && pat[j] === '.') j++;
        const l = Math.min((j - i) * paso, comp), v = vol * (.88 + r() * .12);
        if (x === 'x') ac.forEach((n, k) => INST[ins](c, seco, n + oct, t + (ins === 'uke' ? k * .012 : 0), l, v * .7));
        else INST[ins](c, seco, ac[+x % ac.length] + oct, t, l, v);
      }
      if (m.bat && b >= m.desde) for (const k in m.bat) if (m.bat[k][i] === 'x') BAT[k](c, bat, t, .8 + r() * .2);
    }
  }
  if (m.vinilo) vinilo(c, c.destination, largo, .5);
  return normalizar(plegar(await c.startRendering(), largo), .7);
}
async function crearEfecto(e) {
  const c = new OfflineAudioContext(2, Math.ceil((e.d + (e.bucle ? .5 : 0)) * SR), SR);
  e.h(c, c.destination); const b = await c.startRendering();
  return normalizar(e.bucle ? plegar(b, e.d) : b, .8);
}
const cacheSonido = new Map();
function sonidoBiblioteca(id) {
  if (!cacheSonido.has(id)) {
    if (id.startsWith('cc-')) { const g = grabacion(id.slice(3)); g.catch(() => cacheSonido.delete(id)); cacheSonido.set(id, g); return g; }
    const m = MUSICA.find(x => x.id === id), e = EFECTOS.find(x => 'fx-' + x.id === id);
    cacheSonido.set(id, m ? crearMusica(m) : crearEfecto(e));
  }
  return cacheSonido.get(id);
}
