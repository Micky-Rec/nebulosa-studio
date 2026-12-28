// Lista de revisión: lo que la página puede comprobar sola y lo que cada estudiante evalúa mirando su video.
// Para cambiar los criterios del curso, edita CRITERIOS. La clave de cada uno no debe repetirse.
const NIVELES = [['l', 'Logrado'], ['p', 'En proceso'], ['f', 'Falta']];
const CRITERIOS = {
  documental: [['do-tema', 'Presento el tema y mi enfoque en el primer minuto.'], ['do-fuente', 'Digo o muestro de dónde sale cada dato importante.'], ['do-voces', 'Cada persona entrevistada aparece con su nombre y su rol.'], ['do-hecho', 'Se distingue qué es un hecho y qué es una opinión.']],
  videoblog: [['vb-gancho', 'Los primeros 5 segundos dan una razón para seguir mirando.'], ['vb-razon', 'Apoyo mi opinión o experiencia con 2 ejemplos o razones.'], ['vb-camara', 'Hablo mirando a la cámara, con volumen y ritmo claros.'], ['vb-cierre', 'El cierre retoma la idea principal.']],
  exposicion: [['ex-tema', 'Digo el tema o la pregunta al comenzar.'], ['ex-orden', 'Ordeno las ideas y las uno con conectores.'], ['ex-apoyo', 'Cada idea tiene un ejemplo o un dato con su fuente.'], ['ex-imagen', 'Las imágenes ayudan a entender la idea que explico.']],
  videopoema: [['vp-poema', 'El poema se lee o se escucha completo, con el nombre de su autor o autora.'], ['vp-sugiere', 'Al menos 2 imágenes sugieren algo que el verso no dice.'], ['vp-ritmo', 'Los cortes siguen las pausas del poema.'], ['vp-sonido', 'La música o el silencio apoyan el tono del poema.']],
};
const COMUNES = [['co-voz', 'La voz se entiende de principio a fin.'], ['co-orto', 'Revisé la ortografía y las tildes de todos los textos.'], ['co-permiso', 'Quienes aparecen dieron su permiso. Si son menores de edad, también su familia.'], ['co-uso', 'Los videos, imágenes y música son míos o tengo permiso para usarlos.']];
const criteriosDe = p => [...CRITERIOS[p.formato], ...COMUNES, ...(p.crit || []).map(q => [q.id, q.t])];
const RELLENO = ['Título', 'Tu nombre', 'Escribe aquí el subtítulo', 'Nombre', 'Cargo u oficio', 'Idea clave', 'Escribe aquí un verso', 'Autor, título, año'];

