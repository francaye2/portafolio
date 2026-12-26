"use strict";

/* ==========================================================
   LUCES EN MOVIMIENTO (las cinco pestañas)
   1. Filos:  un reflejo recorre las líneas doradas de principio a fin.
   2. Lustre: una franja champán cruza de vez en cuando una tarjeta.
   3. Rótulos: el resplandor pasa seguido por los rótulos dorados de Inicio.

   Los reflejos se crean cuando les toca y se retiran al terminar, así que
   nunca queda un punto de luz fijo ni se gasta equipo mientras descansan.

   Para añadir una línea dibujada en SVG: póngale class="filo".
     data-metal="id" (opcional) es el clipPath de la cinta que hay debajo:
     la luz se extiende también por esa superficie.
   Para añadir un borde o una tarjeta: BORDES y TARJETAS, aquí abajo.
   ========================================================== */
const Luces = (() => {

  /* ---------- Ajustes ---------- */
  const VELOCIDAD = 250;                    // píxeles por segundo sobre la línea
  const ENTRE_FILOS = [1300, 2500];         // milisegundos entre un reflejo y el siguiente
  const SIMULTANEOS = 3;                    // como máximo a la vez
  const ENTRE_TARJETAS = [5200, 8200];
  const DURACION_LUSTRE = 1600;
  const ENTRE_ROTULOS = 1450;               // rótulos dorados de Inicio: uno tras otro, sin descanso
  const ROTULOS = "#sec-inicio :is(.etiqueta, .logos, .grupo h2)";   // y la placa de los escudos

  const BORDES = {
    "sec-inicio": ".grupo ul",
    "sec-identificacion": ".panel, .panel h2",
    "sec-referenciando": ".ficha-libro, .mandos",
    "sec-disenando": ".placa",
    "sec-creditos": ".placa",
  };
  const TARJETAS = {
    "sec-inicio": ".grupo--autores .ficha:nth-child(1), .grupo--autores .ficha:nth-child(4), .grupo--responsables .ficha:nth-child(2)",
    "sec-identificacion": ".panel h2, .panel",
    "sec-referenciando": ".ficha-libro",
    "sec-disenando": ".placa",
    "sec-creditos": ".placa",
  };

  const NS = "http://www.w3.org/2000/svg";
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  const barra = document.querySelector(".barra");
  const azar = ([a, b]) => a + Math.random() * (b - a);
  const crear = (nombre, atributos, padre) => {
    const e = document.createElementNS(NS, nombre);
    for (const k in atributos) e.setAttribute(k, atributos[k]);
    padre?.append(e);
    return e;
  };

  let seccion = null, relojFilo = 0, relojTarjeta = 0, relojRotulo = 0, colaFilos = [], colaTarjetas = [];
  const activos = new Map();                // elemento → función que lo retira
  const enMarcha = new Set();               // reflejos que avanzan en cada fotograma
  let cuadro = 0, serie = 0;

  /* ---------- Reflejo sobre un trazado ----------
     Un degradado de luz viaja por la línea y solo ilumina el tramo que tiene
     cerca (stroke-dasharray / stroke-dashoffset). Se difumina hacia los lados.
     d: trazado · grosor: el de la línea · escala: píxeles por unidad del dibujo */
  function recorrer(clave, padre, d, { grosor, escala, cerrado, metal, retirar }) {
    const grupo = crear("g", { fill: "none", stroke: "none", opacity: 0 }, padre), id = "luz-" + ++serie;
    const largo = Math.max(110, Math.min(230, innerWidth * .135)) / escala, radio = largo / 2;

    const luz = crear("radialGradient", { id, gradientUnits: "userSpaceOnUse", r: radio }, grupo);
    for (const [p, c, o] of [[0, "#fffef6", 1], [.12, "#fff8dc", .95], [.32, "#ffeaa6", .7], [.6, "#ffd766", .32], [1, "#ffc94d", 0]])
      crear("stop", { offset: p, "stop-color": c, "stop-opacity": o }, luz);

    let mancha = null;
    if (metal) mancha = crear("ellipse", { rx: 125, ry: 70, fill: "url(#g-reflejo-oro)", opacity: .8 }, crear("g", { "clip-path": `url(#${metal})` }, grupo));
    const halo = crear("circle", { r: Math.min(30, 9 + grosor * escala * 4.2) / escala, fill: "url(#g-halo-luz)" }, grupo);
    const linea = crear("path", { d, stroke: `url(#${id})`, "stroke-width": grosor * 1.15 }, grupo);

    const total = linea.getTotalLength(), ventana = Math.min(largo, total);
    linea.setAttribute("stroke-dasharray", cerrado ? `${ventana} ${total - ventana}` : `${ventana} ${total + 2 * largo}`);
    const tramo = cerrado ? Math.min(total, 1500 / escala) : total + largo;      // en un marco, buena parte de la vuelta
    const inicio = cerrado ? Math.random() * total : -radio;
    const duracion = Math.max(2600, Math.min(8500, tramo * escala / VELOCIDAD * 1000));
    const principio = linea.getPointAtLength(0), final = linea.getPointAtLength(total);
    const antes = linea.getPointAtLength(1), despues = linea.getPointAtLength(total - 1);

    const reflejo = { edad: 0, avanzar(ms) {
      this.edad += ms;
      const p = this.edad / duracion;
      if (p >= 1) return fin();
      const en = inicio + tramo * (cerrado ? p : p * .72 + .28 * p * p * (3 - 2 * p));
      // Punto de la línea; en las puntas la luz entra y sale siguiendo su dirección
      let q;
      if (cerrado) q = linea.getPointAtLength(en % total);
      else if (en < 0) q = { x: principio.x + (antes.x - principio.x) * en, y: principio.y + (antes.y - principio.y) * en };
      else if (en > total) q = { x: final.x + (final.x - despues.x) * (en - total), y: final.y + (final.y - despues.y) * (en - total) };
      else q = linea.getPointAtLength(en);
      const x = q.x.toFixed(2), y = q.y.toFixed(2);
      luz.setAttribute("cx", x); luz.setAttribute("cy", y);
      linea.setAttribute("stroke-dashoffset", (ventana / 2 - en).toFixed(2));
      halo.setAttribute("cx", x); halo.setAttribute("cy", y);
      if (mancha) { mancha.setAttribute("cx", x); mancha.setAttribute("cy", y); }
      grupo.setAttribute("opacity", Math.min(1, p / .12, (1 - p) / .14).toFixed(3));
    } };
    const fin = () => { enMarcha.delete(reflejo); activos.delete(clave); (retirar || grupo).remove(); };
    activos.set(clave, fin);
    enMarcha.add(reflejo);
    if (!cuadro) { let previo = 0; cuadro = requestAnimationFrame(function mover(ahora) {
      const ms = Math.min(50, previo ? ahora - previo : 16); previo = ahora;
      for (const e of [...enMarcha]) e.avanzar(ms);
      cuadro = enMarcha.size ? requestAnimationFrame(mover) : 0;                 // sin reflejos, nada trabaja
    }); }
  }

  /* Línea dibujada en SVG. Las de los fondos se iluminan en una capa aparte,
     para no volver a pintar todo el fondo en cada fotograma. */
  function encenderFilo(linea) {
    const svg = linea.ownerSVGElement, caja = svg.getBoundingClientRect(), vista = svg.viewBox.baseVal;
    if (!caja.width) return;
    const datos = { grosor: +(linea.getAttribute("stroke-width") || linea.parentNode.getAttribute("stroke-width")), escala: caja.width / vista.width, metal: linea.dataset.metal };
    if (svg.matches(".fondo, .barra__oro")) {
      const capa = crear("svg", { class: svg.getAttribute("class") + " luces", viewBox: svg.getAttribute("viewBox"), preserveAspectRatio: "none", "aria-hidden": "true" });
      svg.after(capa);
      const cinta = linea.closest(".cinta-sup");
      recorrer(linea, cinta ? crear("g", { class: "cinta-sup" }, capa) : capa, linea.getAttribute("d"), { ...datos, retirar: capa });
    } else {
      const sitio = crear("g", {});
      linea.after(sitio);
      recorrer(linea, sitio, linea.getAttribute("d"), { ...datos, retirar: sitio });
    }
  }

  /* Borde dorado de una tarjeta o un marco */
  function encenderBorde(caja) {
    const w = caja.offsetWidth, h = caja.offsetHeight, estilo = getComputedStyle(caja);
    if (!w) return;
    const g = parseFloat(estilo.borderTopWidth) || 1.5, m = g / 2, r = Math.min(parseFloat(estilo.borderTopLeftRadius) || 0, w / 2, h / 2) - m;
    if (estilo.position === "static") caja.style.position = "relative";
    const capa = crear("svg", { class: "luces luces--borde", viewBox: `0 0 ${w} ${h}`, "aria-hidden": "true" }, caja);
    Object.assign(capa.style, { left: -g + "px", top: -g + "px", width: w + "px", height: h + "px" });
    const d = `M${m + r} ${m}H${w - m - r}A${r} ${r} 0 0 1 ${w - m} ${m + r}V${h - m - r}A${r} ${r} 0 0 1 ${w - m - r} ${h - m}H${m + r}A${r} ${r} 0 0 1 ${m} ${h - m - r}V${m + r}A${r} ${r} 0 0 1 ${m + r} ${m}Z`;
    recorrer(caja, capa, d, { grosor: g, escala: 1, cerrado: true, retirar: capa });
  }

  /* ---------- Franja que cruza una tarjeta y se desvanece ---------- */
  function lustrar(caja) {
    const dorada = caja.matches(".etiqueta, .grupo h2"), placa = caja.matches(".logos"), duracion = placa ? 2300 : DURACION_LUSTRE, capa = document.createElement("luz-lustre"), franja = document.createElement("luz-franja");   // nombres propios: ningún estilo ajeno los toca
    if (!caja.offsetWidth) return;
    if (getComputedStyle(caja).position === "static") caja.style.position = "relative";   // el reflejo nunca sale de su tarjeta
    capa.style.setProperty("--luz-borde", placa ? "rgb(128 146 170 / .5)" : dorada ? "rgb(255 246 200 / .28)" : "rgb(247 217 138 / .07)");
    capa.style.setProperty("--luz-centro", placa ? "rgb(255 255 255 / .98)" : dorada ? "rgb(255 253 236 / .72)" : "rgb(252 232 178 / .24)");
    capa.append(franja);
    caja.append(capa);
    franja.animate({ transform: ["translateX(-110%) skewX(-18deg)", "translateX(275%) skewX(-18deg)"] }, { duration: duracion, easing: placa ? "cubic-bezier(.4, .2, .5, .9)" : "cubic-bezier(.35, .1, .4, 1)", fill: "both" });
    const vida = capa.animate({ opacity: [0, 1, 1, 0], offset: placa ? [0, .1, .85, 1] : [0, .2, .6, 1] }, { duration: duracion, fill: "both" });
    const fin = () => { activos.delete(capa); capa.remove(); };
    activos.set(capa, fin);
    vida.onfinish = fin;
  }

  /* ---------- Turnos: orden al azar, sin repetir hasta completar la vuelta ---------- */
  const barajar = lista => lista.map(e => [Math.random(), e]).sort((a, b) => a[0] - b[0]).map(e => e[1]);
  const visibles = lista => [...lista].filter(e => e.getClientRects().length);
  const enPausa = () => document.hidden
    || (seccion.id === "sec-inicio" && document.documentElement.matches(".libro-cerrado, .libro-luz"))   // primero, tarjetas y libro
    || !!document.querySelector("dialog[open]") || Libro.ocupado;             // y nada estorba al pasar una hoja

  function turnoFilo() {
    relojFilo = setTimeout(turnoFilo, azar(ENTRE_FILOS));
    if (enPausa() || [...activos.keys()].filter(e => !e.matches("luz-lustre")).length >= SIMULTANEOS) return;
    if (!colaFilos.length) colaFilos = barajar(visibles([...barra.querySelectorAll(".filo"), ...seccion.querySelectorAll(".filo"), ...seccion.querySelectorAll(BORDES[seccion.id])]));
    const linea = colaFilos.pop();
    if (linea && !activos.has(linea)) linea.matches(".filo") ? encenderFilo(linea) : encenderBorde(linea);
  }
  function turnoTarjeta() {
    relojTarjeta = setTimeout(turnoTarjeta, azar(ENTRE_TARJETAS));
    if (enPausa()) return;
    if (!colaTarjetas.length) colaTarjetas = barajar(visibles(seccion.querySelectorAll(TARJETAS[seccion.id])));
    const tarjeta = colaTarjetas.pop();
    if (tarjeta) lustrar(tarjeta);
  }

  /* Rótulos dorados: el resplandor baja del primero al último y vuelve a empezar */
  const rotulos = [...document.querySelectorAll(ROTULOS)];
  let turno = 0;
  function turnoRotulo() {
    relojRotulo = setTimeout(turnoRotulo, ENTRE_ROTULOS);
    if (document.hidden || document.querySelector(".al-dorso")) return;        // primero terminan las tarjetas
    const rotulo = rotulos[turno++ % rotulos.length];
    lustrar(rotulo);
    if (rotulo.matches(".logos")) return;                                       // la placa solo refleja, no resplandece
    const u = rotulo.offsetHeight / 48;
    rotulo.animate([{ boxShadow: "0 0 0 0 rgb(255 205 90 / 0)" }, { boxShadow: `0 0 ${22 * u}px ${2 * u}px rgb(255 205 90 / .6)`, offset: .45 }, { boxShadow: "0 0 0 0 rgb(255 205 90 / 0)" }],
      { duration: DURACION_LUSTRE, easing: "ease-in-out", composite: "add" });
  }

  function parar() {
    clearTimeout(relojFilo); clearTimeout(relojTarjeta); clearTimeout(relojRotulo);
    [...activos.values()].forEach(fin => fin());
    colaFilos = []; colaTarjetas = [];
  }
  function pestana(nueva) {
    if (nueva === seccion) return;
    seccion = nueva;
    empezar();
  }
  function empezar() {
    parar();
    if (quieto.matches || !seccion) return;             // presentación estática si se pidió menos movimiento
    relojFilo = setTimeout(turnoFilo, 700);
    relojTarjeta = setTimeout(turnoTarjeta, 2600);
    if (seccion.id === "sec-inicio") { turno = 0; relojRotulo = setTimeout(turnoRotulo, 900); }
  }
  quieto.addEventListener("change", empezar);
  window.addEventListener("resize", () => [...activos.values()].forEach(fin => fin()));

  return { pestana };
})();
