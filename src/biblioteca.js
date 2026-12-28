// Biblioteca de sonidos: catálogo, buscador, categorías y reproductor de vista previa
const CATEGORIAS = {
  musica: { alegre: 'Alegre', tranquila: 'Tranquila', emotiva: 'Emotiva', misterio: 'Misterio', epica: 'Épica', ritmo: 'Con ritmo' },
  efectos: { transicion: 'Transiciones', golpe: 'Golpes', aviso: 'Avisos', humor: 'Humor y fiesta', ambiente: 'Ambiente', objeto: 'Objetos', tecno: 'Tecnología', cortina: 'Cortinas' },
};
const CAT_PROPIOS = { amanecer: 'emotiva', archivo: 'misterio', horizonte: 'epica', tarde: 'tranquila', derrape: 'ritmo', barrio: 'ritmo', fiesta: 'alegre', patio: 'alegre', azotea: 'ritmo', foco: 'tranquila', cafe: 'tranquila', autopista: 'ritmo', niebla: 'tranquila', vals: 'emotiva', carta: 'emotiva',
  'fx-barrido': 'transicion', 'fx-rapido': 'transicion', 'fx-pop': 'aviso', 'fx-ding': 'aviso', 'fx-clic': 'aviso', 'fx-acierto': 'aviso', 'fx-error': 'aviso', 'fx-golpe': 'golpe', 'fx-subida': 'transicion', 'fx-disco': 'humor', 'fx-glitch': 'tecno', 'fx-trombon': 'humor', 'fx-redoble': 'humor', 'fx-aplausos': 'humor', 'fx-caja': 'objeto', 'fx-obturador': 'objeto', 'fx-maquina': 'objeto', 'fx-rebobinar': 'tecno', 'fx-suspenso': 'golpe', 'fx-campana': 'objeto', 'fx-latido': 'ambiente', 'fx-lluvia': 'ambiente', 'fx-mar': 'ambiente', 'fx-viento': 'ambiente', 'fx-fogata': 'ambiente', 'fx-pajaros': 'ambiente', 'fx-grillos': 'ambiente', 'fx-estatica': 'ambiente' };
const propio = (s, k, tipo, d) => ({ k, tipo, n: s.n, e: s.e, f: s.f, d, bucle: s.bucle, c: CAT_PROPIOS[k], a: 'Nebulosa Studio', t: '' });
const BIBLIOTECA = [
  ...CATALOGO.map(s => ({ ...s, k: s.id, tipo: s.mus ? 'musica' : 'efectos' })),
  ...MUSICA.map(m => propio(m, m.id, 'musica', 1920 / m.bpm)), ...EFECTOS.map(e => propio(e, 'fx-' + e.id, 'efectos', e.d)),
];
const enBiblioteca = k => BIBLIOTECA.find(s => s.k === k);

// Las grabaciones CC0 viajan dentro de la página, en Opus. Se leen solo cuando hacen falta.
let datosSonido = null;
async function grabacion(id) {
  if (!document.getElementById('d-sonidos') && !datosSonido && document.readyState === 'loading') await new Promise(r => addEventListener('DOMContentLoaded', r, { once: true }));
  if (!datosSonido) { const e = document.getElementById('d-sonidos'); datosSonido = JSON.parse(e.textContent); e.remove(); }
  if (!Object.hasOwn(datosSonido, id)) throw new Error('Falta un sonido de la biblioteca');
  const s = atob(datosSonido[id]), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i);
  return new OfflineAudioContext(2, 1, 48000).decodeAudioData(u.buffer);
}

