// Funciones visuales de la interfaz original de RObi.

function renderBarraProgreso(e) {
  const texto = document.getElementById('progreso-texto');
  const puntos = document.getElementById('progreso-puntos');
  const progLetra = document.getElementById('progreso-letra');
  if (!texto || !puntos) return;

  const total = e.total_actividades || 0;
  // actividad_idx es 0-based; sumamos 1 para mostrar "Actividad 1"
  // Si la actividad actual es None (idx >= total), mostramos el total
  const actual = Math.min((e.actividad_idx ?? 0) + 1, total);

  if (total === 0) {
    texto.textContent = '';
    puntos.innerHTML = '';
    if (progLetra) progLetra.textContent = '';
    return;
  }

  // Letra foco: "Actividad 2 de 5 · Letra M" + "Estamos practicando la M"
  const letra = (e.letra_foco || '').toUpperCase();
  texto.textContent = letra
    ? `Actividad ${actual} de ${total} · Letra ${letra}`
    : `Actividad ${actual} de ${total}`;
  if (progLetra) {
    progLetra.textContent = letra ? `Estamos practicando la ${letra}` : '';
  }

  // Generar puntos: completadas (verde), actual (amarillo pulsante), futuras (gris)
  // Consideramos "completadas" las anteriores al idx actual.
  let html = '';
  for (let i = 0; i < total; i++) {
    let cls = 'punto';
    if (i < (e.actividad_idx ?? 0)) cls += ' completada';
    else if (i === (e.actividad_idx ?? 0)) cls += ' actual';
    html += `<span class="${cls}"></span>`;
  }
  puntos.innerHTML = html;
}

/* ─── Cara de Robi: cambia ojos y boca por modo ──────────────────────────── */
/* Coordenadas sobre el viewBox 1315×1197 de la ilustración original. */

/* Estrella de 4 puntas: es el destello que brilla dentro del ojo. */
function _destello(cx, cy, r) {
  const k = r * 0.3;
  return `M ${cx} ${cy - r} L ${cx + k} ${cy - k} L ${cx + r} ${cy} L ${cx + k} ${cy + k} ` +
         `L ${cx} ${cy + r} L ${cx - k} ${cy + k} L ${cx - r} ${cy} L ${cx - k} ${cy - k} Z`;
}