// ---------- Lo que se comprueba solo ----------
function comprobar() { // e: 'bien', 'ojo' (conviene corregir) o 'dato'. ir: texto o instante al que lleva
  const T = total(P), F = F_(), R = [], pon = (e, t, ir) => R.push({ e, t, ir }), corto = x => '“' + x.txt.replace(/\s+/g, ' ').trim().slice(0, 28) + (x.txt.trim().length > 28 ? '…' : '') + '”';
  if (!T) return [{ e: 'dato', t: 'Aún no hay escenas. Vuelve cuando tengas una primera versión.' }];
  if (T > F.max + .05) pon('ojo', `Dura ${fmt(T)}. El máximo es ${fmt(F.max)}: acorta ${Math.ceil(T - F.max)} segundos.`); else pon('bien', `Dura ${fmt(T)}, dentro del máximo de ${fmt(F.max)}.`);
  const sin = escenas(P).find(e => e.c.media && !media.get(e.c.media)); if (sin) pon('ojo', `A la escena ${sin.i + 1} le falta su archivo.`, { t: sin.ini + .1 });
  const vis = P.textos.filter(x => x.txt.trim()), titulo = vis.find(x => x.tipo === 'titulo'), cred = vis.find(x => x.tipo === 'creditos'), hueco = vis.filter(x => x.txt.split('\n').some(l => RELLENO.includes(l.trim())));
  titulo ? pon('bien', 'Tiene título.') : pon('ojo', 'Falta el título. Agrégalo en Textos.');
  cred ? pon('bien', 'Tiene créditos.') : pon('ojo', 'Faltan los créditos: quiénes lo hicieron y qué fuentes usaron.');
  if (cred && ['documental', 'exposicion'].includes(P.formato) && !/fuente|bibliograf|referencia/i.test(cred.txt)) pon('ojo', 'Los créditos no nombran las fuentes consultadas.', { x: cred.id });
  hueco.slice(0, 3).forEach(x => pon('ojo', `Quedó texto de ejemplo sin cambiar en ${corto(x)}.`, { x: x.id }));
  const fijos = vis.filter(x => x.tipo !== 'creditos').sort((a, b) => a.ini - b.ini), rapidos = fijos.filter(x => x.txt.trim().length >= 20 && x.txt.trim().length / x.d > 17);
  rapidos.slice(0, 3).forEach(x => pon('ojo', `${corto(x)} pasa muy rápido. Déjalo al menos ${Math.ceil(x.txt.trim().length / 15)} segundos.`, { x: x.id })); if (rapidos.length > 3) pon('ojo', `Otros ${rapidos.length - 3} textos también pasan muy rápido.`);
  const tapa = fijos.find((x, i) => fijos.some((y, j) => j < i && y.pos === x.pos && y.ini + y.d - x.ini > .3)); if (tapa) pon('ojo', `${corto(tapa)} aparece encima de otro texto.`, { x: tapa.id });
  if (fijos.length && !rapidos.length && !tapa) pon('bien', 'Los textos alcanzan a leerse.');
  const g = guionDe(P); if (g.length) { const n = g.filter(escenaDe).length; pon(n === g.length ? 'bien' : 'ojo', n === g.length ? 'Todas las escenas del guion están en el video.' : `Hay ${n} de ${g.length} escenas del guion unidas al video.`); }
  return R;
}
// El sonido se mide aparte porque toma unos segundos
let medido = { k: '', r: null }, midiendo = '';
const claveS = () => JSON.stringify([P.id, P.clips, P.sonidos, P.baja]);
async function medirSonido() {
  const k = claveS(), p = structuredClone(P), ms = media, niv = b => { const d = b.getChannelData(0), n = 24000, l = []; for (let i = 0; i + n / 2 < d.length; i += n) { let s = 0, m = Math.min(n, d.length - i); for (let j = 0; j < m; j++) s += d[i + j] ** 2; l.push(Math.sqrt(s / m)); } return l; };
  const v = niv(await mezclar(p, ms, bufferDe, 'voz')), f = niv(await mezclar(p, ms, bufferDe, 'fondo')); return { k, r: juzgarSonido(v, f) };
}
function juzgarSonido(v, f) { // niveles de voz (y videos) y de fondo, cada medio segundo
  const alto = [...v].sort((a, b) => b - a)[Math.floor(v.length * .1)] || 0;
  if (Math.max(0, ...v, ...f) < .003) return [{ e: 'ojo', t: 'El video no tiene sonido.' }]; if (Math.max(0, ...v) < .003) return [{ e: 'dato', t: 'Solo hay música o efectos: no encontré voz ni sonido de los videos.' }];
  const R = [], act = v.map((q, i) => [q, f[i] || 0, i]).filter(q => q[0] > Math.max(.004, alto * .2)), tapan = act.filter(q => q[1] > q[0] * .6);
  if (alto < .025) R.push({ e: 'ojo', t: 'La voz y el sonido de los videos están muy bajos. Sube su volumen o graba más cerca del micrófono.' });
  if (tapan.length >= 3 && tapan.length > act.length * .15) R.push({ e: 'ojo', t: `La música o los efectos pueden tapar la voz desde ${fmt(tapan[0][2] / 2)}. Baja su volumen.`, ir: { t: tapan[0][2] / 2 } });
  return R.length ? R : [{ e: 'bien', t: 'La voz se escucha por sobre la música.' }];
}

