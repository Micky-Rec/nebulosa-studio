// Diseños de letra: cambian cómo se pinta el texto. Se dibujan igual en la vista previa y al exportar.
// Cada uno: nombre, color propio por defecto (si usa) y si se mueve con el tiempo
const DISENOS = {
  '': { n: 'Simple' }, difuminado: { n: 'Difuminado' }, resplandor: { n: 'Resplandor' }, neon: { n: 'Neón', c: '#c04dff' },
  destellos: { n: 'Destellos', c: '#fff3c4', mov: 1 }, luz: { n: 'Luz que pasa', c: '#ffffff', mov: 1 }, reflejo: { n: 'Reflejo' }, degradado: { n: 'Degradado', c: '#ff5fb0' },
  oro: { n: 'Dorado' }, plata: { n: 'Plateado' }, hueco: { n: 'Solo contorno' }, relieve: { n: 'Relieve', c: '#5f258e' }, doble: { n: 'Doble color', c: '#ff2d78' },
};
const disDe = x => x.dis && Object.hasOwn(DISENOS, x.dis) ? x.dis : '';
const colorDis = x => x.dC || DISENOS[disDe(x)].c || '#ffffff', fuerzaDis = x => x.dI ?? .6;
const mezcla = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - k) + parseInt(b.substr(i, 2), 16) * k).toString(16).padStart(2, '0')).join('');
const sorteo = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }; // siempre da lo mismo: la vista previa y el video coinciden
const METAL = { oro: ['#fff6c2', '#eec04a', '#8f5f10', '#f7dc7f', '#b57f1a'], plata: ['#ffffff', '#c9d0da', '#6d7583', '#eef1f6', '#9aa3b2'] };

// m: { s: alto de letra, x0, w: caja del texto, u: segundos desde que apareció, bl: desenfoque de la animación }
function trazarTexto(g, x, txt, X, Y, esc, m) {
  const d = disDe(x); if (!d || d === 'reflejo' || d === 'destellos') return trazarBase(g, x, txt, X, Y, esc);
  const k = fuerzaDis(x), c = colorDis(x), s = m.s; g.save();
  if (d === 'oro' || d === 'plata') {
    const f = g.createLinearGradient(0, Y - s * .42, 0, Y + s * .4); METAL[d].forEach((v, i) => f.addColorStop([0, .38, .52, .6, 1][i], v)); trazarBase(g, x, txt, X, Y, esc, f);
  } else if (d === 'degradado') { const f = g.createLinearGradient(m.x0, 0, m.x0 + m.w, 0); f.addColorStop(lim(.5 - k * .5), x.color); f.addColorStop(lim(.5 + k * .5), c); trazarBase(g, x, txt, X, Y, esc, f); }
  else if (d === 'luz') {
    const base = mezcla(x.color, '#1a1026', .2 + k * .35), q = (m.u / 2.2 % 1) * 1.6 - .3, f = g.createLinearGradient(m.x0, Y - s * .25, m.x0 + m.w, Y + s * .25), a = .14;
    f.addColorStop(0, q - a > 0 || q + a < 0 ? base : mezcla(c, base, Math.abs(q) / a)); for (const [p, v] of [[q - a, base], [q, c], [q + a, base]]) if (p > 0 && p < 1) f.addColorStop(p, v); f.addColorStop(1, q + a < 1 || q - a > 1 ? base : mezcla(c, base, Math.abs(1 - q) / a));
    trazarBase(g, x, txt, X, Y, esc, f);
  } else if (d === 'neon' || d === 'resplandor') {
    g.shadowColor = d === 'neon' ? c : x.color; g.fillStyle = d === 'neon' ? c : x.color; g.shadowOffsetX = g.shadowOffsetY = 0;
    for (const b of d === 'neon' ? [70, 34, 14] : [50, 22]) { g.shadowBlur = b * (.3 + k) * esc; g.fillText(txt, X, Y); }
    g.shadowBlur = 6 * esc; trazarBase(g, { ...x, fondo: x.fondo === 'sombra' ? 'nada' : x.fondo, color: d === 'neon' ? mezcla(x.color, '#ffffff', .4) : x.color }, txt, X, Y, esc);
  } else if (d === 'difuminado') {
    const a = g.globalAlpha; g.filter = `blur(${((m.bl + s * (.02 + k * .1)) * esc).toFixed(1)}px)`; trazarBase(g, x, txt, X, Y, esc);
    g.filter = m.bl > .3 ? `blur(${(m.bl * esc).toFixed(1)}px)` : 'none'; g.shadowColor = 'transparent'; g.globalAlpha = a * .45; g.fillStyle = x.color; g.fillText(txt, X, Y);
  } else if (d === 'hueco') { trazarBase(g, { ...x, cG: 0 }, txt, X, Y, esc, null, s * (.015 + k * .035)); }
  else if (d === 'relieve') { const n = Math.max(2, Math.round(s * (.03 + k * .13))); g.fillStyle = c; for (let i = n; i > 0; i--) g.fillText(txt, X + i * .7, Y + i); trazarBase(g, { ...x, fondo: 'nada', som: false }, txt, X, Y, esc); }
  else if (d === 'doble') { const o = s * (.015 + k * .06), a = g.globalAlpha; g.globalAlpha = a * .9; g.fillStyle = c; g.fillText(txt, X - o, Y - o * .3); g.fillStyle = mezcla('#' + [1, 3, 5].map(i => (255 - parseInt(c.substr(i, 2), 16)).toString(16).padStart(2, '0')).join(''), '#20e6ff', .5); g.fillText(txt, X + o, Y + o * .3); g.globalAlpha = a; trazarBase(g, x, txt, X, Y, esc); }
  g.restore();
}
// Copia invertida bajo el texto, que se desvanece
function dibujarReflejo(g, x, escribir, base, alto) {
  const k = fuerzaDis(x), f = g.createLinearGradient(0, base, 0, base - alto * .95), [r, v, a] = [1, 3, 5].map(i => parseInt(x.color.substr(i, 2), 16));
  f.addColorStop(0, `rgba(${r},${v},${a},${.15 + k * .6})`); f.addColorStop(1, `rgba(${r},${v},${a},0)`);
  g.save(); g.translate(0, base * 2); g.scale(1, -1); g.shadowColor = 'transparent'; escribir((t, X, Y) => { g.fillStyle = f; g.fillText(t, X, Y); }); g.restore();
}
function dibujarDestellos(g, x, esc, { x0, y0, w, h, s, u }) {
  const k = fuerzaDis(x), n = Math.round(5 + k * 14), semilla = [...String(x.id)].reduce((a, c) => a + c.charCodeAt(0), 0), a = g.globalAlpha; g.save(); g.fillStyle = g.shadowColor = colorDis(x); g.shadowOffsetX = g.shadowOffsetY = 0;
  for (let i = 0; i < n; i++) {
    const v = u * (.5 + sorteo(i + semilla) * .4) + sorteo(i * 3 + semilla), c = Math.floor(v), b = Math.sin((v - c) * Math.PI) ** 2, z = semilla + i * 17 + c * 101, r = Math.min(46, s * (.12 + sorteo(z) * .3)) * b * (.6 + k * .6); if (r < 1) continue;
    const X = x0 + sorteo(z + 1) * w, Y = y0 + sorteo(z + 2) * h, q = r * .09; g.globalAlpha = a * lim(b * 1.6); g.shadowBlur = r * .8 * esc;
    g.beginPath(); for (let j = 0; j < 8; j++) { const o = j * Math.PI / 4, l = j % 2 ? q * 1.6 : j % 4 ? r * .7 : r; g[j ? 'lineTo' : 'moveTo'](X + Math.sin(o) * l, Y - Math.cos(o) * l); } g.closePath(); g.fill();
  }
  g.restore();
}

