"use strict";

const pestanas  = [...document.querySelectorAll(".pestana")];
const secciones = [...document.querySelectorAll(".seccion")];
const indicador = document.querySelector(".indicador");
const video     = document.getElementById("video");
const copia     = id => document.getElementById(id).content.cloneNode(true);

/* ---------- Secciones pendientes: una sola plantilla ---------- */
secciones.filter(s => !s.children.length).forEach(s => {
  s.append(copia("fondo-interior"), copia("en-desarrollo"));
  s.dataset.pendiente = "";
});

/* ---------- Navegación por pestañas ---------- */
function moverIndicador() {
  const activa = document.querySelector('.pestana[aria-selected="true"]');
  indicador.style.setProperty("--ind-x", activa.offsetLeft + "px");
  indicador.style.setProperty("--ind-ancho", activa.offsetWidth + "px");
}

function mostrar(nombre) {
  const destino  = pestanas.find(p => p.id === "tab-" + nombre) || pestanas[0];
  const anterior = secciones.find(s => s.classList.contains("activa"));
  const nueva    = document.getElementById(destino.getAttribute("aria-controls"));

  document.body.classList.toggle("misma-pantalla", "pendiente" in anterior.dataset && "pendiente" in nueva.dataset);
  pestanas.forEach(p => {
    p.setAttribute("aria-selected", p === destino);
    p.tabIndex = p === destino ? 0 : -1;
  });
  secciones.forEach(s => {
    s.classList.toggle("activa", s === nueva);
    s.inert = s !== nueva;
  });
  if (nueva.id !== "sec-identificacion") video.pause();   // no deja sonando el video
  if (nueva.id === "sec-inicio") AnimacionInicio.entrar();   // el libro se abre en cada visita
  else AnimacionInicio.salir();
  Luces.pestana(nueva);
  moverIndicador();
}

pestanas.forEach((p, i) => {
  const nombre = p.id.slice(4);
  p.addEventListener("click", () => { mostrar(nombre); location.hash = nombre; });
  // Flechas, Inicio y Fin recorren las pestañas con el teclado
  p.addEventListener("keydown", e => {
    const saltos = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: pestanas.length - 1 };
    if (!(e.key in saltos)) return;
    e.preventDefault();
    const otra = pestanas[(saltos[e.key] + pestanas.length) % pestanas.length];
    otra.focus();
    otra.click();
  });
});

// La dirección (#identificacion, #creditos...) permite enlazar y usar "Atrás"
const desdeDireccion = () => mostrar(location.hash.slice(1));
window.addEventListener("hashchange", desdeDireccion);
window.addEventListener("resize", moverIndicador);
document.fonts?.ready.then(moverIndicador);
desdeDireccion();

/* ---------- Póster ampliado ---------- */
const visor = document.getElementById("visor");
document.getElementById("abrir-poster").addEventListener("click", () => { video.pause(); visor.showModal(); });
visor.addEventListener("click", () => visor.close());
