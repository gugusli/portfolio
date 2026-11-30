'use strict';

const inicio = document.querySelector('.pantalla-bienvenida');
const escenario = document.getElementById('escenario');
const empezar = document.getElementById('empezar');
const carga = document.getElementById('carga');
const selectorLetra = document.getElementById('letra');
const selectorGrupo = document.getElementById('grupo');
const botonVoz = document.getElementById('voz');
const zona = document.getElementById('zona-central');
const burbuja = document.getElementById('robi-burbuja');
const intentosPorGrupo = { A: 2, B: 3, C: 4 };
const actividadesPorRonda = 5;
const etiquetasRespuesta = {
  completar_palabra: 'Escribí la letra',
  discriminacion: 'Escribí el nombre de un dibujo',
  silaba: 'Escribí la sílaba',
  palabra_completa: 'Escribí la palabra completa'
};

let banco = [];
let actividades = [];
let inicioRonda = 0;
let indice = 0;
let intentos = 0;
let modo = 'PREGUNTAR';

empezar.addEventListener('click', async () => {
  empezar.disabled = true;
  carga.textContent = 'Cargando actividades…';
  try {
    const respuesta = await fetch('actividades.json');
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    banco = await respuesta.json();
    const letras = [...new Set(banco.map(actividad => actividad.letra_foco))];
    letras.sort((a, b) => a.localeCompare(b, 'es'));
    selectorLetra.replaceChildren(...letras.map(letra => new Option(letra, letra)));
    selectorLetra.value = 'L';
    comenzarRonda();
    inicio.hidden = true;
    escenario.hidden = false;
    botonVoz.hidden = !('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window);
    enfocarActividad();
  } catch (error) {
    carga.textContent = 'No se pudieron cargar las actividades. Probá de nuevo.';
    empezar.disabled = false;
  }
});

selectorLetra.addEventListener('change', () => comenzarRonda());
selectorGrupo.addEventListener('change', () => comenzarRonda());
document.getElementById('reiniciar').addEventListener('click', () => {
  comenzarRonda(inicioRonda);
  enfocarActividad();
});

function comenzarRonda(desplazamiento = 0) {
  const grupo = selectorGrupo.value;
  for (const opcion of selectorLetra.options) {
    opcion.disabled = !banco.some(actividad => actividad.letra_foco === opcion.value
      && actividad.grupo_objetivo.includes(grupo));
  }
  if (selectorLetra.selectedOptions[0]?.disabled) {
    selectorLetra.value = [...selectorLetra.options].find(opcion => !opcion.disabled).value;
  }
  const elegibles = banco.filter(actividad => actividad.letra_foco === selectorLetra.value
    && actividad.grupo_objetivo.includes(grupo));
  inicioRonda = desplazamiento < elegibles.length ? desplazamiento : 0;
  actividades = elegibles.slice(inicioRonda, inicioRonda + actividadesPorRonda);
  indice = 0;
  intentos = 0;
  modo = 'PREGUNTAR';
  renderizar();
}

function normalizar(texto) {
  return texto.trim().toLowerCase().replaceAll('ñ', '\0')
    .normalize('NFKD').replace(/[^\x00-\x7F]/g, '').replaceAll('\0', 'ñ');
}

function evaluar(respuesta) {
  if (modo !== 'PREGUNTAR' && modo !== 'AYUDAR') return;
  const texto = normalizar(respuesta);
  if (!texto) return;
  const actividad = actividades[indice];
  const correctas = [actividad.respuesta_esperada, actividad.palabra,
    ...(actividad.variantes_validas || []),
    ...(actividad.opciones || []).filter(opcion => opcion.correcta).map(opcion => opcion.etiqueta)];
  if (correctas.some(correcta => normalizar(correcta || '') === texto)) {
    modo = 'ALENTAR';
  } else {
    intentos += 1;
    modo = intentos >= intentosPorGrupo[selectorGrupo.value] ? 'REVELAR' : 'AYUDAR';
  }
  renderizar();
  enfocarActividad();
}

function avanzar() {
  indice += 1;
  intentos = 0;
  modo = indice < actividades.length ? 'PREGUNTAR' : 'FINALIZAR';
  renderizar();
  enfocarActividad();
}

function enfocarActividad() {
  zona.querySelector('input, button')?.focus({ preventScroll: true });
}

function renderizar() {
  window.speechSynthesis?.cancel();
  document.body.className = `modo-${modo} modo-texto-activo robi-hablando`;
  renderCara(modo);
  renderBarraProgreso({
    actividad_idx: indice,
    total_actividades: actividades.length,
    letra_foco: selectorLetra.value
  });

  const actividad = actividades[indice];
  if (modo === 'FINALIZAR') {
    burbuja.textContent = '¡Terminaste la ronda! Podés volver a jugar o elegir otra letra.';
    zona.innerHTML = '<h2 class="resultado-demo">¡Lo lograste!</h2><button class="bienvenida-boton paso-demo" type="button">Otra ronda</button>';
    zona.querySelector('button').addEventListener('click', () => {
      comenzarRonda(inicioRonda + actividadesPorRonda);
      enfocarActividad();
    });
    return;
  }

  if (modo === 'ALENTAR' || modo === 'REVELAR') {
    const acierto = modo === 'ALENTAR';
    burbuja.textContent = acierto ? '¡Muy bien! Sigamos con la próxima.'
      : `La respuesta era «${actividad.respuesta_esperada}». Sigamos practicando.`;
    const resultado = acierto ? '<h2 class="resultado-demo">¡Muy bien!</h2>'
      : `${imagenActividad(actividad)}<div class="palabra ${claseLongitud(actividad.palabra)}">${palabraRevelada(actividad.palabra, actividad.palabra_incompleta || '')}</div>`;
    zona.innerHTML = `${resultado}<button class="bienvenida-boton paso-demo" type="button">${indice + 1 === actividades.length ? 'Terminar ronda' : 'Siguiente actividad'}</button>`;
    zona.querySelector('button').addEventListener('click', avanzar);
    return;
  }

  burbuja.textContent = actividad.pregunta;
  const opciones = actividad.opciones || [];
  const contenido = opciones.length
    ? `<div class="opciones-discriminacion">${opciones.map(opcion => `
        <button class="opcion-card" type="button">
          <span class="opcion-emoji" aria-hidden="true">${escapeHtml(opcion.emoji || '❓')}</span>
          <span class="opcion-etiqueta">${escapeHtml(opcion.etiqueta)}</span>
        </button>`).join('')}</div>`
    : `<div class="palabra ${claseLongitud(actividad.palabra_incompleta)}" aria-label="${escapeHtml((actividad.palabra_incompleta || '').replaceAll('_', ' hueco '))}">${palabraConCasillero(actividad.palabra_incompleta)}</div>`;
  const pista = modo === 'AYUDAR' ? `<p class="pista" role="status">${escapeHtml(actividad.pista || 'Escuchá la palabra y probá otra vez.')}</p>` : '';
  const etiqueta = etiquetasRespuesta[actividad.tipo] || 'Escribí tu respuesta';
  zona.innerHTML = `${imagenActividad(actividad)}${contenido}${pista}
    <form class="texto-respuesta" autocomplete="off">
      <input type="text" name="respuesta" maxlength="30" aria-label="${etiqueta}" placeholder="${etiqueta}" required>
      <button type="submit" aria-label="Enviar respuesta">Listo</button>
    </form>`;
  zona.querySelectorAll('.opcion-card').forEach((boton, i) => {
    boton.addEventListener('click', () => evaluar(opciones[i].etiqueta));
  });
  zona.querySelector('form').addEventListener('submit', evento => {
    evento.preventDefault();
    evaluar(new FormData(evento.currentTarget).get('respuesta'));
  });
}

function imagenActividad(actividad) {
  const alt = escapeHtml(actividad.palabra);
  if (actividad.imagen) {
    return `<img class="imagen-palabra" src="imagenes/${encodeURIComponent(actividad.imagen)}" alt="${alt}">`;
  }
  if (actividad.imagen_emoji) {
    return `<span class="imagen-palabra pictograma-emoji" role="img" aria-label="${alt}">${escapeHtml(actividad.imagen_emoji)}</span>`;
  }
  return '';
}

botonVoz.addEventListener('click', () => {
  const pista = zona.querySelector('.pista')?.textContent;
  const voz = new SpeechSynthesisUtterance([burbuja.textContent, pista].filter(Boolean).join(' '));
  voz.lang = 'es-AR';
  voz.rate = 0.92;
  const voces = window.speechSynthesis.getVoices();
  voz.voice = voces.find(item => /^es-AR$/i.test(item.lang))
    || voces.find(item => /^es/i.test(item.lang)) || null;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(voz);
});