// ---------- Panel ----------
const filaR = q => `<li class="r-${q.e}"><span class="r-m" aria-hidden="true">${q.e === 'bien' ? '✓' : q.e === 'ojo' ? '!' : 'i'}</span><span><span class="oculto">${{ bien: 'Bien: ', ojo: 'Revisar: ', dato: '' }[q.e]}</span>${esc(q.t)}</span>${q.ir ? `<button class="b" data-a="rIr" data-v="${q.ir.x ? 'x:' + q.ir.x : 't:' + q.ir.t}">Ver</button>` : ''}</li>`;
const cuentaR = () => { const l = criteriosDe(P), r = P.rev || {}; return [l.filter(([k]) => r[k] === 'l').length, l.filter(([k]) => r[k]).length, l.length]; };
function panelRevision() {
  const R = comprobar(), k = claveS(), s = medido.k === k ? medido.r : null, [bien, , n] = cuentaR(), rev = P.rev || {}, propios = new Set((P.crit || []).map(q => q.id)), pond = q => ({ ojo: 0, dato: 1, bien: 2 })[q.e];
  return `<div class="grupo"><h3>Lo que revisa la página</h3><ul class="r-lista">${[...R, ...(s || [])].sort((a, b) => pond(a) - pond(b)).map(filaR).join('')}</ul>${total(P) && !s ? `<button class="b" data-a="rSonido"${midiendo ? ' disabled' : ''}>${ico('sonido')}${midiendo ? 'Escuchando el video…' : 'Revisar el sonido'}</button>` : ''}</div>
  <div class="grupo"><h3>Lo que revisas tú</h3><p class="nota">Mira tu video completo y marca cada criterio. Llevas ${bien} de ${n} logrados.</p>
  ${criteriosDe(P).map(([id, t]) => `<div class="r-crit" role="group" aria-labelledby="r-${id}"><p id="r-${id}">${esc(t)}${propios.has(id) ? ` <button class="r-x" data-a="rQuita" data-v="${id}" aria-label="Quitar este criterio" title="Quitar">${ico('cerrar')}</button>` : ''}</p><div class="r-niv">${NIVELES.map(([v, m]) => `<button data-a="rNivel" data-v="${id}:${v}" data-n="${v}" aria-pressed="${rev[id] === v}">${m}</button>`).join('')}</div></div>`).join('')}</div>
  <label class="campo">Agregar un criterio de tu docente<input id="r-nuevo" maxlength="200" autocomplete="off" placeholder="Ej.: Uso 3 conectores distintos"></label><button class="b linea" data-a="rMas">${ico('mas')}Agregar criterio</button>
  <label class="campo">¿Qué vas a mejorar y cómo?<textarea id="r-mejora" data-r="mejora" rows="3" maxlength="1000">${esc(P.mejora || '')}</textarea></label>
  <button class="b linea" data-a="rImprime">${ico('guion')}Imprimir o guardar en PDF</button>`;
}
$('#panel').addEventListener('input', ev => { if (ev.target.dataset.r) { P.mejora = ev.target.value; guardarLuego(); } });
$('#panel').addEventListener('change', ev => { if (ev.target.dataset.r) cambio(false); });
$('#panel').addEventListener('keydown', ev => { if (ev.target.id === 'r-nuevo' && ev.key === 'Enter') { ev.preventDefault(); ACC.rMas(); } });
Object.assign(ACC, {
  rNivel(v) { const [id, n] = v.split(':'), r = P.rev = { ...P.rev }; if (r[id] === n) delete r[id]; else r[id] = n; cambio(); },
  rMas() { const c = $('#r-nuevo'), t = c.value.trim(); if (!t) { c.focus(); return aviso('Escribe primero el criterio.', 2500); } if ((P.crit || []).length >= 12) return aviso('Puedes agregar hasta 12 criterios.'); P.crit = [...(P.crit || []), { id: 'x-' + nid(), t }]; cambio(); $('#r-nuevo').focus(); },
  rQuita(v) { P.crit = P.crit.filter(q => q.id !== v); if (P.rev) { P.rev = { ...P.rev }; delete P.rev[v]; } cambio(); },
  rIr(v) { if (v[0] === 't') { document.body.classList.remove('hoja'); return ir(+v.slice(2)); } const x = P.textos.find(q => q.id === v.slice(2)); if (!x) return; parte = 'texto'; sel = { t: 'texto', id: x.id }; ir(x.ini + Math.min(x.d / 2, 2)); pintar(true); },
  async rSonido() { if (midiendo) return; if (andando) pausar(); const de = midiendo = P.id; pintarPanel(); try { const m = await medirSonido(); if (P?.id === de) medido = m; } catch { if (P?.id === de) aviso('No se pudo revisar el sonido de este video.'); } midiendo = ''; if (P && !sel && pest === 'guion') pintarPanel(); },
  rImprime() {
    const r = P.rev || {}, [b, , n] = cuentaR(), s = medido.k === claveS() ? medido.r : [], ojo = [...comprobar(), ...s].filter(q => q.e === 'ojo');
    imprimir('Lista de revisión', `<table class="i-rev"><thead><tr><th>Criterio</th>${NIVELES.map(q => `<th>${q[1]}</th>`).join('')}</tr></thead><tbody>${criteriosDe(P).map(([k, t]) => `<tr><td>${esc(t)}</td>${NIVELES.map(q => `<td>${r[k] === q[0] ? '✕' : ''}</td>`).join('')}</tr>`).join('')}</tbody></table><p>Logrados: ${b} de ${n}.</p>${ojo.length ? `<h2>Avisos de la página</h2><ul>${ojo.map(q => `<li>${esc(q.t)}</li>`).join('')}</ul>` : ''}<h2>¿Qué voy a mejorar y cómo?</h2><p class="i-caja">${esc(P.mejora || '')}</p><h2>Comentario de mi docente</h2><p class="i-caja"></p>`);
  },
});
function abrirRevision() { dlg.close(); vistaG = 'rev'; pest = 'guion'; sel = null; firma = ''; document.body.classList.add('hoja'); pintar(true); }
function resumenRevision() { // aparece antes de descargar. Avisa, pero no impide seguir
  const o = [...comprobar(), ...(medido.k === claveS() ? medido.r : [])].filter(q => q.e === 'ojo'), [, m, n] = cuentaR(), f = n - m;
  return `<div class="r-caja"><h3>${o.length ? 'Antes de descargar, revisa esto' : 'La página no encontró problemas'}</h3>${o.length ? `<ul class="r-lista">${o.slice(0, 4).map(q => filaR({ ...q, ir: null })).join('')}</ul>` : ''}${o.length > 4 ? `<p>Y ${o.length - 4} más.</p>` : ''}<p>${f ? `Te ${f === 1 ? 'queda 1 criterio' : `quedan ${f} criterios`} por marcar.` : 'Ya marcaste todos los criterios.'}</p><button class="b" id="d-rev">Abrir la lista de revisión</button></div>`;
}
