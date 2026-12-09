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
  // Dentro del visor, un toque acerca o aleja en ese punto. Se cierra con ✕, Esc, tocando fuera o con "atrás".
  function zoom(on, x, y) {
    var antes = lienzo.getBoundingClientRect();
    var fx = on ? (x - antes.left + lienzo.scrollLeft) / grande.clientWidth : 0;
    var fy = on ? (y - antes.top + lienzo.scrollTop) / grande.clientHeight : 0;
    var ajustado = grande.clientWidth;
    visor.classList.toggle("cerca", on);
    if (on) {
      var w = Math.max(+grande.dataset.w, ajustado * 2);
      grande.style.width = w + "px";
      lienzo.scrollLeft = fx * grande.clientWidth - lienzo.clientWidth / 2;
      lienzo.scrollTop = fy * grande.clientHeight - lienzo.clientHeight / 2;
    } else {
      grande.style.width = "";
    }
  }

  function abrir(img) {
    origen = img;
    grande.src = img.src;
    grande.alt = img.alt;
    grande.dataset.w = img.getAttribute("width");
    zoom(false);
    visor.showModal();
    history.pushState({ visor: true }, "");
  }

  function cerrar() {
    if (!visor.open) return;
    visor.close();
  }

  document.querySelectorAll(".ampliar").forEach(function (btn) {
    btn.addEventListener("click", function () { abrir(btn.querySelector("img")); });
  });

  // Con mouse, arrastrar mueve el diagrama acercado (con el dedo ya lo hace el navegador).
  var arrastre = null, movido = false;
  lienzo.addEventListener("pointerdown", function (e) {
    movido = false;
    if (e.pointerType !== "mouse" || !visor.classList.contains("cerca")) return;
    arrastre = { x: e.clientX, y: e.clientY, l: lienzo.scrollLeft, t: lienzo.scrollTop };
  });
  lienzo.addEventListener("pointermove", function (e) {
    if (!arrastre) return;
    var dx = e.clientX - arrastre.x, dy = e.clientY - arrastre.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) movido = true;
    lienzo.scrollLeft = arrastre.l - dx;
    lienzo.scrollTop = arrastre.t - dy;
  });
  ["pointerup", "pointerleave"].forEach(function (t) { lienzo.addEventListener(t, function () { arrastre = null; }); });

  lienzo.addEventListener("click", function (e) {
    if (movido) return;
    if (e.target === grande) zoom(!visor.classList.contains("cerca"), e.clientX, e.clientY);
    else cerrar(); // toque en el fondo
  });
  visor.querySelector(".cerrar").addEventListener("click", cerrar);
  visor.addEventListener("close", function () {
    if (history.state && history.state.visor) history.back();
    if (origen) origen.closest(".ampliar").focus();
    origen = null;
  });
  window.addEventListener("popstate", cerrar);
})();
