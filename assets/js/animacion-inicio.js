"use strict";

/* ==========================================================
   TARJETAS DE INICIO: se voltean una por una, primero los autores y
   después los responsables. Ocurre una sola vez, la primera que se entra
   a Inicio; al terminar avisa para que empiece el libro.
   ========================================================== */
const TarjetasInicio = (() => {
  const ESPERA = 700, GIRO = 1600, TURNO = 1050, ENTRE_GRUPOS = 350, CIERRE = 100;   // milisegundos (GIRO: lo que tarda cada tarjeta)

  const raiz = document.documentElement;
  const fichas = [...document.querySelectorAll("#sec-inicio .ficha")];
  let pendientes = raiz.classList.contains("tarjetas-dorso"), relojes = [], giros = [];
  const luego = (f, ms) => relojes.push(setTimeout(f, ms));

  /* Media vuelta como una carta de verdad: arranca y se posa despacio, se levanta un
     poco del tablero, se inclina levemente y la luz cambia según su ángulo. */
  const ritmo = p => p < .5 ? 4 * p ** 3 * (1 - p * .5) / .75 : 1 - 4 * (1 - p) ** 3 * (1 - (1 - p) * .5) / .75;
  function mitad(desde) {
    return Array.from({ length: 25 }, (_, i) => {
      const p = desde + i / 48, giro = ritmo(p) * 180, alto = Math.sin(Math.PI * ritmo(p));
      const cara = giro <= 90 && desde === 0 ? -giro : 180 - giro;           // al pasar de canto se ve la otra cara
      const luz = desde === 0 ? 1 - .38 * alto : 1 + .16 * alto;              // el dorso se apaga; el nombre recibe la luz
      return { transform: `perspective(1100px) translateZ(${(alto * 38).toFixed(2)}px) rotateY(${cara.toFixed(2)}deg) rotateZ(${(alto * -.9 * Math.sign(cara || 1)).toFixed(2)}deg)`, filter: `brightness(${luz.toFixed(3)})` };
    });
  }
  const IDA = mitad(0), VUELTA = mitad(.5);
  function voltear(ficha) {
    ficha.style.zIndex = 1;
    const ida = ficha.animate(IDA, { duration: GIRO / 2, fill: "forwards" });
    giros.push(ida);
    ida.onfinish = () => {
      ficha.classList.remove("al-dorso");                                    // de canto: se cambia el dorso por el nombre
      const vuelta = ficha.animate(VUELTA, { duration: GIRO / 2 });
      ida.cancel();
      vuelta.onfinish = () => { ficha.style.zIndex = ""; };
      giros.push(vuelta);
    };
  }

  function iniciar(alTerminar) {
    pendientes = false;
    fichas.forEach(f => f.classList.add("al-dorso"));
    raiz.classList.remove("tarjetas-dorso");
    let t = ESPERA;
    fichas.forEach((f, i) => {
      if (i && f.closest(".grupo") !== fichas[i - 1].closest(".grupo")) t += ENTRE_GRUPOS;
      luego(() => voltear(f), t);
      t += TURNO;
    });
    luego(alTerminar, t - TURNO + GIRO + CIERRE);
  }

  /* Si se cambia de pestaña a mitad, quedan todas volteadas */
  function terminar() {
    relojes.forEach(clearTimeout); relojes = [];
    giros.forEach(a => a.cancel()); giros = [];
    fichas.forEach(f => { f.classList.remove("al-dorso"); f.style.zIndex = ""; });
  }

  return { get pendientes() { return pendientes; }, iniciar, terminar };
})();

/* ==========================================================
   APERTURA DEL LIBRO (pestaña Inicio)
   El libro es un modelo tridimensional: tapas, lomo y hojas giran
   alrededor del lomo y en cada fotograma se proyectan a trazos SVG.
   Cada pieza (tapa delantera, tapa trasera, lomo, hojas, cantos, sombras
   y contornos) es un <path> propio y permanente: las mismas piezas que se
   abren son las que quedan a la vista. No se cambian por ninguna imagen.
   Después, el CSS muestra la luz, las líneas y los iconos.

   Uso:  AnimacionInicio.entrar()  cierra el libro y repite la apertura
         AnimacionInicio.salir()   la detiene al cambiar de pestaña
   ========================================================== */
