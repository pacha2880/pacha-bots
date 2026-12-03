// Idioma: mismo mecanismo y clave que el CV (pacha_lang, data-es / data-en), y además actualiza <html lang>.
// Tema: claro u oscuro según el sistema, o lo que la persona eligió (pacha_theme).
(function () {
  var root = document.documentElement;
  var dark = window.matchMedia("(prefers-color-scheme: dark)");

  function tema() {
    return root.getAttribute("data-theme") || (dark.matches ? "dark" : "light");
  }

  function diagramas() {
    var lang = root.lang, t = tema();
    document.querySelectorAll("img[data-diagram]").forEach(function (img) {
      img.src = "img/diagrams/" + img.dataset.diagram + "-" + lang + "-" + t + ".svg";
    });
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
    localStorage.setItem("pacha_lang", this.value);
    aplicarIdioma(this.value);
  });

  document.getElementById("theme-switch").addEventListener("click", function () {
    var nuevo = tema() === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", nuevo);
    localStorage.setItem("pacha_theme", nuevo);
    diagramas();
  });

  dark.addEventListener("change", diagramas);

  // En pantallas angostas la arquitectura se desliza; arranca centrada en el hub.
  document.querySelectorAll(".scroll").forEach(function (box) {
    var img = box.querySelector("img");
    function centrar() { box.scrollLeft = (box.scrollWidth - box.clientWidth) / 2; }
    if (img.complete) centrar(); else img.addEventListener("load", centrar, { once: true });
  });
})();