const llano = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
let busca = '', cat = '';
function hallar(tipo) {
  const ps = llano(busca).split(/\s+/).filter(Boolean);
  return BIBLIOTECA.filter(s => s.tipo === tipo && (!cat || s.c === cat || !CATEGORIAS[tipo][cat]) && (!ps.length || (s.h ||= llano([s.n, s.e, s.t, s.a, CATEGORIAS[tipo][s.c], ...s.f.map(f => FORMATOS[f].n)].join(' '))) && ps.every(p => s.h.includes(p))));
}
const segs = d => d < 10 ? d.toFixed(1).replace('.', ',') + ' s' : fmt(d);
function filaSonido(s, k) { const on = prueba?.k === k; return `<div class="sonido"><button class="b ico${on ? ' on' : ''}" data-a="probar" data-v="${esc(k)}" aria-label="Escuchar ${esc(s.n)}">${ico(on ? 'pausa' : 'play')}</button><div><b>${esc(s.n)}</b><small>${esc(s.e)}${s.d ? `<br>${segs(s.d)}${s.a ? ', ' + esc(s.a) : ''}` : ''}</small></div><button class="b" data-a="sonar" data-v="${esc(k)}" aria-label="Agregar ${esc(s.n)} a la línea de tiempo">Agregar</button></div>`; }
function listaSonidos() {
  const l = hallar(sub), otro = sub === 'musica' ? 'efectos' : 'musica', filas = q => `<div class="grupo">${q.map(s => filaSonido(s, s.k)).join('')}</div>`;
  const m = busca.trim() ? hallar(otro).length : 0, ir = m ? `<button class="b" data-a="sub" data-v="${otro}">Ver ${m} en ${otro === 'musica' ? 'Música' : 'Efectos'}</button>` : '';
  if (!l.length) return `<p class="nota">No hay ${sub === 'musica' ? 'música' : 'efectos'} con esa búsqueda. Prueba con otra palabra o categoría.</p>${ir}`;
  if (busca.trim() || cat) return `<p class="nota" role="status">${l.length === 1 ? '1 resultado' : l.length + ' resultados'}</p>${filas(l)}${ir}`;
  const si = l.filter(s => s.f.includes(P.formato)), no = l.filter(s => !s.f.includes(P.formato));
  return `<h3>Para ${F_().n.toLowerCase()}</h3>${filas(si)}${no.length ? `<h3>Otros estilos</h3>${filas(no)}` : ''}`;
}
const chips = () => [['', 'Todas'], ...Object.entries(CATEGORIAS[sub])].map(([k, n]) => `<button data-a="cat" data-v="${k}" aria-pressed="${k === cat}">${n}</button>`).join('');
const panelBiblioteca = () => `<label class="campo buscar"><span class="oculto">Buscar sonidos</span><input id="busca-s" type="search" autocomplete="off" maxlength="60" placeholder="Buscar: lluvia, alegre, reloj…" value="${esc(busca)}"></label><div class="chips" role="group" aria-label="Categorías">${chips()}</div><div id="lista-s" class="grupo">${listaSonidos()}</div>
  <p class="nota">Puedes usarlos sin pedir permiso: son creaciones propias o grabaciones de dominio público (CC0).</p><button class="b linea" data-a="licencias">Ver autores y licencias</button>`;
$('#panel').addEventListener('input', ev => { if (ev.target.id === 'busca-s') { busca = ev.target.value; $('#lista-s').innerHTML = listaSonidos(); } });

// ---------- Reproductor de vista previa ----------
let prueba = null, rep = null, volEscucha = .8; // prueba: lo que suena ahora. rep: lo cargado en el reproductor
const repHTML = () => rep ? `<div id="repro" role="group" aria-label="Vista previa del sonido"><div class="fila"><button class="b ico" data-a="repro" aria-label="Reproducir o pausar la vista previa">${ico(prueba ? 'pausa' : 'play')}</button><div class="rep-n"><b>${esc(rep.n)}</b><small id="r-t"></small></div><button class="b primario" data-a="sonar" data-v="${esc(rep.k)}">Agregar</button></div>
  <div class="rep-2"><div class="onda"><canvas id="r-onda" width="560" height="72" aria-hidden="true"></canvas><input id="r-pos" type="range" min="0" max="1" step="0.001" value="0" aria-label="Posición de la vista previa"></div><label class="r-vol" title="Volumen de escucha">${ico('volumen')}<input id="r-vol" type="range" min="0" max="1" step="0.05" value="${volEscucha}" aria-label="Volumen de escucha"></label></div></div>` : '';