function renderCara(modo) {
  const izq  = document.getElementById('ojo-izq');
  const der  = document.getElementById('ojo-der');
  const boca = document.getElementById('boca');

  const ojoAbierto = (cx, cy, rx = 108, ry = 110) => {
    const h = Math.min(rx, ry);
    const f = (n) => n.toFixed(1);
    const brilloGrande = 0.31 * h;
    const rxMarco = rx + 30;
    const ryMarco = ry + 28;
    return `
      <ellipse class="ojo-marco" cx="${cx}" cy="${cy}" rx="${rxMarco}" ry="${ryMarco}" />
      <ellipse class="ojo-anillo" cx="${cx}" cy="${cy}" rx="${rxMarco - 9}" ry="${ryMarco - 9}" />
      <ellipse class="ojo-borde-claro" cx="${cx}" cy="${cy}" rx="${rxMarco - 19}" ry="${ryMarco - 19}" />
      <ellipse class="ojo-negro" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" />
      <ellipse class="brillo" cx="${f(cx - rx * 0.36)}" cy="${f(cy - ry * 0.40)}" rx="${f(brilloGrande)}" ry="${f(0.25 * h)}" transform="rotate(-35 ${f(cx - rx * 0.36)} ${f(cy - ry * 0.40)})" />
      <circle class="ojito" cx="${f(cx + rx * 0.51)}" cy="${f(cy - ry * 0.55)}" r="${f(h * 0.12)}" />
      <circle class="brillo" cx="${f(cx - rx * 0.52)}" cy="${f(cy - ry * 0.07)}" r="${f(h * 0.10)}" />
      <circle class="punto" cx="${f(cx - rx * 0.40)}" cy="${f(cy + ry * 0.52)}" r="${f(h * 0.045)}" />
      <path class="destello" d="${_destello(cx + rx * 0.52, cy + ry * 0.50, h * 0.15)}" />
    `;
  };

  const ojoFeliz = (cx, cy) =>
    `<path class="arco" d="M ${cx - 110} ${cy + 20} Q ${cx} ${cy - 120} ${cx + 110} ${cy + 20}" />`;

  const ojoEstrella = (cx, cy) => `
    <ellipse class="ojo-marco" cx="${cx}" cy="${cy}" rx="138" ry="138" />
    <ellipse class="ojo-anillo" cx="${cx}" cy="${cy}" rx="129" ry="129" />
    <ellipse class="ojo-borde-claro" cx="${cx}" cy="${cy}" rx="119" ry="119" />
    <ellipse class="ojo-negro" cx="${cx}" cy="${cy}" rx="108" ry="110" />
    <path fill="var(--robi-amarillo)" d="${_destello(cx, cy - 2, 76)}" />
    <path fill="var(--robi-amarillo)" d="${_destello(cx - 43, cy + 60, 30)}" />
  `;

  let ojos, ojosDer, bocaD;
  const cxIzq = 383;
  const cxDer = 930;
  const cyOjos = 775;

  switch (modo) {
    case 'ALENTAR':
      // Ojos de felicidad y sonrisa bien abierta
      ojos    = ojoFeliz(cxIzq, cyOjos);
      ojosDer = ojoFeliz(cxDer, cyOjos);
      bocaD   = 'M 510 884 C 535 1008 775 1008 800 884';
      break;

    case 'AYUDAR':
      // Ojos entornados, mirada amable
      ojos    = ojoAbierto(cxIzq, cyOjos, 108, 64);
      ojosDer = ojoAbierto(cxDer, cyOjos, 108, 64);
      bocaD   = 'M 586 887 C 605 927 635 927 655 900 C 675 927 705 927 724 887';
      break;

    case 'REVELAR':
      // Ojos muy abiertos, cara de asombro
      ojos    = ojoAbierto(cxIzq, cyOjos, 112, 116);
      ojosDer = ojoAbierto(cxDer, cyOjos, 112, 116);
      bocaD   = 'M 601 878 C 617 966 693 966 709 878 C 690 912 620 912 601 878 Z';
      break;

    case 'FINALIZAR':
      // Ojos con estrellita y sonrisa gigante
      ojos    = ojoEstrella(cxIzq, cyOjos);
      ojosDer = ojoEstrella(cxDer, cyOjos);
      bocaD   = 'M 500 882 C 535 1018 775 1018 810 882';
      break;

    default:
      // PRESENTAR / PREGUNTAR: ojos redondos atentos, boquita en "w"
      ojos    = ojoAbierto(cxIzq, cyOjos);
      ojosDer = ojoAbierto(cxDer, cyOjos);
      bocaD   = 'M 564 882 C 564 920 622 930 655 900 C 688 930 746 920 746 882';
  }

  izq.innerHTML = ojos;
  der.innerHTML = ojosDer;
  boca.setAttribute('d', bocaD);
}

function claseLongitud(palabra) {
  const n = palabra ? palabra.length : 0;
  if (n <= 5) return 'palabra--corta';
  if (n <= 7) return 'palabra--media';
  if (n <= 9) return 'palabra--larga';
  return 'palabra--muy-larga';
}

/**
 * Recibe "palabra_incompleta" como "_una" y devuelve HTML con un casillero
 * visualmente obvio donde está el "_", y las demás letras normalmente.
 */
function palabraConCasillero(palabraIncompleta) {
  if (!palabraIncompleta) return '';
  return [...palabraIncompleta].map(ch => {
    if (ch === '_') {
      return `<span class="letra casillero">?</span>`;
    }
    return `<span class="letra">${escapeHtml(ch)}</span>`;
  }).join('');
}

/**
 * Recibe la palabra completa "luna" y la incompleta "_una".
 * Devuelve HTML con la letra que estaba faltando resaltada.
 */
function palabraRevelada(palabra, palabraIncompleta) {
  if (!palabra) return '';
  let pos = palabraIncompleta.indexOf('_');
  if (pos < 0) pos = 0;
  return [...palabra].map((ch, i) => {
    if (i === pos) {
      return `<span class="letra revelada">${escapeHtml(ch.toUpperCase())}</span>`;
    }
    return `<span class="letra">${escapeHtml(ch)}</span>`;
  }).join('');
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
