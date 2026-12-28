// Biblioteca de fuentes. Todas vienen de Google Fonts y van dentro de la página: funcionan sin internet y al exportar.
// b: tiene negrita, i: tiene cursiva, fuerte: se usa en negrita si no se elige otra cosa
const TIPOGRAFIAS = [
  { f: 'Montserrat', n: 'Geométrica', b: 1, i: 1 }, { f: 'Poppins', n: 'Redonda y clara', b: 1, i: 1 }, { f: 'Roboto', n: 'Neutra', b: 1, i: 1 }, { f: 'Playfair Display', n: 'Elegante', b: 1, i: 1 },
  { f: 'Oswald', n: 'Alta y firme', b: 1 }, { f: 'Lora', n: 'Clásica', b: 1, i: 1 }, { f: 'Bebas Neue', n: 'Afiche' }, { f: 'Dancing Script', n: 'Manuscrita', b: 1 },
  { f: 'Archivo', n: 'Moderna', b: 1, fuerte: 1 }, { f: 'Anton', n: 'Impacto' }, { f: 'Caveat', n: 'A mano' }, { f: 'Special Elite', n: 'Máquina de escribir' },
];
const letraDe = x => TIPOGRAFIAS.find(t => t.f === x.fuente) || TIPOGRAFIAS.find(t => t.f === 'Archivo');
const esNegrita = x => { const t = letraDe(x); return !!t.b && !!(x.negrita ?? t.fuerte); };
const esCursiva = x => !!letraDe(x).i && !!x.cursiva;
const fuenteDe = (x, s) => `${esCursiva(x) ? 'italic ' : ''}${esNegrita(x) ? 700 : 400} ${s}px "${letraDe(x).f}", system-ui, sans-serif`;
// El lienzo solo dibuja con fuentes ya cargadas: se espera a todas antes de mostrar y antes de exportar
let fuentesListas = null;
const cargarFuentes = () => fuentesListas ||= Promise.all(TIPOGRAFIAS.flatMap(t => ['', 'italic '].slice(0, t.i ? 2 : 1).flatMap(i => [400, 700].slice(0, t.b ? 2 : 1).map(p => document.fonts.load(`${i}${p} 40px "${t.f}"`, 'Añ¿')))));

const TAM = { chico: 34, mediano: 52, grande: 82, enorme: 124 };
const ESTILO = { cG: 0, cC: '#170b25', som: false, sC: '#000000', sB: 10, sD: 6 }; // contorno y sombra
const tamPx = x => x.px || TAM[x.tam] || 52;
// Escribe un trozo de texto con su sombra y su contorno. esc: escala del video exportado.
function trazarBase(g, x, txt, X, Y, esc, relleno, hueco) { // relleno: degradado en vez del color. hueco: solo la línea, con ese grosor
  const q = { ...ESTILO, ...x }, sombra = () => {
    if (q.som) { g.shadowColor = q.sC; g.shadowBlur = q.sB * esc; g.shadowOffsetX = g.shadowOffsetY = q.sD * .7 * esc; }
    else if (x.fondo === 'sombra') { g.shadowColor = claro(x.color) ? 'rgba(0,0,0,.75)' : 'rgba(255,255,255,.75)'; g.shadowBlur = 16 * esc; g.shadowOffsetX = 0; g.shadowOffsetY = 2 * esc; }
  };
  sombra();
  if (hueco) { g.lineJoin = 'round'; g.lineWidth = hueco; g.strokeStyle = x.color; g.strokeText(txt, X, Y); return; }
  if (q.cG > 0) { g.lineJoin = 'round'; g.lineWidth = q.cG * 2; g.strokeStyle = q.cC; g.strokeText(txt, X, Y); g.shadowColor = 'transparent'; }
  g.fillStyle = relleno || x.color; g.fillText(txt, X, Y);
}

const cColor = (k, n, v) => `<label class="campo">${n}<input id="c-${k}" type="color" data-k="${k}" value="${v}"></label>`;
function controlesTexto(x) {
  const t = letraDe(x), q = { ...ESTILO, ...x, px: tamPx(x) }, tog = (k, n, si, v, est) => `<button class="b" data-a="alterna" data-v="${k}" aria-pressed="${v}" style="${est}"${si ? '' : ` disabled title="${t.f} no tiene ${n.toLowerCase()}"`}>${n}</button>`;
  return `<div class="grupo"><h3>Tipografía</h3><div class="letras" role="group" aria-label="Tipografía" tabindex="-1">${TIPOGRAFIAS.map(l => `<button data-a="fuente" data-v="${l.f}" aria-pressed="${l === t}"><b style="font-family:'${l.f}';font-weight:${l.fuerte ? 700 : 400}">${l.f}</b><small>${l.n}</small></button>`).join('')}</div>
    <div class="dos">${tog('negrita', 'Negrita', t.b, esNegrita(x), 'font-weight:700')}${tog('cursiva', 'Cursiva', t.i, esCursiva(x), 'font-style:italic')}</div></div>` + controlesDiseno(x) +
    cSel('tam', 'Tamaño', [['chico', 'Chico'], ['mediano', 'Mediano'], ['grande', 'Grande'], ['enorme', 'Enorme'], ['medida', 'A medida']], { tam: x.px ? 'medida' : x.tam }) + cRan('px', 'Tamaño exacto', q, 20, 220, 1, 'px') +
    `<div class="dos">${cColor('color', 'Color', x.color)}${cSel('fondo', 'Fondo', [['nada', 'Sin fondo'], ['sombra', 'Sombra suave'], ['caja', 'Caja']], x)}</div>` +
    `<div class="muestras">${['#ffffff', '#170b25', '#d6aaff', '#ffc09b', '#7fdcf0', '#9ce0c3'].map(c => `<button data-a="color" data-v="${c}" style="background:${c}" aria-label="Usar color ${c}"></button>`).join('')}</div>` +
    `<div class="grupo"><h3>Contorno</h3>${cRan('cG', 'Grosor', q, 0, 16, .5, 'px')}${q.cG > 0 ? cColor('cC', 'Color del contorno', q.cC) : ''}</div>` +
    `<div class="grupo"><h3>Sombra</h3>${cChk('som', 'Sombra a medida', q.som)}${q.som ? cColor('sC', 'Color de la sombra', q.sC) + cRan('sB', 'Difuminado', q, 0, 40, 1, 'px') + cRan('sD', 'Distancia', q, 0, 30, 1, 'px') : ''}</div>`;
}