const AnimacionInicio = (() => {

  /* ---------- Tiempos (milisegundos) ---------- */
  const PAUSA    = 900;    // libro cerrado antes de moverse
  const APERTURA = 3000;   // duración de la apertura
  const ICONOS   = 3300;   // luz + líneas + iconos (tiempos en el CSS)

  /* ---------- Geometría (unidades del dibujo base) ---------- */
  const GIRO = 60 * Math.PI / 180;      // giro inicial: deja ver la portada
  const ESCALA = .92;                   // el libro cerrado cabe bajo el título
  const FONDO = 374;                    // largo del lomo
  const FOCO = 2226, CX = 429, SUELO = 854, HORIZONTE = 521, OJO = SUELO - HORIZONTE;

  /* Capas desde el centro hacia afuera. "abierta" es la curva final de la
     mitad derecha (borde exterior → lomo).
     x: posición con el libro cerrado · alto: su altura · retraso: cuándo gira */
  const C = (...p) => p.map(([x, y]) => [CX - x, SUELO - y]);
  const PRIMERA = C([226, 756], [305, 743], [396, 772], [429, 830]);
  const CAPAS = [
    { hoja: true,  x: .5, alto: 239, retraso: .37, abierta: PRIMERA },
    { hoja: true,  x: 1,  alto: 239, retraso: .29, abierta: PRIMERA },
    { hoja: true,  x: 1.5,alto: 239, retraso: .21, abierta: PRIMERA },
    { hoja: true,  x: 2,  alto: 240, retraso: .13, abierta: PRIMERA, canto: "2", lineas: 9 },
    { hoja: true,  x: 9,  alto: 240, retraso: .10, abierta: C([203, 788], [285, 770], [388, 782], [428, 832]), canto: "3", lineas: 10 },
    { hoja: true,  x: 16, alto: 240, retraso: .075, abierta: C([191, 813], [275, 787], [376, 794], [425, 835]), canto: "oscuro" },
    { hoja: true,  x: 18, alto: 240, retraso: .06, abierta: C([192, 814], [275, 792], [368, 798], [414, 841]), canto: "bloque", lineas: 22 },
    { hoja: true,  x: 27, alto: 240, retraso: .03, abierta: C([162, 850], [245, 841], [345, 836], [402, 848]), canto: "oscuro" },
    { tapa: true,  x: 29, alto: 250, retraso: 0,   abierta: C([152, 853], [233, 851], [314, 849.5], [396, 848]), canto: "tapa" },
    { tapa: true,  x: 35, alto: 250, retraso: 0,   abierta: C([151, 858.5], [233, 858.5], [314, 858.5], [394, 857.5]), exterior: true },
  ];
  const DURACION_GIRO = .62;            // fracción de la apertura que tarda cada capa

  const limitar = v => Math.min(1, Math.max(0, v));
  const mezclar = (a, b, t) => a + (b - a) * t;
  const suave   = t => t * t * t * (t * (6 * t - 15) + 10);

  /* Posición de una capa en el avance p. Gira por ángulo (no en línea recta),
     y la punta de cada hoja va algo rezagada para que se curve como papel. */
  function curvaDe(capa, p) {
    const fin = capa.abierta, pie = fin[3];
    const base = suave(limitar((p - .03 - capa.retraso) / DURACION_GIRO));
    const px = mezclar(capa.x, pie[0], base), py = mezclar(6, pie[1], base);
    return fin.map(([x, y], i) => {
      if (i === 3) return [px, py];
      const rezago = capa.hoja ? [.0, -.012, -.022][i] : 0;
      const t = suave(limitar((p - .03 - capa.retraso - rezago) / DURACION_GIRO));
      const angulo = Math.atan2(y - pie[1], x - pie[0]);
      const radio  = Math.hypot(x - pie[0], y - pie[1]);
      const r = mezclar(capa.alto * (3 - i) / 3, radio, t);
      const a = mezclar(Math.PI / 2, angulo, t);
      return [px + r * Math.cos(a), py + r * Math.sin(a)];
    });
  }

  /* ---------- Cámara ---------- */
  let sen = 0, cos = 1, k = 1;
  function enPlano(x, y, z) {
    x *= k; y *= k; z = (z - FONDO / 2) * k;
    const s = FOCO / (FOCO + z * cos - x * sen + FONDO / 2);
    return [CX + (x * cos + z * sen) * s, HORIZONTE + (OJO - y) * s];
  }
  const proyectar = (x, y, z) => { const p = enPlano(x, y, z); return p[0].toFixed(1) + " " + p[1].toFixed(1); };
  /* Textura pegada a su superficie: gira, se inclina y crece con ella.
     Recibe las cuatro esquinas (pie delante, pie detrás, punta delante, punta detrás)
     y lo que miden en la textura: "largo" siguiendo el lomo y "alto" del pie a la punta. */
  function pegada(largo, alto, ...esquinas) {
    const [a, b, c, d] = esquinas.map(e => enPlano(...e));
    const ux = (b[0] - a[0] + d[0] - c[0]) / 2 / largo, uy = (b[1] - a[1] + d[1] - c[1]) / 2 / largo;
    const vx = (c[0] - a[0] + d[0] - b[0]) / 2 / alto, vy = (c[1] - a[1] + d[1] - b[1]) / 2 / alto;
    const x = (a[0] + b[0] + c[0] + d[0]) / 4 - (ux * largo + vx * alto) / 2, y = (a[1] + b[1] + c[1] + d[1]) / 4 - (uy * largo + vy * alto) / 2;
    return [ux, uy, vx, vy, x, y].map(n => n.toFixed(4)).join(" ");
  }
  /* Perfil del borde trasero de la primera hoja con el libro abierto */
  const BORDE = [[260, 730], [332, 726], [398, 742], [429, 774]];
  function trasera(q, lado, avance) {
    return q.map(([x, y], i) => {
      const s = FOCO / (FOCO + FONDO), [fx, fy] = PRIMERA[i];
      const dx = (CX - BORDE[i][0]) / s - fx, dy = OJO - (BORDE[i][1] - HORIZONTE) / s - fy;
      return [x + lado * dx * avance, y + dy * avance];
    });
  }
  const trazo = (q, z) => { const p = q.map(([x, y]) => proyectar(x, y, z)); return `${p[0]}C${p[1]} ${p[2]} ${p[3]}`; };
  const cinta = (a, za, b, zb) => `M${trazo(a, za)}L${trazo([...b].reverse(), zb)}Z`;
  const cara  = puntos => "M" + puntos.map(p => proyectar(...p)).join("L") + "Z";

  /* Adorno dorado de la portada: marco doble y emblema de libro.
     (u, v) van de 0 a 1 a lo largo del lomo y de la tapa. */
  function adornoPortada(curva) {
    const [punta, , , pie] = curva;
    const en = (u, v) => proyectar(mezclar(pie[0], punta[0], v) + .6, mezclar(pie[1], punta[1], v), u * FONDO);
    const marco = (a, b) => `M${en(a, b)}L${en(1 - a, b)}L${en(1 - a, 1 - b)}L${en(a, 1 - b)}Z`;
    const e = (x, y) => en(.5 + (x - 24) / 48 * .3, .5 - (y - 18) / 36 * .33);
    const c = n => { let s = ""; for (let i = 0; i < n.length; i += 2) s += e(n[i], n[i + 1]) + " "; return s; };
    return [
      marco(.055, .085) + marco(.08, .12),
      `M${c([24,8])}C${c([19,3,12,2,6,3])}L${c([6,27])}C${c([12,26,19,27,24,32])}C${c([29,27,36,26,42,27])}L${c([42,3])}C${c([36,2,29,3,24,8])}L${c([24,32])}` +
      `M${c([6,7.5])}L${c([2.5,7.5])}L${c([2.5,31.5])}C${c([10,30,18,30,22,33.6])}L${c([26,33.6])}C${c([30,30,38,30,45.5,31.5])}L${c([45.5,7.5])}L${c([42,7.5])}`,
    ];
  }

  /* ---------- Sombras y contornos entre las hojas ----------
     Dibujados para la mitad izquierda; "espejo" los refleja a la derecha. */
  const espejo = (d, lado) => lado < 0 ? d : d.replace(/(\d+) (\d+)/g, (_, x, y) => 2 * CX - x + " " + y);
  const DETALLES = [
    { pieza: "sombra",   d: "M205 789C290 776 378 790 424 832C372 800 285 789 214 800Z", fill: "#3a2512", relleno: .26 },
    { pieza: "sombra",   d: "M230 757C308 747 390 778 426 829C380 782 300 757 226 764Z", fill: "#3a2512", relleno: .24 },
    { pieza: "contorno", d: "M226 756C305 743 396 772 429 830", stroke: "#fffaf0", ancho: 1.6 },
    { pieza: "contorno", d: "M203 788C285 770 388 782 428 832", stroke: "#f3dfc4", ancho: 1.3 },
    { pieza: "contorno", d: "M191 813C275 787 376 794 425 835", stroke: "#d9bd9b", ancho: 1 },
    { pieza: "contorno", d: "M162 850L192 813L203 788L226 756", stroke: "#ead3b4", ancho: 1, opacidad: .7 },
  ];

  // Azar fijo: las hojas son irregulares, pero siempre las mismas
  const azar = n => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };

  /* Renglones de una página: a lo ancho de la hoja (u) y repartidos hacia el fondo (z) */
  function renglones(delante, detras) {
    const punto = (u, v) => {
      const b = q => { const w = 1 - u; return [0, 1].map(k => w ** 3 * q[0][k] + 3 * w * w * u * q[1][k] + 3 * w * u * u * q[2][k] + u ** 3 * q[3][k]); };
      const a = b(delante), c = b(detras);
      return proyectar(mezclar(a[0], c[0], v), mezclar(a[1], c[1], v), v * FONDO);
    };
    let d = "";
    for (let n = 0; n < 15; n++) {
      if (n % 6 === 5) continue;                                             // separación entre párrafos
      const v = .1 + n * .054, largo = n % 6 === 4 ? .34 + azar(n) * .2 : .68;
      d += "M" + Array.from({ length: 7 }, (_, k) => punto(.13 + largo * k / 6, v)).join("L");
    }
    return d;
  }

  /* ---------- Fotograma: lista de trazos ordenada de atrás hacia adelante ---------- */
  function fotograma(p) {
    const giro = GIRO * (1 - suave(limitar(p / .66)));
    sen = Math.sin(giro); cos = Math.cos(giro); k = mezclar(ESCALA, 1, suave(limitar(p / .8)));
    // Dirección de la cámara alrededor del lomo: decide qué cara se ve y el orden
    const camara = Math.atan2(OJO / k, (FOCO + FONDO / 2) * sen / k);

    const planos = [], frentes = [];
    for (const lado of [-1, 1]) {
      const L = lado > 0 ? "derecha" : "izquierda", tapa = lado > 0 ? "tapa-delantera" : "tapa-trasera";
      const curvas = CAPAS.map(c => curvaDe(c, p).map(([x, y]) => [x * lado, y]));
      const angulos = curvas.map(q => Math.atan2(q[0][1] + q[1][1], q[0][0] + q[1][0]));
      CAPAS.forEach((capa, i) => {
        const encaje = capa.abierta === PRIMERA ? suave(limitar((p - .45 - capa.retraso / 2) / .35)) : 0;
        const q = curvas[i], z0 = capa.tapa ? -4 : 0, z1 = FONDO - z0;
        const interior = lado > 0 ? camara > angulos[i] : camara < angulos[i];
        const lejos = Math.abs(angulos[i] - camara);
        // Superficie de la hoja o de la tapa
        planos.push({ id: `${L}-${i}`, pieza: capa.tapa ? tapa : `hoja-${L}`, lejos, d: cinta(q, z0, encaje ? trasera(q, lado, encaje) : q, z1),
          fill: capa.tapa ? (interior ? "#0a2247" : "url(#g-tapa)") : interior ? `url(#g-pagina-${lado > 0 ? "der" : "izq"})` : "#e2d1b0",
          stroke: capa.tapa ? "#24446f" : "#bfa67c", ancho: capa.tapa ? 1 : .6 });
        // Textura de esa superficie: fibra del papel o poro del cuero
        const atras = encaje ? trasera(q, lado, encaje) : q, forma = cinta(q, z0, atras, z1);
        const textura = pegada(z1 - z0, capa.alto, [...q[3], z0], [...atras[3], z1], [...q[0], z0], [...atras[0], z1]);
        if (capa.tapa) {
          if (interior !== !!capa.exterior) planos.push({ id: `${L}-poro-${i}`, pieza: tapa, lejos: lejos - .00003, d: forma, textura, fill: "t-cuero", relleno: .62, stroke: "none" });
          if (capa.exterior && !interior) planos.push({ id: `${L}-luz-${i}`, pieza: tapa, lejos: lejos - .00005, d: forma, fill: "url(#g-tapa-luz)", stroke: "none" });
        } else if (i === 0) planos.push({ id: `${L}-fibra-${i}`, pieza: `hoja-${L}`, lejos: lejos - .00003, d: forma, textura, fill: "t-papel", relleno: .26, stroke: "none" });
        // Renglones impresos en la hoja que queda a la vista
        if (i === 0 && interior) planos.push({ id: `${L}-renglones`, pieza: "contorno", lejos: lejos - .00004, d: renglones(q, encaje ? trasera(q, lado, encaje) : q), stroke: "#4b3a28", ancho: .9, opacidad: .3 });
        if (capa.exterior && !interior) {
          const [marco, emblema] = adornoPortada(q);
          planos.push({ id: `${L}-marco`, pieza: tapa, lejos: lejos - .0001, d: marco, stroke: "url(#g-estampado)", ancho: 1.7 });
          planos.push({ id: `${L}-marco-hueco`, pieza: tapa, lejos: lejos - .00008, d: marco, stroke: "#020a18", ancho: 3.6, opacidad: .55 });
          planos.push({ id: `${L}-emblema-hueco`, pieza: tapa, lejos: lejos - .00009, d: emblema, stroke: "#020a18", ancho: 4.8, opacidad: .5 });
          planos.push({ id: `${L}-emblema`, pieza: tapa, lejos: lejos - .0002, d: emblema, stroke: "url(#g-estampado)", ancho: 2.6 });
        }
        if (!capa.canto) return;
        // Relleno entre esta capa y la siguiente: canto superior y frente
        const s = curvas[i + 1], color = { tapa: "#10294f", oscuro: "url(#g-surco)", bloque: "url(#g-canto)",
          "2": `url(#g-hoja2${lado > 0 ? "-der" : ""})`, "3": `url(#g-hoja3${lado > 0 ? "-der" : ""})` }[capa.canto];
        planos.push({ id: `${L}-canto-${i}`, pieza: capa.tapa ? tapa : `hoja-${L}`, lejos: Math.abs((angulos[i] + angulos[i + 1]) / 2 - camara),
          d: cara([[...q[0], z0], [...s[0], z0], [...s[0], z1], [...q[0], z1]]),
          fill: capa.canto === "tapa" ? "#17365f" : "#d3bf99", stroke: "none",
          relleno: capa.canto === "tapa" ? 1 : 1 - limitar((p - .7) / .25) });
        frentes.push({ id: `${L}-frente-${i}`, pieza: capa.tapa ? tapa : `hoja-${L}`, d: cinta(q, z0, s, z0), fill: color, stroke: capa.canto === "tapa" ? "#3a608f" : "none", ancho: .7 });
        if (capa.lineas) {
          // Canto de las hojas: líneas irregulares, unas en sombra y otras con luz
          const corte = (n, z, z2) => { const t = (n + azar(n * 7 + i) * .7) / capa.lineas, u = q.map(([x, y], j) => [mezclar(x, s[j][0], t), mezclar(y, s[j][1], t)]);
            return z2 === undefined ? "M" + trazo(u, z) : `M${proyectar(...u[0], z)}L${proyectar(...u[0], z2)}`; };
          const grupos = ["", "", ""], bordes = ["", ""];
          for (let n = 1; n < capa.lineas; n++) { grupos[n % 3] += corte(n, z0); bordes[n % 2] += corte(n, z0, z1); }
          frentes.push({ id: `${L}-lineas-${i}`, pieza: "contorno", d: grupos[0], stroke: "#5a3f24", ancho: .6, opacidad: .55 },
            { id: `${L}-lineas-b-${i}`, pieza: "contorno", d: grupos[1], stroke: "#7d6040", ancho: .45, opacidad: .5 },
            { id: `${L}-lineas-c-${i}`, pieza: "contorno", d: grupos[2], stroke: "#fff8e6", ancho: .5, opacidad: .5 });
          const visto = 1 - limitar((p - .7) / .25), lejosCanto = Math.abs((angulos[i] + angulos[i + 1]) / 2 - camara);
          if (visto > 0) planos.push({ id: `${L}-bordes-${i}`, pieza: "contorno", lejos: lejosCanto - .0001, d: bordes[0], stroke: "#7d6040", ancho: .55, opacidad: .6 * visto },
            { id: `${L}-bordes-b-${i}`, pieza: "contorno", lejos: lejosCanto - .0002, d: bordes[1], stroke: "#fff8e6", ancho: .5, opacidad: .55 * visto });
        }
        // Grano del papel sobre el canto
        const enCanto = () => pegada(capa.alto, Math.max(4, Math.hypot(q[0][0] - s[0][0], q[0][1] - s[0][1])), [...s[3], z0], [...s[0], z0], [...q[3], z0], [...q[0], z0]);
        if (!capa.tapa) { if (p > .82) frentes.push({ id: `${L}-grano-${i}`, pieza: `hoja-${L}`, d: cinta(q, z0, s, z0), textura: enCanto(), fill: "t-papel", relleno: .3 * limitar((p - .82) / .18), stroke: "none" }); }
        else frentes.push({ id: `${L}-poro-canto`, pieza: tapa, d: cinta(q, z0, s, z0), textura: enCanto(), fill: "t-cuero", relleno: .4, stroke: "none" });
      });
      // Las sombras y contornos finos aparecen cuando las hojas se asientan
      const asiento = suave(limitar((p - .78) / .2));
      if (asiento > 0) DETALLES.forEach((t, i) => frentes.push({ ...t, id: `${L}-detalle-${i}`, d: espejo(t.d, lado), stroke: t.stroke || "none",
        relleno: (t.relleno ?? 0) * asiento, opacidad: (t.opacidad ?? 1) * asiento }));
    }
    planos.sort((a, b) => b.lejos - a.lejos);

    const lomo = [[-35, 5, -4], [35, 5, -4], [35, 5, FONDO + 4], [-35, 5, FONDO + 4]];
    const a = proyectar(-35, 6, -4), b = proyectar(35, 6, -4), m = proyectar(-29, -9, -4), n = proyectar(29, -9, -4);
    return [
      { id: "lomo", pieza: "lomo", d: cara(lomo), fill: "#0a1c3a", stroke: "none" },
      ...planos, ...frentes,
      { id: "lomo-frente", pieza: "lomo", d: `M${a}C${m} ${n} ${b}Z`, fill: "#10294f", stroke: "#46648c", ancho: 1.2 },
      { id: "lomo-poro", pieza: "lomo", d: `M${a}C${m} ${n} ${b}Z`, textura: pegada(70, 15, [-35, -9, -4], [35, -9, -4], [-35, 6, -4], [35, 6, -4]), fill: "t-cuero", relleno: .45, stroke: "none" },
      { id: "cabezada", pieza: "lomo", d: `M${proyectar(-27, 7, -1)}Q${proyectar(0, 28, -1)} ${proyectar(27, 7, -1)}Q${proyectar(0, 16, -1)} ${proyectar(-27, 7, -1)}Z`, fill: "#e8a92a", stroke: "none" },
    ];
  }

  /* ---------- Dibujo: cada pieza conserva siempre su propio <path> ---------- */
  const raiz = document.documentElement;
  const grupo = document.getElementById("libro-3d");
  const sombra = document.getElementById("sombra-libro");
  const piezas = new Map();
  let orden = "";
  function dibujar(p) {
    const trazos = fotograma(p);
    for (const t of trazos) {
      let e = piezas.get(t.id);
      if (!e) {
        e = document.createElementNS("http://www.w3.org/2000/svg", "path");
        e.setAttribute("class", "pieza-" + t.pieza);
        e.setAttribute("stroke-linejoin", "round");
        if (t.textura) {                                     // copia propia de la textura, para moverla con la pieza
          const p = document.getElementById(t.fill).cloneNode(true);
          p.id = `${t.fill}-${t.id}`;
          grupo.before(p);
          e.textura = p;
        }
        piezas.set(t.id, e);
      }
      e.setAttribute("d", t.d);
      if (e.textura) e.textura.setAttribute("patternTransform", `matrix(${t.textura})`);
      e.setAttribute("fill", e.textura ? `url(#${e.textura.id})` : t.fill || "none");
      e.setAttribute("fill-opacity", t.relleno ?? 1);
      e.setAttribute("stroke", t.stroke);
      e.setAttribute("stroke-width", t.ancho || 0);
      e.setAttribute("stroke-opacity", t.opacidad ?? 1);
    }
    // Al girar cambia qué pieza queda delante: solo entonces se reordenan
    const nuevo = trazos.map(t => t.id).join();
    if (nuevo !== orden) { orden = nuevo; grupo.replaceChildren(...trazos.map(t => piezas.get(t.id))); }
    const apoyo = suave(limitar(p / .8));                  // la sombra acompaña al libro
    sombra.setAttribute("rx", mezclar(200, 300, apoyo).toFixed(1));
    sombra.setAttribute("cy", mezclar(845, 864, apoyo).toFixed(1));
  }

  /* ---------- Control de estados ---------- */
  const animada = raiz.classList.contains("libro-cerrado");   // falso si se pidió menos movimiento
  let dentro = false;
  let tiempo = 0, previo = 0, cuadro = 0;
  dibujar(animada ? 0 : 1);

  function avanzar(ahora) {
    tiempo += Math.min(50, previo ? ahora - previo : 0);   // sin saltos si el equipo se demora
    previo = ahora;
    const t = tiempo - PAUSA;
    if (t < APERTURA) {
      if (t > 0) dibujar(t / APERTURA);
    } else if (t < APERTURA + ICONOS) {
      if (raiz.classList.contains("libro-cerrado")) { dibujar(1); raiz.classList.replace("libro-cerrado", "libro-luz"); }
    } else return raiz.classList.remove("libro-luz");       // abierto y completo: las piezas se quedan
    cuadro = requestAnimationFrame(avanzar);
  }

  /* Cada visita a Inicio empieza con el libro cerrado. Mientras se permanece en
     la pestaña no se repite, aunque se vuelva a pulsar su botón. */
  function entrar() {
    if (dentro || !animada) return;
    dentro = true;
    cancelAnimationFrame(cuadro);
    tiempo = previo = 0;
    raiz.classList.remove("libro-luz");
    raiz.classList.add("libro-cerrado");
    dibujar(0);
    const abrir = () => { cuadro = requestAnimationFrame(avanzar); };
    if (TarjetasInicio.pendientes) TarjetasInicio.iniciar(abrir);   // solo la primera vez
    else abrir();
  }

  function salir() {
    if (dentro) TarjetasInicio.terminar();
    dentro = false;
    cancelAnimationFrame(cuadro);
  }

  return { entrar, salir, dibujar };
})();
