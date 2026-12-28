// Vista previa al elegir: la animación, la letra, el diseño o la transición se ven moviéndose en la pantalla
// sin tocar el proyecto. Al pasar el mouse se prueba; al hacer clic se aplica y se muestra una vez.
let previa = null;
const quietud = matchMedia('(prefers-reduced-motion: reduce)');
const duraEntrada = x => { const q = Math.min(x.eD, x.d * .45), l = x.txt.replace(/\n/g, ''); return x.ent === 'rodar' ? x.d : x.ent === 'maquina' ? Math.min(x.d * .7, l.length * .065) : x.ent === 'palabras' ? Math.min(x.d * .7, x.txt.split(/[ \n]/).length * .28) + .4 : x.ent === 'ninguna' ? 0 : q; };
const duraSalida = x => Math.min(x.eD * .8, x.d * .4);
const cercana = () => { const es = escenas(P).slice(1); return es.length ? es.reduce((a, e) => Math.abs(e.ini - cur) < Math.abs(a.ini - cur) ? e : a).i : 0; };
function verPrevia(o, una = false) {
  if (!P || andando || grab) return; const c0 = previa?.c0 ?? cur;
  if (o.tipo === 'tr') { if (!P.clips[o.i] || !o.i) return; const e = escenas({ ...P, clips: conCambio(P.clips, P.clips[o.i].id, o.cambios) })[o.i]; cur = e.ini + e.ov / 2; }
  const nueva = !previa; previa = { ...o, una, c0, t0: performance.now() }; if (nueva) requestAnimationFrame(pasoPrevia);
}
const conCambio = (l, id, c) => l.map(q => q.id === id ? { ...q, ...c } : q);
function pasoPrevia() { if (!previa) return; if (andando || !P) { previa = null; return; } cuadro(); requestAnimationFrame(pasoPrevia); }
function detenerPrevia(volver = true) { if (!previa) return; if (volver && previa.tipo === 'tr') cur = previa.c0; previa = null; dibujarLuego(); }
function pintarPrevia(t, fu) { // la llama cuadro(): devuelve true si dibujó
  const p = previa; if (!p || andando) return false; let s = (performance.now() - p.t0) / 1000, vuelta;
  const fin = () => { if (p.una && s >= vuelta) { previa = null; return true; } s %= vuelta; };
  if (p.tipo === 'tr') {
    const q = { ...P, clips: conCambio(P.clips, P.clips[p.i]?.id, p.cambios) }, e = escenas(q)[p.i]; if (!e) { previa = null; return false; }
    if (!fu.has(e.c.id) && !e.c.color || !fu.has(q.clips[p.i - 1].id) && !q.clips[p.i - 1].color) if (s < 1.5) { p.espera = 1; return false; } else if (p.espera) { p.espera = 0; }
    if (p.espera) { p.espera = 0; p.t0 = performance.now(); s = 0; }
    vuelta = e.ov + 1.1; if (fin()) return false; dibujar(g, q, lim(e.ini - .5 + s, 0, e.fin - .02), fu); return true;
  }
  const o = P.textos.find(x => x.id === p.id); if (!o) { previa = null; return false; }
  let x = { ...o, ...p.cambios }, u;
  if (p.modo === 'ent') { const dE = duraEntrada(x); vuelta = Math.min(x.d, dE + .9); if (fin()) return false; u = s; }
  else if (p.modo === 'sal') { const dS = duraSalida(x); vuelta = dS + .75; if (fin()) return false; u = Math.min(x.d - .001, Math.max(0, x.d - dS - .35) + s); if (x.sal === 'ninguna' && s > dS + .35) u = x.d; }
  else { vuelta = DISENOS[disDe(x)].mov ? 4.4 : 1.2; if (fin()) return false; if (x.ent === 'rodar') u = x.d * .4; else { x = { ...x, ent: 'ninguna', sal: 'ninguna', d: 99 }; u = s + .01; } }
  x.ini = t - u; dibujar(g, { ...P, textos: P.textos.map(q => q.id === o.id ? x : q) }, t, fu); return true;
}
// Qué se prueba con cada botón
function pruebaDe(b) {
  const { a, v } = b.dataset, x = item(), T = (modo, cambios) => sel?.t === 'texto' ? { tipo: 'texto', id: x.id, modo, cambios } : null, R = cambios => ({ tipo: 'tr', i: sel ? P.clips.indexOf(x) : cercana(), cambios });
  return a === 'ent' ? T('ent', { ent: v }) : a === 'sal' ? T('sal', { sal: v }) : a === 'fuente' ? T('dis', { fuente: v }) : a === 'dis' ? T('dis', { dis: v, dC: undefined, dI: undefined }) : a === 'color' ? T('dis', { color: v }) : a === 'tr' || a === 'todas' ? R({ tr: v }) : a === 'vel' ? R({ trD: +v }) : null;
}
let sobre = null;
$('#panel').addEventListener('pointerover', ev => { if (ev.pointerType !== 'mouse' || quietud.matches) return; const b = ev.target.closest('[data-a]'); if (b === sobre) return; sobre = b; const o = b && !b.disabled && pruebaDe(b); if (o) verPrevia(o); else if (previa && !previa.una) detenerPrevia(); });
$('#panel').addEventListener('pointerleave', () => { sobre = null; if (previa && !previa.una) detenerPrevia(); });
const verEntrada = () => verPrevia({ tipo: 'texto', id: item().id, modo: 'ent' }, true), verSalida = () => verPrevia({ tipo: 'texto', id: item().id, modo: 'sal' }, true), verDiseno = () => verPrevia({ tipo: 'texto', id: item().id, modo: 'dis' }, true);
const verTransicion = i => verPrevia({ tipo: 'tr', i, cambios: {} }, true);
