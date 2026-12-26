"use strict";

/* ==========================================================
   LIBRO DIGITAL (pestaña Referenciando)
   Un solo ejemplar físico: la tapa es la primera hoja (páginas 1 y 2)
   y cada hoja siguiente lleva dos páginas (3 y 4...).

   En reposo se ven las páginas vectoriales. Al pasar una hoja, WebGL dibuja
   una malla continua cosida al lomo: se levanta por la esquina, se arquea y
   se posa al otro lado, con luz, sombra proyectada y reverso impreso.
   El primer y el último fotograma coinciden con la página en reposo.

   Para cambiar el libro: ver assets/ebook/LEEME.txt
   ========================================================== */
const Libro = (() => {
  const DURACION_HOJA = 1300, DURACION_TAPA = 1500;   // milisegundos
  const ARCO = .56;                                   // cuánto se curva el papel
  const ESQUINA = .16;                                // cuánto se adelanta la esquina inferior
  const GROSOR_TAPA = .012;                           // respecto al ancho de página

  const $ = id => document.getElementById(id);
  const atril = $("libro"), tomo = atril.querySelector(".tomo"), lienzo = atril.querySelector(".hoja");
  const portada = tomo.querySelector(".portada-libro");
  const paginas = new Map([...tomo.querySelectorAll(".pagina")].map(p => [+p.dataset.pagina, p]));
  const atras = $("libro-atras"), adelante = $("libro-adelante"), rotulo = $("libro-estado");
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");

  const PAGINAS = paginas.size + 1;     // la portada y las páginas de index.html; impar: ninguna sin pareja
  const ULTIMA = (PAGINAS - 1) / 2;     // aperturas: 0 = cerrado, 1 = págs. 2-3, 2 = 4-5...
  // Las hojas en blanco no llevan data-numero: ni se cuentan ni salen en "Abrir documento"
  const numero = n => n === 1 ? 1 : +paginas.get(n)?.dataset.numero || 0;
  const TOTAL = Math.max(...Array.from({ length: PAGINAS }, (_, i) => numero(i + 1)));
  let apertura = 0, cuadro = 0, terminar = null;

  /* ---------- Sonido: suena una vez por cada hoja ---------- */
  const sonido = new Audio("assets/audio/pasar-pagina.mp3");
  sonido.preload = "auto";
  function sonar() {
    sonido.currentTime = 0;                             // si aún sonaba, empieza de nuevo: nunca se enciman dos
    sonido.play().catch(() => {});                      // sin sonido disponible, el libro sigue funcionando
  }

  /* ---------- Libro en reposo ---------- */
  function ver(izquierda, derecha) {
    paginas.forEach((p, n) => p.classList.toggle("visible", n === izquierda || n === derecha));
    portada.classList.toggle("visible", derecha === 1);
  }
  const sombraIzquierda = v => tomo.style.setProperty("--abierto", v.toFixed(3));   // sombra sobre la mesa
  /* Hojas sueltas a cada lado: al abrir solo hay portada a la izquierda y, al
     terminar, solo contraportada a la derecha. Una a una pasan de un lado al otro. */
  function grosor(izquierda, derecha) {
    tomo.style.setProperty("--sueltas", Math.max(0, izquierda));
    tomo.style.setProperty("--restantes", Math.max(0, derecha));
    tomo.style.setProperty("--total", ULTIMA);
  }
  function reposar() {
    ver(apertura ? apertura * 2 : 0, apertura * 2 + 1);
    sombraIzquierda(apertura ? 1 : 0);
    tomo.style.setProperty("--tapa-izq", apertura ? 1 : 0);
    grosor(apertura - 1, ULTIMA - apertura);
    atras.disabled = apertura === 0;
    adelante.disabled = apertura === ULTIMA;
    const vistas = [numero(apertura * 2), numero(apertura * 2 + 1)].filter(Boolean);
    rotulo.textContent = !apertura ? "Portada" : `${vistas.length > 1 ? "Páginas" : "Página"} ${vistas.join(" y ")} de ${TOTAL}`;
  }

  /* ==========================================================
     DIBUJO DE LA HOJA EN MOVIMIENTO
     ========================================================== */
  const VERTICES = `#version 300 es
    precision highp float;
    in vec3 a;                               // u: del lomo (0) al borde (1) · v: de arriba (0) a abajo (1) · capa
    uniform float t, arco, esquina, grosor, camara;
    uniform vec2 tam, lomo, area;
    uniform vec3 luz;                        // xy: dirección de la sombra · z: 1 = dibujar sombra
    out vec2 uv; out float giro;
    const float PI = 3.14159265;
    float angulo(float s, float v) {
      // Al subir, el borde se adelanta; al bajar, se rezaga por el aire
      float q = t + arco * (s - .3) * sin(2. * PI * t) * .5 + esquina * (v - .5) * s * sin(PI * t);
      return PI * clamp(q, 0., 1.);
    }
    void main() {
      // El papel no se estira: se recorre desde el lomo, que nunca se mueve
      float x = 0., z = 0., ds = a.x / 40.;
      for (int i = 0; i < 40; i++) { float g = angulo((float(i) + .5) * ds, a.y); x += cos(g) * ds; z += sin(g) * ds; }
      giro = angulo(a.x, a.y);
      float e = grosor * a.z * sin(giro);
      vec3 p = vec3(x * tam.x - sin(giro) * e, (a.y - .5) * tam.y, z * tam.x + cos(giro) * e);
      vec2 q = luz.z > .5 ? p.xy + p.z * luz.xy : p.xy * camara / (camara - p.z);
      q += lomo;
      gl_Position = vec4(q.x / area.x * 2. - 1., 1. - q.y / area.y * 2., luz.z > .5 ? 0. : -p.z / camara, 1.);
      uv = a.xy;
    }`;
  const COLORES = `#version 300 es
    precision highp float;
    in vec2 uv; in float giro;
    uniform sampler2D anverso, reverso;
    uniform float t, papel; uniform vec3 luz; uniform int parte;   // parte: 0 hoja · 1 y 2 caras de la tapa · 3 canto
    out vec4 color;
    const float PI = 3.14159265;
    float lomera(float d) {                  // misma sombra del lomo que tienen las páginas en reposo
      return d < .016 ? mix(.5, .2, d / .016) : d < .045 ? mix(.2, .08, (d - .016) / .029) : d < .1 ? mix(.08, 0., (d - .045) / .055) : 0.;
    }
    vec4 muestra(sampler2D x, vec2 p) {      // plana: píxel exacto, idéntica a la página en reposo
      return t < .002 || t > .998 ? texelFetch(x, ivec2(p * vec2(textureSize(x, 0))), 0) : texture(x, p, -.7);
    }
    void main() {
      if (luz.z > .5) { color = vec4(.07, .04, .015, 1.) * .0118; return; }
      bool frente = gl_FrontFacing;
      if (parte == 1 && !frente || parte == 2 && frente) discard;
      float s = sin(giro), c = cos(giro);
      if (parte == 3) { color = vec4(mix(vec3(.05, .15, .33), vec3(.85, .65, .25), .55 + .35 * s), 1.); return; }
      vec4 k = frente ? muestra(anverso, uv) : muestra(reverso, vec2(1. - uv.x, uv.y));
      if (k.a < .01) discard;
      vec3 tono = k.rgb;
      if (papel > .5) tono = mix(tono, vec3(30., 20., 8.) / 255., lomera(uv.x));
      // Luz desde arriba a la izquierda; con la hoja plana vale exactamente 1
      float d = frente ? c + .42 * s : -c - .42 * s;
      float claridad = mix(.74, 1., smoothstep(-.35, 1., d) * .6 + clamp(d, 0., 1.) * .4);
      // Penumbra en la concavidad, junto al lomo, mientras la hoja está levantada
      float hueco = sin(PI * t) * (1. - smoothstep(0., .55, uv.x)) * (frente ? smoothstep(.25, .8, t) : 1. - smoothstep(.2, .75, t));
      tono *= (vec3(1.) - (1. - claridad) * vec3(.94, 1., 1.12)) * (1. - .26 * hueco);
      color = vec4(tono, k.a);
    }`;

  // Vuelca la sombra, calculada en pequeño, sobre el libro
  const V_SOMBRA = `#version 300 es
    in vec3 a; out vec2 uv; void main() { uv = a.xy; gl_Position = vec4(a.xy * 2. - 1., 0., 1.); }`;
  const C_SOMBRA = `#version 300 es
    precision mediump float; in vec2 uv; uniform sampler2D sombra; out vec4 color; void main() { color = texture(sombra, uv); }`;
  const REDUCCION = 5;                                  // la sombra es difusa: basta 1/5 del tamaño

  /* La luz es un área, no un punto: muchas sombras tenues dan un borde difuso
     que se afina al acercarse la hoja al papel. */
  const LUCES = Array.from({ length: 48 }, (_, i) => {
    const r = Math.sqrt((i + .5) / 48) * .2, g = i * 2.39996;
    return [.13 + r * Math.cos(g), .07 + r * Math.sin(g)];
  });

  const escala = () => Math.min(3, devicePixelRatio || 1);
  // Menor número de píxeles CSS que equivale a un número entero de píxeles reales (125 % → 4, 150 % → 2)
  function multiplo(r) { for (let n = 1; n <= 10; n++) if (Math.abs(n * r - Math.round(n * r)) < .002) return n; return 1; }

  /* ---------- Texto nítido ----------
     Las palabras se escriben como texto, no como dibujo, y cada renglón se apoya en
     un píxel exacto de la pantalla. La altura de las minúsculas también se ajusta a
     píxeles enteros: así los trazos salen negros y no repartidos en grises. */
  const LETRA = 'Arial, "Liberation Sans", Arimo, Helvetica, sans-serif', ALTO_X = .519;
  function escribir(x, n, w, h) {
    const ex = w / 612, ey = h / 792;
    x.textBaseline = "alphabetic"; x.textRendering = "geometricPrecision"; x.fontKerning = "none";
    let letra = "";
    for (const [px, py, tam, negrita, color, ancho, palabra] of TEXTO_PAGINAS[n] || []) {
      const t = tam * ex, alta = t * ALTO_X, sy = alta < 14 ? Math.max(1, Math.round(alta + .15)) / alta : 1;
      const f = `${negrita ? 700 : 400} ${t}px ${LETRA}`;
      if (f !== letra) x.font = letra = f;
      const sx = ancho * ex / x.measureText(palabra).width;          // ocupa el mismo ancho que en el PDF
      x.setTransform(sx, 0, 0, sy, px * ex, Math.round(py * ey));
      x.fillStyle = color;
      x.fillText(palabra, 0, 0);
      if (alta < 14) { x.globalAlpha = .35; x.fillText(palabra, 0, 0); x.globalAlpha = 1; }   // refuerza el negro del trazo
    }
    x.setTransform(1, 0, 0, 1, 0, 0);
    if (letra) enfocar(x, w, h, .28 * Math.min(1, Math.max(0, (16 - w * .0131) / 8)));
  }

  /* Enfoque: aclara los bordes grises a los lados de cada trazo. Cuanto más pequeña
     es la letra en pantalla, más se nota la diferencia; en letra grande no se usa. */
  function enfocar(x, w, h, fuerza) {
    if (fuerza < .02) return;
    const foto = x.getImageData(0, 0, w, h), d = foto.data, o = new Uint8ClampedArray(d), centro = 1 + 2 * fuerza;
    for (let i = 4; i < d.length - 4; i++) if ((i & 3) !== 3 && (o[i] !== 255 || o[i - 4] !== 255 || o[i + 4] !== 255)) d[i] = o[i] * centro - fuerza * (o[i - 4] + o[i + 4]);
    x.putImageData(foto, 0, 0);
  }

  const Motor = (() => {
    let gl, prog, progSombra, plano, u = {}, mallas = {}, texturas = null, medidas = null, imagenes = null;

    function programa(vertices, colores) {
      const p = gl.createProgram();
      for (const [tipo, codigo] of [[gl.VERTEX_SHADER, vertices], [gl.FRAGMENT_SHADER, colores]]) {
        const s = gl.createShader(tipo);
        gl.shaderSource(s, codigo); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      gl.bindAttribLocation(p, 0, "a");
      gl.linkProgram(p);
      return p;
    }
    function malla(nu, nv, punto) {
      const v = [], ind = [];
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) v.push(...punto(i / nu, j / nv));
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * (nu + 1) + i; ind.push(k, k + nu + 1, k + 1, k + 1, k + nu + 1, k + nu + 2); }
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ind), gl.STATIC_DRAW);
      return { vao, n: ind.length };
    }

    async function iniciar() {
      gl = lienzo.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: false });
      if (!gl) throw new Error("sin WebGL");
      progSombra = programa(V_SOMBRA, C_SOMBRA); prog = programa(VERTICES, COLORES); gl.useProgram(prog);
      plano = { fb: gl.createFramebuffer(), tx: gl.createTexture(), z: gl.createRenderbuffer() };
      for (const n of ["t", "arco", "esquina", "grosor", "camara", "tam", "lomo", "area", "luz", "anverso", "reverso", "papel", "parte"]) u[n] = gl.getUniformLocation(prog, n);
      gl.uniform1i(u.anverso, 0); gl.uniform1i(u.reverso, 1);
      mallas = {
        hoja: malla(56, 20, (x, y) => [x, y, 0]),
        sombra: malla(20, 5, (x, y) => [x, y, 0]),
        frente: malla(2, 2, (x, y) => [x, y, 1]), dorso: malla(2, 2, (x, y) => [x, y, 0]),
        cantos: [malla(1, 1, (x, y) => [1, y, x]), malla(1, 1, (x, y) => [x, 0, y]), malla(1, 1, (x, y) => [x, 1, y])],
      };
      lienzo.addEventListener("webglcontextlost", () => { texturas = null; });
      imagenes = await Promise.all(Array.from({ length: PAGINAS }, (_, i) => i + 1).map(async n => { const im = new Image(); im.src = PAGINAS_ANIMADAS[n]; await im.decode(); return im; }));
      preparar();
    }

    /* ---------- Texturas al tamaño exacto en pantalla: el texto no cambia al moverse ---------- */
    const crearLienzo = (w, h, lectura = false) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d", { willReadFrequently: lectura })]; };
    function rampa(x, x0, y0, x1, y1, pasos) { const g = x.createLinearGradient(x0, y0, x1, y1); pasos.forEach(([p, c]) => g.addColorStop(p, c)); return g; }

    function dibujarPortada(W, H, w, alto) {
      const [c, x] = crearLienzo(W, H), r = w * .012;
      x.beginPath(); x.roundRect(0, 0, W, H, [0, r, r, 0]); x.clip();
      x.drawImage(imagenes[0], 0, 0, W, H);
      const n = "rgba(0,0,0,", b = "rgba(255,255,255,";
      x.fillStyle = rampa(x, 0, 0, W, 0, [[0, n + ".4)"], [.012, b + ".28)"], [.024, b + "0)"], [.0241, n + "0)"], [.046, n + ".26)"], [.056, b + ".22)"], [.075, b + "0)"], [1, b + "0)"]]);
      x.fillRect(0, 0, W, H);
      x.fillStyle = rampa(x, 0, 0, W, H * .6, [[0, b + ".16)"], [.34, b + "0)"], [1, b + "0)"]]); x.fillRect(0, 0, W, H);
      x.strokeStyle = "rgba(255,228,140,.6)"; x.lineWidth = Math.max(1, w * .004); x.beginPath(); x.roundRect(0, 0, W, H, [0, r, r, 0]); x.stroke();
      return c;
    }
    function dibujarContratapa(W, H, w, h) {               // cara interior de la tapa, con la página 2
      const [c, x] = crearLienzo(W, H), r = w * .012, y0 = Math.round((H - h) / 2);
      x.beginPath(); x.roundRect(0, 0, W, H, [r, 0, 0, r]); x.clip();
      x.fillStyle = rampa(x, 0, 0, W, H, [[0, "#17427c"], [.45, "#0b2757"], [1, "#061a3c"]]); x.fillRect(0, 0, W, H);
      x.strokeStyle = "#d9a63f"; x.lineWidth = Math.max(2, w * .005); x.beginPath(); x.roundRect(0, 0, W, H, [r, 0, 0, r]); x.stroke();
      // Solo el cartón y su hoja pegada: aquí todavía no hay ninguna hoja suelta
      x.fillStyle = "#fff"; x.fillRect(W - w, y0, w, h);
      x.drawImage(imagenes[1], W - w, y0, w, h);
      x.fillStyle = rampa(x, W, 0, W - w, 0, [[0, "rgba(30,20,8,.5)"], [.016, "rgba(30,20,8,.2)"], [.045, "rgba(30,20,8,.08)"], [.1, "rgba(30,20,8,0)"], [1, "rgba(30,20,8,0)"]]);
      x.fillRect(W - w, y0, w, h);
      return c;
    }
    function dibujarPagina(n, w, h) {
      const [c, x] = crearLienzo(w, h, true);
      x.fillStyle = "#fff"; x.fillRect(0, 0, w, h);
      escribir(x, n, w, h);
      x.imageSmoothingQuality = "high"; x.drawImage(imagenes[n - 1], 0, 0, w, h);   // ilustraciones, encima
      return c;
    }

    function textura(origen) {
      const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, origen);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const an = gl.getExtension("EXT_texture_filter_anisotropic");
      if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      return x;
    }

    function preparar() {
      // Todo se asienta en píxeles reales de la pantalla. Con Windows al 125 % o 150 % eso exige
      // medidas múltiplo de "s"; si no, la imagen quieta y la animada difieren y se nota un salto.
      const zona = atril.parentElement.getBoundingClientRect(), r = escala();
      const clave = [zona.left, zona.top, zona.width, zona.height, r].join();
      if (texturas && medidas.clave === clave) return;     // nada cambió: un clic no toca el libro
      const estilo = atril.style, s = multiplo(r), ajustar = v => Math.round(v / s) * s, menos = v => Math.floor(v / s) * s, mas = v => Math.ceil(v / s) * s;
      for (const v of ["--w", "--h", "left", "top"]) estilo.removeProperty(v);
      let caja = atril.getBoundingClientRect();
      if (!caja.width) return;
      const w = menos(caja.width / 2), h = menos(caja.height), mv = Math.max(s, ajustar(h * .0125)), mh = Math.max(s, ajustar(w * .025));
      for (const [n, v] of [["--w", w], ["--h", h], ["--mv", mv], ["--mh", mh]]) estilo.setProperty(n, v + "px");
      caja = atril.getBoundingClientRect();
      estilo.left = ajustar(caja.left) - caja.left + "px";
      estilo.top = ajustar(caja.top) - caja.top + "px";
      if (!imagenes) return;
      const px = v => Math.round(v * r), a = mas(w * .12), b = mas(h * .12);      // cuánto sobresale el lienzo
      Object.assign(lienzo.style, { left: -a + "px", top: -b + "px", width: 2 * (w + a) + "px", height: h + 2 * b + "px" });
      lienzo.width = px(2 * (w + a)); lienzo.height = px(h + 2 * b);
      const lomo = px(a + w), W = px(w), H = px(h), Wt = px(w + mh), Ht = px(h + 2 * mv), der = W, izqW = W, cy = px(b) + H / 2;
      medidas = { clave, lomo, area: [lienzo.width, lienzo.height], hoja: { der: W, izq: W, alto: H, cy }, tapa: { der: Wt, izq: Wt, alto: Ht, cy } };

      const frente = dibujarPortada(Wt, Ht, der, H);
      if (texturas) [...texturas.tapa, ...texturas.hojas.flat()].forEach(x => gl.deleteTexture(x));
      const dorso = dibujarContratapa(Wt, Ht, izqW, H);
      const hojas = new Map([...paginas.keys()].map(n => [n, dibujarPagina(n, n % 2 ? der : izqW, H)]));
      // hojas[k]: anverso y reverso de la hoja que se pasa desde la apertura k
      texturas = { tapa: [textura(frente), textura(dorso)], hojas: Array.from({ length: ULTIMA }, (_, k) => k ? [textura(hojas.get(2 * k + 1)), textura(hojas.get(2 * k + 2))] : []) };
      // La tapa quieta, por fuera y por dentro, es la misma imagen que la tapa en movimiento
      for (const [caja, imagen] of [[portada, frente], [tomo.querySelector(".tablero--izq"), dorso]]) { caja.querySelector("canvas")?.remove(); caja.append(imagen); }
      // Tamaño exacto en pantalla: se copia cada píxel sin promediarlo con el vecino
      tomo.classList.toggle("exacto", Math.abs(s * r - Math.round(s * r)) < .002 && r === (devicePixelRatio || 1));
      // Las páginas quietas usan la misma imagen que la hoja en movimiento
      paginas.forEach((p, n) => {
        p.querySelector("canvas")?.remove();
        p.append(hojas.get(n));
      });
      const [sw, sh] = plano.tam = medidas.area.map(v => Math.ceil(v / REDUCCION));
      gl.bindTexture(gl.TEXTURE_2D, plano.tx);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, sw, sh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR);
      gl.bindRenderbuffer(gl.RENDERBUFFER, plano.z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, sw, sh);
      gl.bindFramebuffer(gl.FRAMEBUFFER, plano.fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, plano.tx, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, plano.z);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    function dibujar(menor, t) {                           // menor: apertura desde la que se pasa la hoja
      const tapa = menor === 0, m = medidas[tapa ? "tapa" : "hoja"], caras = tapa ? texturas.tapa : texturas.hojas[menor], ancho = t < .5 ? m.der : m.izq;
      gl.useProgram(prog); gl.clearColor(0, 0, 0, 0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST);
      gl.uniform1f(u.t, t); gl.uniform1f(u.arco, tapa ? 0 : ARCO); gl.uniform1f(u.esquina, tapa ? 0 : ESQUINA);
      // La tapa dura (18) apenas crece al levantarse; el papel (7.5) sí
      gl.uniform1f(u.grosor, tapa ? GROSOR_TAPA * ancho : 0); gl.uniform1f(u.camara, ancho * (tapa ? 18 : 7.5)); gl.uniform1f(u.papel, tapa ? 0 : 1);
      gl.uniform2f(u.tam, ancho, m.alto); gl.uniform2f(u.lomo, medidas.lomo, m.cy); gl.uniform2f(u.area, ...medidas.area);
      [0, 1].forEach(i => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, caras[i]); });
      const pintar = (q, parte) => { gl.uniform1i(u.parte, parte); gl.bindVertexArray(q.vao); gl.drawElements(gl.TRIANGLES, q.n, gl.UNSIGNED_SHORT, 0); };

      // 1. Sombra sobre las páginas de abajo (solo dentro del libro)
      const s = medidas.tapa, arriba = s.cy - s.alto / 2;
      gl.bindFramebuffer(gl.FRAMEBUFFER, plano.fb); gl.viewport(0, 0, ...plano.tam);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.depthFunc(gl.LESS);
      for (const [x, y] of LUCES) { gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform3f(u.luz, x, y, 1); pintar(mallas.sombra, 0); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, lienzo.width, lienzo.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.SCISSOR_TEST); gl.disable(gl.DEPTH_TEST); gl.useProgram(progSombra);
      gl.scissor(medidas.lomo - s.izq, medidas.area[1] - arriba - s.alto, s.izq + s.der, s.alto);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, plano.tx);
      gl.bindVertexArray(mallas.dorso.vao); gl.drawElements(gl.TRIANGLES, mallas.dorso.n, gl.UNSIGNED_SHORT, 0);
      gl.disable(gl.SCISSOR_TEST); gl.enable(gl.DEPTH_TEST);
      gl.useProgram(prog); gl.bindTexture(gl.TEXTURE_2D, caras[0]);

      // 2. La hoja o la tapa
      gl.depthFunc(gl.LEQUAL); gl.uniform3f(u.luz, 0, 0, 0);
      if (tapa) { pintar(mallas.dorso, 2); pintar(mallas.frente, 1); if (t > .01 && t < .99) mallas.cantos.forEach(q => pintar(q, 3)); }
      else pintar(mallas.hoja, 0);
    }
    return { iniciar, preparar, dibujar, dibujarPagina, get listo() { return !!texturas; } };
  })();

  /* ==========================================================
     LUPA: amplía de verdad la página bajo el cursor
     Se prepara una sola imagen del libro ya ampliado (letra nítida, dibujada a
     ese tamaño). Al mover la lupa solo se desliza esa imagen detrás del cristal:
     lo hace la tarjeta gráfica, sin volver a dibujar, y por eso va fluida.
     ========================================================== */
  const Lupa = (() => {
    const AUMENTO = 1.12;                                // mínimo; ver "zoom" en medir()
    const SUAVIDAD = 32;                                 // milisegundos que tarda en alcanzar al cursor
    const PNG = { ancho: 1536, alto: 1024, x: 411.7, y: 400.4, radio: 336.6 };   // centro y radio del cristal en lupa.png
    const marco = atril.querySelector(".lupa"), aro = marco.querySelector(".lupa__aro"), sombra = marco.querySelector(".lupa__sombra");
    const cristal = marco.querySelector(".lupa__cristal"), [mundo, vivo] = cristal.querySelectorAll("canvas");
    const boton = $("libro-lupa"), mesa = document.querySelector(".escritorio");
    const madera = new Image(); madera.src = "assets/images/escritorio.webp";
    const esfero = atril.querySelector(".esfero");
    let activa = false, g = null, meta = null, punto = null, cuadroLupa = 0, previo = 0, turno = 0;
    const nitidas = new Map();                           // página → imagen al tamaño ampliado

    function medir() {
      const w = atril.clientWidth / 2, h = atril.clientHeight, r = escala(), s = multiplo(r), mas = v => Math.ceil(v / s) * s;
      const radio = Math.max(74, w * .41), k = radio / PNG.radio;
      // El aumento justo para leer y abarcar el máximo de texto. En pantallas
      // pequeñas la letra es diminuta: allí aumenta algo más.
      const zoom = Math.max(AUMENTO, 1 + (Math.min(650 / w, 430 / w + .7) - 1) * .45);
      const lado = mas(radio * 1.06) * 2, margen = mas(lado / 2);          // el cristal queda un poco bajo el aro
      const caja = atril.getBoundingClientRect(), fondo = mesa.getBoundingClientRect(), foto = getComputedStyle(mesa, "::after");
      const iw = parseFloat(foto.width), ix = fondo.right - parseFloat(foto.right) - iw - caja.left;
      const mv = parseFloat(atril.style.getPropertyValue("--mv")) || h * .0125, mh = parseFloat(atril.style.getPropertyValue("--mh")) || w * .025;
      g = { w, h, r, s, radio, k, zoom, lado, margen, mv, mh, caja, foto: { x: ix, y: fondo.top - caja.top, w: iw, h: fondo.height } };

      Object.assign(cristal.style, { width: lado + "px", height: lado + "px" });
      Object.assign(vivo.style, { width: lado + "px", height: lado + "px" });
      vivo.width = vivo.height = Math.round(lado * r);
      const an = mas(2 * w * zoom + 2 * margen), al = mas(h * zoom + 2 * margen);
      Object.assign(mundo.style, { width: an + "px", height: al + "px" });
      mundo.width = Math.round(an * r); mundo.height = Math.round(al * r);
      Object.assign(aro.style, { width: PNG.ancho * k + "px", height: PNG.alto * k + "px", left: lado / 2 - PNG.x * k + "px", top: lado / 2 - PNG.y * k + "px" });
      dibujarSombra();
      nitidas.clear();
    }

    /* La sombra se difumina una sola vez, a menor tamaño */
    function dibujarSombra() {
      const { w, k, lado } = g, e = .5, m = w * .06, x = sombra.getContext("2d");
      const an = PNG.ancho * k + 2 * m, al = PNG.alto * k + 2 * m;
      sombra.width = Math.ceil(an * e); sombra.height = Math.ceil(al * e);
      Object.assign(sombra.style, { width: an + "px", height: al + "px", left: lado / 2 - PNG.x * k - m + w * .036 + "px", top: lado / 2 - PNG.y * k - m + w * .05 + "px" });
      if (!aro.complete || !aro.naturalWidth) { aro.addEventListener("load", dibujarSombra, { once: true }); return; }
      const difumina = "filter" in x;
      if (difumina) x.filter = `blur(${w * .013 * e}px)`;
      else sombra.style.filter = `blur(${w * .013}px)`;
      x.drawImage(aro, m * e, m * e, PNG.ancho * k * e, PNG.alto * k * e);
      x.filter = "none"; x.globalCompositeOperation = "source-in"; x.fillStyle = "#140a02"; x.fillRect(0, 0, sombra.width, sombra.height);
    }

    /* Dibuja el libro, la tapa y la mesa en coordenadas del libro */
    function escena(x, z, ox, oy, pagina) {
      const { w, h, foto, mv, mh } = g, W = x.canvas.width / z, H = x.canvas.height / z;
      x.setTransform(z, 0, 0, z, ox, oy);
      const poner = (im, a, b, an, al) => {
        if (im.width !== Math.round(an * z) || !im.getContext) { x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high"; return x.drawImage(im, a, b, an, al); }
        x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingEnabled = false;          // píxel a píxel
        x.drawImage(im, Math.round(ox + a * z), Math.round(oy + b * z)); x.restore();
      };
      x.fillStyle = "#4a2a16"; x.fillRect(-ox / z, -oy / z, W, H);
      if (madera.complete && madera.naturalWidth) {
        x.drawImage(madera, foto.x, foto.y, foto.w, foto.h);
        x.save(); x.translate(foto.x, 0); x.scale(-1, 1); x.drawImage(madera, 0, foto.y, foto.w, foto.h); x.restore();
        x.fillStyle = "rgba(1,13,29,.3)"; x.fillRect(-ox / z, -oy / z, W, H);
      }
      if (esfero.offsetWidth && esfero.complete) x.drawImage(esfero, esfero.offsetLeft, esfero.offsetTop, esfero.offsetWidth, esfero.offsetHeight);
      const cerrado = portada.classList.contains("visible"), abierto = !cerrado && tomo.style.getPropertyValue("--tapa-izq") !== "0";
      const izq = abierto ? -mh : w - .022 * w, der = w * 2 + mh + w * .012;
      x.fillStyle = "#0b2757"; x.fillRect(izq, -mv, der - izq, h + 2 * mv);
      x.strokeStyle = "#d9a63f"; x.lineWidth = w * .0025; x.strokeRect(izq, -mv, der - izq, h + 2 * mv);
      const canto = (a, b) => { x.fillStyle = "#f7f1e3"; x.fillRect(a, .001 * h, b - a, h * 1.0065); x.fillStyle = "#b8a888"; for (let i = a + w * .002; i < b; i += w * .0045) x.fillRect(i, .001 * h, w * .0016, h * 1.0065); };
      const quedan = +tomo.style.getPropertyValue("--restantes"); if (quedan) canto(w * 2, w * 2 + w * .0315 * quedan / ULTIMA); 
      const sueltas = +tomo.style.getPropertyValue("--sueltas"); if (abierto && sueltas) canto(-w * .0045 * sueltas, 0);
      for (const [n, p] of paginas) {
        if (!p.classList.contains("visible")) continue;
        const x0 = n % 2 ? w : 0, s = x.createLinearGradient(w, 0, n % 2 ? w * 2 : 0, 0);
        poner(pagina(n), x0, 0, w, h);
        [[0, .5], [.016, .2], [.045, .08], [.1, 0]].forEach(([p, a]) => s.addColorStop(p, `rgba(30,20,8,${a})`));
        x.fillStyle = s; x.fillRect(x0, 0, w, h);
      }
      if (cerrado) poner(pagina(1), w, -mv, w + mh, h + 2 * mv);
    }
    const dePantalla = n => { const c = n === 1 ? portada : paginas.get(n); return c.querySelector("canvas") || c.querySelector("img"); };
    const visibles = () => apertura ? [apertura * 2, apertura * 2 + 1] : [1];

    /* Página redibujada al tamaño ampliado */
    function nitida(n) {
      if (nitidas.has(n)) return;
      const { w, h, zoom, r, mv, mh } = g, z = zoom * r, tapa = n === 1;
      if (!tapa) return void nitidas.set(n, Motor.dibujarPagina(n, Math.round(w * z), Math.round(h * z)));
      const c = document.createElement("canvas"), x = c.getContext("2d");
      c.width = Math.round((w + mh) * z); c.height = Math.round((h + 2 * mv) * z);
      x.imageSmoothingQuality = "high"; x.drawImage(portada.querySelector("img"), 0, 0, c.width, c.height);
      nitidas.set(n, c);
    }
    function componer() {
      const z = g.zoom * g.r, m = Math.round(g.margen * g.r);
      escena(mundo.getContext("2d"), z, m, m, n => nitidas.get(n) || dePantalla(n));
      cristal.classList.remove("en-vivo");
    }
    /* Primero lo que se ve; después, con calma, las demás páginas para que ya estén listas al llegar */
    function preparar() {
      if (!activa) return;
      componer();
      const mio = ++turno, cola = [...visibles(), ...Array.from({ length: PAGINAS }, (_, i) => i + 1)].filter((n, i, t) => t.indexOf(n) === i && !nitidas.has(n));
      (function siguiente() {
        if (!cola.length || !activa || mio !== turno) return;
        setTimeout(() => {
          if (!activa || mio !== turno) return;
          if (terminar) return siguiente();             // no estorba mientras pasa una hoja
          const n = cola.shift(); nitida(n);
          if (visibles().includes(n)) componer();
          siguiente();
        }, 40);
      })();
    }

    function colocar() {
      const { r, lado, margen, zoom, caja } = g, [px, py] = punto;
      // Posiciones en píxeles reales: en puntos intermedios la letra se difumina
      const en = (v, base) => Math.round((v + base) * r) / r - base;
      marco.style.transform = `translate3d(${en(px - lado / 2, caja.left)}px, ${en(py - lado / 2, caja.top)}px, 0)`;
      const ox = Math.round((lado / 2 - margen - px * zoom) * r), oy = Math.round((lado / 2 - margen - py * zoom) * r);
      mundo.style.transform = `translate3d(${ox / r}px, ${oy / r}px, 0)`;
    }
    function seguir(ahora) {
      cuadroLupa = 0;
      if (!activa) return;
      const f = quieto.matches ? 1 : 1 - Math.exp(-Math.min(50, ahora - previo || 16) / SUAVIDAD);
      previo = ahora;
      const dx = meta[0] - punto[0], dy = meta[1] - punto[1], llego = Math.hypot(dx, dy) < .4;
      punto = llego ? [...meta] : [punto[0] + dx * f, punto[1] + dy * f];
      colocar();
      if (!llego) cuadroLupa = requestAnimationFrame(seguir);
    }
    const mover = () => { if (!cuadroLupa) { previo = 0; cuadroLupa = requestAnimationFrame(seguir); } };

    function apuntar(e) {
      if (!activa) return;
      const a = e.clientX - g.caja.left, b = e.clientY - g.caja.top - (e.pointerType === "touch" ? g.radio * 1.15 : 0);   // el dedo no tapa el cristal
      const minimo = apertura || terminar ? 0 : g.w;
      meta = [Math.min(g.w * 2, Math.max(minimo, a)), Math.min(g.h, Math.max(0, b))];           // sin salir de las páginas
      mover();
    }
    function empezar() {
      Motor.preparar(); medir();
      punto = [apertura ? g.w * .55 : g.w * 1.5, g.h * .35]; meta = [...punto];
      colocar(); preparar();
    }
    function alternar(si = !activa) {
      activa = si;
      boton.setAttribute("aria-pressed", activa);
      atril.classList.toggle("con-lupa", activa);
      if (activa) empezar();
      else { turno++; nitidas.clear(); for (const c of [mundo, vivo, sombra]) c.width = c.height = 1; }
    }
    boton.addEventListener("click", () => alternar());
    atril.addEventListener("pointermove", apuntar);
    atril.addEventListener("pointerdown", e => { if (activa && e.pointerType === "touch") { atril.setPointerCapture(e.pointerId); apuntar(e); } });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && activa && !document.querySelector("dialog[open]")) alternar(false); });

    return {
      get activa() { return activa; },
      /* Mientras pasa una hoja, el cristal la muestra en directo */
      hoja() {
        if (!activa) return;
        const { r, lado, zoom } = g, z = zoom * r, c = lado * r / 2, x = vivo.getContext("2d");
        escena(x, z, c - punto[0] * z, c - punto[1] * z, dePantalla);
        x.drawImage(lienzo, lienzo.offsetLeft, lienzo.offsetTop, lienzo.offsetWidth, lienzo.offsetHeight);
        cristal.classList.add("en-vivo");
      },
      paginasNuevas() {
        if (!activa) return;
        if (!apertura) { meta[0] = Math.max(g.w, meta[0]); mover(); }
        preparar();
      },
      ajustar() { if (activa) empezar(); },
    };
  })();

  /* ---------- Pasar una hoja ---------- */
  // Arranque suave, viaje continuo y llegada amortiguada
  const ritmo = p => { const q = p * p * p * (p * (6 * p - 15) + 10); return .55 * q + .45 * (p * p * (3 - 2 * p)); };

  function pasar(sentido) {
    if (terminar) return;                               // una hoja a la vez
    const destino = apertura + sentido;
    if (destino < 0 || destino > ULTIMA) return;
    Motor.preparar();
    sonar();
    if (quieto.matches || !Motor.listo) { apertura = destino; reposar(); return Lupa.paginasNuevas(); }

    const menor = Math.min(apertura, destino), tipo = menor === 0 ? "tapa" : "hoja";
    const duracion = tipo === "tapa" ? DURACION_TAPA : DURACION_HOJA;
    const pintar = p => {
      const t = sentido > 0 ? ritmo(p) : 1 - ritmo(p);
      Motor.dibujar(menor, t);
      if (tipo === "tapa") { sombraIzquierda(Math.max(0, -Math.cos(Math.PI * t))); }
      Lupa.hoja();                                      // mismo fotograma que la hoja
    };
    terminar = () => {
      cancelAnimationFrame(cuadro);
      terminar = null; apertura = destino;
      reposar();
      lienzo.style.visibility = "hidden";
      Lupa.paginasNuevas();
    };
    let inicio = 0, previo = 0, avance = 0;
    cuadro = requestAnimationFrame(function avanzar(ahora) {
      if (!inicio) {                                    // mismo fotograma: aparece la hoja y se descubre lo de abajo
        inicio = previo = ahora;
        pintar(0);
        lienzo.style.visibility = "visible";
        ver(menor * 2, menor * 2 + 3);
        grosor(menor - 1, ULTIMA - menor - 1);          // la hoja en el aire no está en ningún lado
        if (tipo === "tapa") tomo.style.setProperty("--tapa-izq", 0);
      }
      avance += Math.min(48, ahora - previo || 0);      // si el equipo se demora, no da saltos
      previo = ahora;
      const p = avance / duracion;
      if (p >= 1) return terminar();
      pintar(p);
      cuadro = requestAnimationFrame(avanzar);
    });
  }

  /* ---------- Controles: botones, clic en la página, teclado y gesto ---------- */
  atras.addEventListener("click", () => pasar(-1));
  adelante.addEventListener("click", () => pasar(1));
  let toque = null, deslizo = false;
  tomo.addEventListener("mousedown", e => { if (!e.target.closest("a")) e.preventDefault(); });   // sin selección ni foco al hacer clic
  tomo.addEventListener("click", e => {
    if (e.target.closest("a") || deslizo || (Lupa.activa && e.pointerType === "touch")) return;   // con lupa, el dedo solo la mueve
    const caja = atril.getBoundingClientRect();
    if (e.clientX >= caja.left + caja.width / 2) pasar(1);
    else if (apertura) pasar(-1);
  });
  atril.addEventListener("pointerdown", e => { toque = e.clientX; deslizo = false; });
  atril.addEventListener("pointerup", e => {
    if (!Lupa.activa && toque !== null && Math.abs(e.clientX - toque) > 40) { deslizo = true; pasar(e.clientX < toque ? 1 : -1); }
    toque = null;
  });
  atril.addEventListener("keydown", e => {
    if (e.target !== atril) return;
    if (e.key === "ArrowRight") pasar(1);
    if (e.key === "ArrowLeft") pasar(-1);
  });
  let espera = 0;
  window.addEventListener("resize", () => { terminar?.(); clearTimeout(espera); espera = setTimeout(() => { Motor.preparar(); Lupa.ajustar(); }, 150); });

  /* ---------- Abrir documento: visor independiente ---------- */
  const lector = $("lector"), visor = $("lector-hoja");
  let ampliada = 1;
  const vecina = paso => { for (let n = ampliada + paso; n >= 1 && n <= PAGINAS; n += paso) if (numero(n)) return n; return 0; };
  function ampliar(n) {
    if (!n) return;
    ampliada = n;
    let copia;
    if (n === 1) { copia = document.createElement("div"); copia.className = "pagina"; copia.append(portada.querySelector("img").cloneNode()); }
    else { copia = paginas.get(n).cloneNode(true); copia.querySelector("canvas")?.remove(); }
    visor.replaceChildren(copia);
    visor.scrollTop = 0;
    $("lector-estado").textContent = `Página ${numero(n)} de ${TOTAL}`;
    $("lector-atras").disabled = !vecina(-1);
    $("lector-adelante").disabled = !vecina(1);
  }

  /* Zoom: 100 % = la página ocupa todo el ancho de la pantalla */
  const ZOOM_INICIAL = 65, zoom = $("zoom");
  function ponerZoom(valor) {
    const antes = visor.scrollHeight, antesAncho = visor.scrollWidth;
    const cy = (visor.scrollTop + visor.clientHeight / 2) / antes, cx = (visor.scrollLeft + visor.clientWidth / 2) / antesAncho;
    zoom.value = valor;                                 // el control respeta su mínimo y su máximo
    const v = +zoom.value;
    visor.style.setProperty("--zoom", v / 100);
    zoom.style.setProperty("--lleno", (v - zoom.min) / (zoom.max - zoom.min));
    $("zoom-valor").textContent = v + " %";
    $("zoom-menos").disabled = v <= +zoom.min;
    $("zoom-mas").disabled = v >= +zoom.max;
    // Se conserva en el centro lo que se estaba leyendo
    visor.scrollTop = visor.scrollTop < 2 ? 0 : cy * visor.scrollHeight - visor.clientHeight / 2;
    visor.scrollLeft = cx * visor.scrollWidth - visor.clientWidth / 2;
  }
  zoom.addEventListener("input", () => ponerZoom(zoom.value));
  $("zoom-menos").addEventListener("click", () => ponerZoom(+zoom.value - 10));
  $("zoom-mas").addEventListener("click", () => ponerZoom(+zoom.value + 10));
  visor.addEventListener("wheel", e => { if (e.ctrlKey) { e.preventDefault(); ponerZoom(+zoom.value - Math.sign(e.deltaY) * 10); } }, { passive: false });

  $("libro-documento").addEventListener("click", () => { terminar?.(); ampliar(!apertura ? 1 : numero(apertura * 2) ? apertura * 2 : apertura * 2 + 1); lector.showModal(); ponerZoom(innerWidth < 600 ? 100 : ZOOM_INICIAL); visor.focus(); });
  $("lector-atras").addEventListener("click", () => ampliar(vecina(-1)));
  $("lector-adelante").addEventListener("click", () => ampliar(vecina(1)));
  $("lector-cerrar").addEventListener("click", () => lector.close());
  lector.addEventListener("keydown", e => {
    if (e.key === "+" || e.key === "-") { e.preventDefault(); return ponerZoom(+zoom.value + (e.key === "+" ? 10 : -10)); }
    if (e.target === zoom) return;                      // ahí las flechas mueven el zoom
    if (e.key === "ArrowRight") ampliar(vecina(1));
    if (e.key === "ArrowLeft") ampliar(vecina(-1));
  });
  // Al cerrar, el libro queda abierto en la página que se estaba leyendo
  lector.addEventListener("close", () => { apertura = Math.floor(ampliada / 2); reposar(); Lupa.paginasNuevas(); });

  reposar();
  // Si el equipo no admite WebGL, las páginas cambian sin animación
  Motor.iniciar().catch(e => console.warn("Libro sin animación:", e.message));
  return { pasar, get ocupado() { return !!terminar; } };
})();