function dibujarOnda(c, buf, a = 0, b = 1, q = null) { // a y b: tramo elegido (0 a 1). q: avance
  const x = c.getContext('2d'), w = c.width, h = c.height, d = buf.getChannelData(0), n = Math.floor(w / 4), paso = d.length / n; x.clearRect(0, 0, w, h);
  if (buf.ondaN !== n) { const s = Math.max(1, Math.floor(paso / 200)); buf.onda = Array.from({ length: n }, (_, i) => { let m = 0; for (let j = Math.floor(i * paso); j < (i + 1) * paso; j += s) m = Math.max(m, Math.abs(d[j] || 0)); return m; }); const t = Math.max(...buf.onda) || 1; buf.onda = buf.onda.map(v => v / t); buf.ondaN = n; }
  buf.onda.forEach((v, i) => { const u = (i + .5) / n; x.fillStyle = u < a || u > b ? '#4b3b5c' : q != null && u > q ? '#7d5fa3' : '#d6aaff'; const k = Math.max(3, v * (h - 6)); x.fillRect(i * 4, (h - k) / 2, 3, k); });
}
const posRep = () => prueba ? Math.min(prueba.b, prueba.p0 + (ac.currentTime - prueba.t0)) : rep?.pos || 0;
function pintarRep() {
  const c = $('#r-onda'); if (!rep || !c) return; const T = rep.buf?.duration || 0, t = posRep(); $('#r-t').textContent = T ? `${fmt(t, 1)} / ${fmt(T, 1)}` : 'Cargando…';
  if (T) { dibujarOnda(c, rep.buf, 0, 1, t / T); if (document.activeElement !== $('#r-pos') || prueba) $('#r-pos').value = t / T; $('#r-pos').setAttribute('aria-valuetext', fmt(t, 1)); }
}
function marcas() { $$('.sonido [data-a=probar]').forEach(b => { const on = prueba?.k === b.dataset.v; b.classList.toggle('on', on); b.innerHTML = ico(on ? 'pausa' : 'play'); }); const r = $('#repro [data-a=repro]'); if (r) r.innerHTML = ico(prueba ? 'pausa' : 'play'); const e = $('#r-tramo'); if (e) e.innerHTML = ico(prueba?.k === 'tramo' ? 'pausa' : 'play') + (prueba?.k === 'tramo' ? 'Pausar' : 'Escuchar el recorte'); const z = $('#b-voz'); if (z) z.innerHTML = ico(prueba?.k === 'voz' ? 'pausa' : 'play') + (prueba?.k === 'voz' ? 'Pausar' : 'Escuchar la voz'); }
function pararMuestra() { if (!prueba) return; const p = prueba; if (rep && p.k === rep.k) rep.pos = posRep(); prueba = null; p.v?.disconnect(); try { p.n?.stop(); } catch {} marcas(); pintarRep(); }
// Suena un tramo del audio, con su volumen y fundidos si corresponde
function tocar(k, buf, { a = 0, b = buf.duration, vol = volEscucha, fi = 0, fo = 0, paso } = {}) {
  pararMuestra(); if (andando) pausar(); audio(); const n = ac.createBufferSource(), v = ac.createGain(), t = ac.currentTime + .02, d = b - a; n.buffer = buf; fi = Math.min(fi, d); fo = Math.min(fo, d);
  if (fi || fo) { const m = Math.max(2, Math.ceil(d * 20)); v.gain.value = 0; v.gain.setValueCurveAtTime(Float32Array.from({ length: m }, (_, i) => { const u = d * i / (m - 1); return vol * (fi ? lim(u / fi) : 1) * (fo ? lim((d - u) / fo) : 1); }), t, d); } else v.gain.value = vol;
  n.connect(v).connect(salida); n.start(t, a, d); const p = prueba = { k, n, v, p0: a, b, t0: t };
  n.onended = () => { if (prueba === p) { pararMuestra(); if (rep?.k === k) rep.pos = 0; pintarRep(); paso?.(null); } };
  const m = () => { if (prueba !== p) return; pintarRep(); paso?.(posRep()); requestAnimationFrame(m); }; marcas(); m();
}
async function probar(s) {
  const k = s.lib || 'm:' + s.media; if (prueba?.k === k) return pararMuestra(); pararMuestra(); audio();
  if (rep?.k !== k) { const r = rep = { k, n: s.lib ? enBiblioteca(k).n : media.get(s.media).nombre, pos: 0, buf: null }; ponRep(); try { r.buf = await bufferDe(s); } catch { if (rep === r) { rep = null; ponRep(); } return aviso('No se pudo leer ese audio.'); } if (rep !== r) return; }
  if (rep.buf) tocar(k, rep.buf, { a: rep.pos < rep.buf.duration - .05 ? rep.pos : 0 });
}
function ponRep() { $('#repro')?.remove(); if (!sel && pest === 'sonido') $('#panel').insertAdjacentHTML('beforeend', repHTML()); pintarRep(); }
$('#panel').addEventListener('input', ev => {
  if (ev.target.id === 'r-vol') { volEscucha = +ev.target.value; if (prueba?.v) prueba.v.gain.value = volEscucha; }
  if (ev.target.id === 'r-pos' && rep?.buf) { const s = !!prueba; pararMuestra(); rep.pos = ev.target.value * rep.buf.duration; if (s) tocar(rep.k, rep.buf, { a: Math.min(rep.pos, rep.buf.duration - .05) }); else pintarRep(); }
});
const LICENCIAS = () => `${cab('Autores y licencias')}<p>Todo lo que ofrece la biblioteca se puede usar y compartir en tus videos.</p><ol class="pasos">${[
  ['Música y efectos de Nebulosa Studio', 'Creados para esta página, sin grabaciones de terceros.'],
  ['Ben Burnes (Abstraction)', 'Música grabada, papeles, silbatos y vinilos. Dominio público, CC0 1.0. abstractionmusic.com'],
  ['Kenney', 'Cortinas, golpes y puertas. Dominio público, CC0 1.0. kenney.nl'],
  ['Wyzowl, SFX Kit', 'Transiciones, avisos y objetos. Dominio público, CC0 1.0. github.com/wyzowl/sfx-kit'],
  ['Letras de Google Fonts', TIPOGRAFIAS.map(t => t.f).join(', ') + '. Licencia abierta OFL 1.1; Special Elite, Apache 2.0.'],
].map(([t, d], i) => `<li><span>${dosCifras(i + 1)}</span><div><h3>${t}</h3><p>${d}</p></div></li>`).join('')}</ol>${nota('Con CC0 no es obligatorio nombrar al autor, pero es un buen gesto ponerlo en los créditos.')}`;
