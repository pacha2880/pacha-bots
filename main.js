// Idioma: mismo mecanismo y clave que el CV (pacha_lang, data-es / data-en), y además actualiza <html lang>.
// Tema: claro u oscuro según el sistema, o lo que la persona eligió (pacha_theme).
(function () {
  var root = document.documentElement;
  var dark = window.matchMedia("(prefers-color-scheme: dark)");
  var visor = document.getElementById("visor");
  var lienzo = visor.querySelector(".lienzo");
  var grande = lienzo.querySelector("img");
  var origen = null; // miniatura abierta en el visor

  function tema() {
    return root.getAttribute("data-theme") || (dark.matches ? "dark" : "light");
  }

  function diagramas() {
    var lang = root.lang, t = tema();
    document.querySelectorAll("img[data-diagram]").forEach(function (img) {
      img.src = "img/diagrams/" + img.dataset.diagram + "-" + lang + "-" + t + ".svg";
    });
    if (origen) { grande.src = origen.src; grande.alt = origen.alt; }
  }

  function aplicarIdioma(lang) {
    root.lang = lang;
    document.querySelectorAll("[data-es][data-en]").forEach(function (el) {
      var val = el.getAttribute("data-" + lang);
      if (el.tagName === "IMG") el.alt = val;
      else if (el.children.length === 0) el.textContent = val;
    });
    document.querySelectorAll("[data-es-label]").forEach(function (el) {
      el.setAttribute("aria-label", el.getAttribute("data-" + lang + "-label"));
    });
    document.getElementById("lang-switch").value = lang;
    diagramas();
  }

  aplicarIdioma(root.lang === "en" ? "en" : "es");

  document.getElementById("lang-switch").addEventListener("change", function () {
    try { localStorage.setItem("pacha_lang", this.value); } catch (e) {}
    aplicarIdioma(this.value);
  });

  document.getElementById("theme-switch").addEventListener("click", function () {
    var nuevo = tema() === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", nuevo);
    try { localStorage.setItem("pacha_theme", nuevo); } catch (e) {}
    diagramas();
  });

  dark.addEventListener("change", diagramas);

  // Visor de diagramas: la miniatura entra entera en pantalla; al tocarla se abre a pantalla completa.
  // Dentro del visor el diagrama se mueve y se acerca aquí, con Pointer Events, igual para dedo y mouse:
  // un dedo (o el mouse) arrastra, dos dedos pellizcan, la rueda acerca, y un toque acerca o aleja en ese punto.
  // Se cierra con ✕, Esc, tocando fuera del diagrama o con "atrás".
  var MARGEN = { izq: 12, der: 12, arr: 56, aba: 48 }; // espacio para ✕ y la ayuda
  var vista = { base: 1, s: 1, x: 0, y: 0 }; // base: escala que ajusta el diagrama; s: aumento sobre eso
  var fijado = 1; // aumento con el que están puestos width/height; durante un gesto solo cambia el transform (GPU)
  var cuadro = 0;
  var natural = { w: 1, h: 1 };

  function maxAumento() { return Math.max(4, 3 / vista.base); }

  // En cada eje: si el diagrama entra, se centra; si no, no se deja que sus bordes se despeguen del margen.
  function eje(pos, tam, total, a, b) {
    var libre = total - a - b;
    if (tam <= libre) return a + (libre - tam) / 2;
    return Math.min(a, Math.max(total - b - tam, pos));
  }

  function limitar() {
    var k = vista.base * vista.s;
    vista.x = eje(vista.x, natural.w * k, lienzo.clientWidth, MARGEN.izq, MARGEN.der);
    vista.y = eje(vista.y, natural.h * k, lienzo.clientHeight, MARGEN.arr, MARGEN.aba);
  }

  // fijar: redibuja el SVG a su tamaño real (nítido). Sin fijar: solo transform, barato para cada cuadro de un gesto.
  function pintar(fijar) {
    var k = vista.base * vista.s, w = natural.w * k, h = natural.h * k;
    limitar();
    if (fijar) {
      fijado = vista.s;
      grande.style.width = w + "px";
      grande.style.height = h + "px";
    }
    grande.style.transform = "translate(" + vista.x + "px," + vista.y + "px) scale(" + vista.s / fijado + ")";
    visor.classList.toggle("cerca", vista.s > 1.01);
  }

  function pintarEnCuadro() {
    if (!cuadro) cuadro = requestAnimationFrame(function () { cuadro = 0; pintar(false); });
  }

  function ajustar() {
    var aw = lienzo.clientWidth - MARGEN.izq - MARGEN.der;
    var ah = lienzo.clientHeight - MARGEN.arr - MARGEN.aba;
    vista.base = Math.min(aw / natural.w, ah / natural.h);
    vista.s = 1;
    medida = { w: lienzo.clientWidth, h: lienzo.clientHeight };
    pintar(true);
  }

  // Si cambia el tamaño de la pantalla (girar el celular, barra del navegador), se conserva el aumento
  // y el punto que estaba al centro, en vez de volver a ajustar.
  var medida = { w: 0, h: 0 };
  function reajustar() {
    var k = vista.base * vista.s;
    var ux = (medida.w / 2 - vista.x) / k, uy = (medida.h / 2 - vista.y) / k, s = vista.s;
    ajustar();
    vista.s = s;
    k = vista.base * s;
    vista.x = medida.w / 2 - ux * k;
    vista.y = medida.h / 2 - uy * k;
    pintar(true);
  }

  // Cambia el aumento dejando quieto el punto (px, py) de la pantalla.
  function aumentar(nuevo, px, py) {
    nuevo = Math.min(maxAumento(), Math.max(1, nuevo));
    var f = nuevo / vista.s;
    vista.x = px - (px - vista.x) * f;
    vista.y = py - (py - vista.y) * f;
    vista.s = nuevo;
    limitar();
  }

  var finAnimacion = 0;
  function animado(fn) {
    clearTimeout(finAnimacion);
    lienzo.classList.add("animar");
    fn();
    pintar(false);
    finAnimacion = setTimeout(function () { lienzo.classList.remove("animar"); pintar(true); }, 220);
  }

  function local(e) {
    var r = lienzo.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  // Un doble toque cuenta como uno solo: así acerca (o aleja) una vez en vez de acercar y volver a alejar.
  var ultimoToque = 0;
  function toque(p) {
    var ahora = Date.now();
    if (ahora - ultimoToque < 350) return;
    ultimoToque = ahora;
    var r = grande.getBoundingClientRect(), l = lienzo.getBoundingClientRect();
    var sobre = p.x >= r.left - l.left && p.x <= r.right - l.left && p.y >= r.top - l.top && p.y <= r.bottom - l.top;
    if (vista.s > 1.01) animado(function () { aumentar(1, p.x, p.y); });
    else if (sobre) animado(function () { aumentar(Math.max(2.5, 1 / vista.base), p.x, p.y); });
    else cerrar(); // toque en el fondo
  }

  var punteros = new Map(), gesto = null;

  function empezar() {
    var ps = Array.from(punteros.values());
    if (ps.length === 1) {
      gesto = { tipo: "mover", x0: ps[0].x, y0: ps[0].y, vx: vista.x, vy: vista.y, movido: gesto !== null };
    } else if (ps.length === 2) {
      var mx = (ps[0].x + ps[1].x) / 2, my = (ps[0].y + ps[1].y) / 2;
      gesto = { tipo: "pellizco", d0: Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y) || 1, mx: mx, my: my,
        s0: vista.s, ux: (mx - vista.x) / vista.s, uy: (my - vista.y) / vista.s, movido: true };
    }
  }

  lienzo.addEventListener("pointerdown", function (e) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    lienzo.setPointerCapture(e.pointerId);
    punteros.set(e.pointerId, local(e));
    if (lienzo.classList.contains("animar")) { clearTimeout(finAnimacion); lienzo.classList.remove("animar"); pintar(true); }
    lienzo.classList.add("gesto");
    empezar();
  });

  lienzo.addEventListener("pointermove", function (e) {
    if (!punteros.has(e.pointerId) || !gesto) return;
    punteros.set(e.pointerId, local(e));
    var ps = Array.from(punteros.values());
    if (gesto.tipo === "mover" && ps.length === 1) {
      var dx = ps[0].x - gesto.x0, dy = ps[0].y - gesto.y0;
      if (!gesto.movido && Math.abs(dx) + Math.abs(dy) < 8) return;
      gesto.movido = true;
      lienzo.classList.add("arrastrando");
      vista.x = gesto.vx + dx;
      vista.y = gesto.vy + dy;
      limitar();
      pintarEnCuadro();
    } else if (gesto.tipo === "pellizco" && ps.length === 2) {
      var d = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y);
      var mx = (ps[0].x + ps[1].x) / 2, my = (ps[0].y + ps[1].y) / 2;
      var nuevo = Math.min(maxAumento(), Math.max(1, gesto.s0 * d / gesto.d0));
      vista.s = nuevo;
      vista.x = mx - gesto.ux * nuevo;
      vista.y = my - gesto.uy * nuevo;
      limitar();
      pintarEnCuadro();
    }
  });

  function soltar(e) {
    if (!punteros.has(e.pointerId)) return;
    var p = punteros.get(e.pointerId);
    punteros.delete(e.pointerId);
    var eraToque = gesto && gesto.tipo === "mover" && !gesto.movido && e.type === "pointerup";
    if (punteros.size === 0) {
      gesto = null;
      lienzo.classList.remove("arrastrando", "gesto");
      cancelAnimationFrame(cuadro); cuadro = 0;
      if (eraToque) toque(p);
      else pintar(true);
    } else {
      empezar(); // de pellizco a un dedo: sigue moviendo sin contar como toque
    }
  }
  lienzo.addEventListener("pointerup", soltar);
  lienzo.addEventListener("pointercancel", soltar);

  lienzo.addEventListener("wheel", function (e) {
    e.preventDefault();
    var p = local(e);
    aumentar(vista.s * Math.exp(-e.deltaY * 0.0015), p.x, p.y);
    pintar(false);
    clearTimeout(finRueda);
    finRueda = setTimeout(function () { pintar(true); }, 150);
  }, { passive: false });
  var finRueda = 0;

  window.addEventListener("resize", function () {
    if (visor.open && (lienzo.clientWidth !== medida.w || lienzo.clientHeight !== medida.h)) reajustar();
  });

  function abrir(img) {
    origen = img;
    grande.src = img.src;
    grande.alt = img.alt;
    natural.w = +img.getAttribute("width");
    natural.h = +img.getAttribute("height");
    punteros.clear();
    gesto = null;
    visor.showModal();
    ajustar();
    history.pushState({ visor: true }, "");
  }

  function cerrar() {
    if (!visor.open) return;
    visor.close();
  }

  document.querySelectorAll(".ampliar").forEach(function (btn) {
    btn.addEventListener("click", function () { abrir(btn.querySelector("img")); });
  });

  visor.querySelector(".cerrar").addEventListener("click", cerrar);
  visor.addEventListener("close", function () {
    if (history.state && history.state.visor) history.back();
    if (origen) origen.closest(".ampliar").focus();
    origen = null;
  });
  window.addEventListener("popstate", cerrar);
})();
