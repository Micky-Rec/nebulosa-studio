// Guion por escenas: qué se ve y qué se oye en cada una. Se guarda en P.guion y puede unirse a las escenas del video.
let vistaG = 'guion';
const PLANOS = [['', 'Por decidir'], ['general', 'General: se ve el lugar'], ['entero', 'Entero: cuerpo completo'], ['medio', 'Medio: de la cintura arriba'], ['primer', 'Primer plano: el rostro'], ['detalle', 'Detalle: un objeto o gesto'], ['pantalla', 'Texto, foto o dibujo']];
const PISTAS_G = {
  documental: ['La feria a primera hora, los puestos armándose', 'Voz: “Cada sábado, Rosa llega a las cinco”. Ruido de la feria'],
  videoblog: ['Yo frente a la cámara, en el patio', 'Voz: “Esto no me lo esperaba”. Música suave'],
  exposicion: ['Un dibujo del ciclo del agua', 'Voz: “Primero, el sol calienta el mar”'],
  videopoema: ['Una mano que suelta arena', 'El primer verso, leído lento. Viento'],
};
const guionDe = p => p.guion || [], escenaDe = q => q.clip && P.clips.find(c => c.id === q.clip);
const filaG = o => ({ id: nid(), ve: '', oye: '', plano: '', d: 5, clip: '', ...o });
const planeado = () => guionDe(P).reduce((s, q) => s + q.d, 0);
const totalG = () => { const n = planeado(), m = F_().max; return `${guionDe(P).length === 1 ? '1 escena' : guionDe(P).length + ' escenas'}, ${fmt(n)} de ${fmt(m)}${n > m ? `. Te pasas por ${fmt(n - m)}` : ''}`; };
function tarjetaG(q, i, n) {
  const c = escenaDe(q), e = c && escenas(P).find(z => z.c === c), [pv, po] = PISTAS_G[P.formato], B = (a, ic, t, no) => `<button class="b ico" data-a="${a}" data-v="${q.id}" aria-label="${t} la escena ${i + 1}" title="${t}"${no ? ' disabled' : ''}>${ico(ic)}</button>`;
  const T = (k, t, p) => `<label class="campo">${t}<textarea id="g-${k}-${q.id}" data-g="${k}" data-id="${q.id}" rows="2" maxlength="1000" placeholder="${i ? '' : 'Ej.: ' + p}">${esc(q[k])}</textarea></label>`;
  return `<article class="g-esc" aria-label="Escena ${i + 1} del guion"><div class="g-cab"><h3>Escena ${i + 1}</h3>${B('gSube', 'subeG', 'Subir', !i)}${B('gBaja', 'bajaG', 'Bajar', i === n - 1)}${B('gQuita', 'borrar', 'Eliminar')}</div>
    ${T('ve', 'Se ve', pv)}${T('oye', 'Se oye', po)}
    <div class="g-dos"><label class="campo">Plano<select id="g-pl-${q.id}" data-g="plano" data-id="${q.id}">${opts(PLANOS, q.plano)}</select></label><label class="campo">Dura (s)<input id="g-d-${q.id}" data-g="d" data-id="${q.id}" type="number" min="1" max="300" step="1" value="${q.d}"></label></div>
    <label class="campo">Escena del video<select id="g-cl-${q.id}" data-g="clip" data-id="${q.id}">${opts([['', 'Aún sin grabar'], ...escenas(P).filter(z => z.c.media).map(z => [z.c.id, `${z.i + 1}. ${media.get(z.c.media)?.nombre || 'Sin archivo'} (${fmt(z.d)})`].map(esc))], c ? c.id : '')}</select></label>
    ${e ? `<button class="b linea" data-a="gIr" data-v="${q.id}">${ico('play')}Ir a la escena (${valor(e.d, 's')})</button>` : ''}</article>`;
}
function panelGuion() {
  const seg = `<h2>Guion</h2><div class="seg">${botones([['guion', 'Por escenas'], ['rev', 'Revisión']], vistaG, 'vistaG')}</div>`; if (vistaG === 'rev') return seg + panelRevision();
  const l = guionDe(P), con = P.clips.filter(c => c.media), usados = new Set(l.map(q => q.clip)), sueltas = con.filter(c => !usados.has(c.id)).length, libres = l.filter(q => !escenaDe(q)).length;
  return seg + (l.length ? `<p class="nota" id="g-total">${totalG()}</p>` : `<p class="nota">Divide tu historia en escenas. En cada una, anota qué se ve y qué se oye.</p>`) +
    l.map((q, i) => tarjetaG(q, i, l.length)).join('') +
    `<button class="b${l.length ? '' : ' primario'}" data-a="gMas"${l.length >= 60 ? ' disabled' : ''}>${ico('mas')}Agregar escena</button>` +
    (!l.length && con.length ? '<button class="b linea" data-a="gDesde">Partir de las escenas del video</button>' : '') +
    (libres && sueltas ? '<button class="b linea" data-a="gUnir">Unir con el video, en orden</button>' : '') +
    (l.length ? `<button class="b linea" data-a="gImprime">${ico('guion')}Imprimir o guardar en PDF</button>` : '');
}
PANEL.guion = panelGuion;
$('#panel').addEventListener('input', ev => {
  const c = ev.target, k = c.dataset.g; if (!k) return; const q = guionDe(P).find(z => z.id === c.dataset.id); if (!q) return;
  if (k === 'd') { const v = parseFloat(c.value); if (!isFinite(v)) return; q.d = lim(v, 1, 300); $('#g-total').textContent = totalG(); } else q[k] = c.value; guardarLuego();
});
$('#panel').addEventListener('change', ev => { const k = ev.target.dataset.g; if (k) cambio(k === 'clip' || k === 'd'); });
const moverG = (id, d) => { const l = P.guion, i = l.findIndex(q => q.id === id), [q] = l.splice(i, 1); l.splice(i + d, 0, q); cambio(); };
Object.assign(ACC, {
  vistaG(v) { vistaG = v; firma = ''; pintarPanel(); },
  gMas() { const q = filaG(); (P.guion ||= []).push(q); cambio(); const t = $('#g-ve-' + q.id); t.closest('.g-esc').scrollIntoView({ block: 'nearest' }); t.focus({ preventScroll: true }); },
  gSube: v => moverG(v, -1), gBaja: v => moverG(v, 1),
  gQuita(v) { const q = P.guion.find(z => z.id === v); P.guion = P.guion.filter(z => z !== q); cambio(); if (q.ve || q.oye) aviso('Escena quitada del guion. Puedes deshacer con la flecha.', 4000); },
  gIr(v) { const c = escenaDe(P.guion.find(q => q.id === v)), e = escenas(P).find(z => z.c === c); if (e) { document.body.classList.remove('hoja'); ir(e.ini + e.ov + .02); $('#tiempo').scrollLeft = Math.max(0, e.ini * pps - 40); } },
  gDesde() { P.guion = escenas(P).filter(e => e.c.media).slice(0, 60).map(e => filaG({ d: Math.max(1, Math.round(e.d)), clip: e.c.id })); cambio(); },
  gUnir() { const u = new Set(P.guion.map(q => q.clip)), l = P.clips.filter(c => c.media && !u.has(c.id)); for (const q of P.guion) if (!escenaDe(q) && l.length) q.clip = l.shift().id; cambio(); aviso('Listo. Revisa que cada escena quedó con su video.', 4000); },
  gImprime() { imprimir('Guion', `<p>Duración planeada: ${fmt(planeado())}. Máximo para ${F_().n.toLowerCase()}: ${fmt(F_().max)}.</p><table><thead><tr><th>N.º</th><th>Se ve</th><th>Se oye</th><th>Plano</th><th>Dura</th></tr></thead><tbody>${P.guion.map((q, i) => `<tr><td>${i + 1}</td><td>${esc(q.ve)}</td><td>${esc(q.oye)}</td><td>${q.plano ? PLANOS.find(z => z[0] === q.plano)[1].split(':')[0] : ''}</td><td>${valor(q.d, 's').replace(',0', '')}</td></tr>`).join('')}</tbody></table>`); },
});
// Hoja para imprimir o guardar en PDF
document.body.insertAdjacentHTML('beforeend', '<div id="impreso" hidden></div>');
function imprimir(t, h) {
  const z = $('#impreso'), antes = document.title; z.innerHTML = `<h1>${esc(P.nombre)}</h1><p class="i-sub">${t}. ${F_().n}</p><p class="i-datos"><span>Nombre:</span><span>Curso:</span><span>Fecha:</span></p>${h}`;
  document.title = `${t} - ${limpio(P.nombre)}`; addEventListener('afterprint', () => { document.title = antes; }, { once: true }); print();
}
function limpiarGuion(p) { // la copia puede venir de otra persona
  const txt = (v, n) => String(v ?? '').slice(0, n), idOk = v => /^[\w-]{1,40}$/.test(v);
  if ('guion' in p) p.guion = (Array.isArray(p.guion) ? p.guion : []).slice(0, 60).filter(q => q && idOk(q.id)).map(q => ({ id: q.id, ve: txt(q.ve, 1000), oye: txt(q.oye, 1000), plano: PLANOS.some(z => z[0] === q.plano) ? q.plano : '', d: lim(+q.d || 5, 1, 300), clip: p.clips.some(c => c.id === q.clip) ? q.clip : '' }));
  if ('crit' in p) p.crit = (Array.isArray(p.crit) ? p.crit : []).slice(0, 12).filter(q => q && idOk(q.id)).map(q => ({ id: q.id, t: txt(q.t, 200) }));
  if ('rev' in p) p.rev = Object.fromEntries(Object.entries(p.rev && typeof p.rev === 'object' ? p.rev : {}).filter(([k, v]) => idOk(k) && NIVELES.some(n => n[0] === v)).slice(0, 60)); if ('mejora' in p) p.mejora = txt(p.mejora, 1000);
}
