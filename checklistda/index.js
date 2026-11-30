const clave = "portfolio:checklistda:v1";
const ejemplos = [
  {
    id: "ejemplo-estacion",
    titulo: "La estación de niebla",
    sinopsis: "Una operadora de radio capta un mensaje desde un tren que dejó de circular hace veinte años.",
    resena: "El sonido hace que cada silencio importe.",
  },
  {
    id: "ejemplo-jardin",
    titulo: "El jardín de invierno",
    sinopsis: "Una botánica encuentra un invernadero intacto en medio de un barrio demolido.",
    resena: "Me gustó cómo cambia la luz en cada capítulo.",
  },
];

const formulario = document.querySelector("#ficha");
const tituloFormulario = document.querySelector("#titulo-formulario");
const titulo = formulario.elements.titulo;
const sinopsis = formulario.elements.sinopsis;
const resena = formulario.elements.resena;
const cancelar = document.querySelector("#cancelar");
const guardar = formulario.querySelector("[type=submit]");
const listado = document.querySelector("#fichas");
const vacia = document.querySelector("#lista-vacia");
const plantilla = document.querySelector("#plantilla-ficha");
const estado = document.querySelector("#estado");

let fichas = ejemplos;
let fichaEditada = null;

try {
  const contenido = localStorage.getItem(clave);
  if (contenido !== null) {
    const datos = JSON.parse(contenido);
    if (Array.isArray(datos)) {
      fichas = datos.filter((ficha) => ficha && ["id", "titulo", "sinopsis", "resena"]
        .every((campo) => typeof ficha[campo] === "string"));
    }
  }
} catch {
  estado.textContent = "No se pudo leer la lista guardada en este navegador.";
}

function guardarLista(nuevaLista, mensaje) {
  fichas = nuevaLista;
  try {
    localStorage.setItem(clave, JSON.stringify(fichas));
    estado.textContent = mensaje;
  } catch {
    estado.textContent = "El cambio está disponible hasta que cierres o recargues esta página.";
  }
  mostrarLista();
}

function terminarEdicion() {
  fichaEditada = null;
  formulario.reset();
  titulo.setCustomValidity("");
  tituloFormulario.textContent = "Nueva ficha";
  guardar.textContent = "Guardar ficha";
  cancelar.hidden = true;
}

function mostrarLista() {
  const fragmento = document.createDocumentFragment();
  for (const ficha of fichas) {
    const tarjeta = plantilla.content.cloneNode(true);
    tarjeta.querySelector("h3").textContent = ficha.titulo;
    for (const campo of ["sinopsis", "resena"]) {
      const detalle = tarjeta.querySelector("." + campo);
      detalle.hidden = ficha[campo] === "";
      detalle.querySelector("dd").textContent = ficha[campo];
    }

    const editar = tarjeta.querySelector(".editar");
    editar.setAttribute("aria-label", "Editar " + ficha.titulo);
    editar.addEventListener("click", () => {
      fichaEditada = ficha.id;
      titulo.value = ficha.titulo;
      titulo.setCustomValidity("");
      sinopsis.value = ficha.sinopsis;
      resena.value = ficha.resena;
      tituloFormulario.textContent = "Editar ficha";
      guardar.textContent = "Guardar cambios";
      cancelar.hidden = false;
      titulo.focus();
    });

    const eliminar = tarjeta.querySelector(".eliminar");
    eliminar.setAttribute("aria-label", "Eliminar " + ficha.titulo);
    eliminar.addEventListener("click", () => {
      if (!window.confirm("¿Eliminar esta ficha de tu lista?")) return;
      if (fichaEditada === ficha.id) terminarEdicion();
      guardarLista(fichas.filter((item) => item.id !== ficha.id), "Ficha eliminada.");
      titulo.focus();
    });
    fragmento.append(tarjeta);
  }
  listado.replaceChildren(fragmento);
  vacia.hidden = fichas.length > 0;
}

titulo.addEventListener("input", () => titulo.setCustomValidity(""));
cancelar.addEventListener("click", () => {
  terminarEdicion();
  titulo.focus();
});

formulario.addEventListener("submit", (evento) => {
  evento.preventDefault();
  const nombre = titulo.value.trim();
  if (!nombre) {
    titulo.setCustomValidity("Ingresá el título de la ficha.");
    titulo.reportValidity();
    return;
  }
  const ficha = {
    id: fichaEditada ?? crypto.randomUUID(),
    titulo: nombre,
    sinopsis: sinopsis.value.trim(),
    resena: resena.value.trim(),
  };
  if (fichaEditada === null) {
    guardarLista([ficha, ...fichas], "Ficha guardada.");
  } else {
    guardarLista(fichas.map((item) => item.id === ficha.id ? ficha : item), "Cambios guardados.");
  }
  terminarEdicion();
  titulo.focus();
});

mostrarLista();