const controlesDiseno = x => { const d = disDe(x), o = DISENOS[d]; return `<div class="grupo"><h3>Diseño</h3><div class="disenos" role="group" aria-label="Diseño de la letra">${Object.entries(DISENOS).map(([k, v]) => `<button data-a="dis" data-v="${k}" aria-pressed="${k === d}"><canvas data-dis="${k}" width="184" height="104" aria-hidden="true"></canvas><small>${v.n}</small></button>`).join('')}</div>
  ${d && !METAL[d] ? cRan('dI', 'Intensidad', { dI: fuerzaDis(x) }, 0, 1, .05, '%') : ''}${o.c ? cColor('dC', 'Color del diseño', colorDis(x)) : ''}</div>`; };
function vestirDisenos() { // muestras pequeñas, hechas con el mismo dibujo del video
  const x = item(), l = $$('[data-dis]'); if (!l.length || sel?.t !== 'texto') return;
  for (const c of l) {
    const k = c.dataset.dis, q = c.getContext('2d'), e = .62; q.setTransform(1, 0, 0, 1, 0, 0); q.fillStyle = claro(x.color) || METAL[k] ? '#2a1c3b' : '#cfc3dd'; q.fillRect(0, 0, 184, 104);
    q.setTransform(e, 0, 0, e, 92 - W / 2 * e, (k === 'reflejo' ? 40 : 50) - H / 2 * e);
    dibujarTexto(q, { ...x, id: 'm7', tipo: 'idea', txt: 'Aa', px: k === 'reflejo' ? 84 : 104, tam: 'grande', pos: 'centro', lado: 'centro', ini: 0, d: 9, ent: 'ninguna', sal: 'ninguna', eD: 0, fondo: 'nada', som: false, cG: 0, dis: k, dC: k === disDe(x) ? x.dC : undefined, dI: k === disDe(x) ? x.dI : undefined }, 1.1);
  }
}
