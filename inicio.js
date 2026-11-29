/* ITO 3D · Inicio: interruptor de la portada, tarjetas de lámparas y comparador de tamaño */
(function () {
  "use strict";

  var LAMPARAS = [
    { id: "ola", nombre: "Ola", alto: 19.0, ancho: 12.1, base: "#2c2b29" },
    { id: "gota", nombre: "Gota", alto: 19.5, ancho: 12.3, base: "#c9b291" },
    { id: "hongo", nombre: "Hongo", alto: 16.5, ancho: 13.6, base: "#a3ae95" },
    { id: "petalo", nombre: "Pétalo", alto: 18.7, ancho: 14.0, base: "#ece7dd" },
    { id: "nube", nombre: "Nube", alto: 16.8, ancho: 12.8, base: "#a3ae95" },
    { id: "seda", nombre: "Seda", alto: 18.9, ancho: 13.6, base: "#c8402a" },
    { id: "esfera", nombre: "Esfera", alto: 14.9, ancho: 13.1, base: "#c9b291" },
    { id: "cesta", nombre: "Cesta", alto: 15.4, ancho: 11.8, base: "#2c2b29" },
    { id: "duna", nombre: "Duna", alto: 19.1, ancho: 11.7, base: "#c9b291" },
    { id: "trenza", nombre: "Trenza", alto: 19.1, ancho: 11.9, base: "#c8402a" },
    { id: "piedras", nombre: "Piedras", alto: 14.7, ancho: 11.6, base: "#2c2b29" }
  ];
  var COLORES = ["#2c2b29", "#c9b291", "#a3ae95", "#c8402a", "#ece7dd"];
  var V = "20261129a";
  var cm = function (n) { return String(n).replace(".", ",").replace(/,0$/, ""); };
  var pesos = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });

  function precioKit() {
    var c = window.ITO_CATALOGO;
    var p = c && c.productos.filter(function (x) { return x.id === "kasa-kit"; })[0];
    return p && p.precio ? pesos.format(p.precio) : "";
  }

  // 1. Portada: apagar / encender
  var heroe = document.getElementById("heroe");
  var btn = document.getElementById("ini-interruptor");
  function luz(on) {
    heroe.dataset.luz = on ? "on" : "off";
    btn.setAttribute("aria-pressed", String(on));
    btn.querySelector(".ini-interruptor__txt").textContent = on ? "Apagar la luz" : "Encender la luz";
  }
  if (heroe && btn) {
    btn.addEventListener("click", function () { tocado = true; luz(heroe.dataset.luz !== "on"); });
    var tocado = false;
    // se enciende sola una vez, como cuando llegas a casa
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      var on = new Image();
      on.onload = function () { setTimeout(function () { if (!tocado) luz(true); }, 1600); };
      on.src = heroe.querySelector(".ini-heroe__img--on").src;
    }
  }

  // 2. Tarjetas
  var grid = document.getElementById("ini-grid");
  if (grid) {
    var precio = precioKit();
    LAMPARAS.forEach(function (l, i) {
      var a = document.createElement("a");
      a.className = "ini-card";
      a.href = "kasa.html?p=" + l.id + "#taller";
      a.innerHTML =
        '<div class="ini-card__fotos">' +
          '<img src="img/kasa/kasa-' + l.id + '.webp?v=' + V + '" alt="Lámpara KASA ' + l.nombre + ' encendida" loading="' + (i < 4 ? "eager" : "lazy") + '" decoding="async">' +
          '<img src="img/kasa/escala/kasa-escala-' + l.id + '.webp?v=' + V + '" alt="Lámpara ' + l.nombre + ' junto a una botella de vidrio de 1 L" loading="lazy" decoding="async">' +
          (i < 2 ? '<span class="ini-card__chip">Más pedida</span>' : "") +
          '<button class="ini-card__escala" type="button" aria-pressed="false">Ver tamaño</button>' +
        "</div>" +
        '<div class="ini-card__info">' +
          '<span class="ini-card__nombre">Lámpara ' + l.nombre + "</span>" +
          '<span class="ini-card__meta">De mesa · ' + cm(l.alto) + " × " + cm(l.ancho) + " cm</span>" +
          '<span class="ini-colores" aria-label="5 colores de base">' + COLORES.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join("") + "</span>" +
          (precio ? '<span class="ini-card__precio">' + precio + " <small>con base y luz</small></span>" : "") +
        "</div>";
      // en celular no hay cursor: el botón alterna la foto de escala
      a.querySelector(".ini-card__escala").addEventListener("click", function (e) {
        e.preventDefault();
        var on = !a.classList.contains("is-escala");
        a.classList.toggle("is-escala", on);
        this.setAttribute("aria-pressed", String(on));
        this.textContent = on ? "Ver encendida" : "Ver tamaño";
      });
      grid.appendChild(a);
    });
    var t = document.createElement("a");
    t.className = "ini-card ini-card--taller";
    t.href = "kasa.html";
    t.innerHTML = '<div class="ini-card__fotos"><span class="ini-taller"><span class="ini-taller__k">笠</span><b>Diseña la tuya</b><span>Elige la pantalla, el color de la base y pruébala encendida en 3D.</span><span class="ini-taller__go">Abrir el taller KASA →</span></span></div>';
    grid.appendChild(t);
  }

  // 3. A tamaño real
  var chips = document.getElementById("ini-escala-chips");
  var img = document.getElementById("ini-escala-img");
  if (chips && img) {
    var elegir = function (l) {
      chips.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-checked", String(b.dataset.id === l.id)); b.tabIndex = b.dataset.id === l.id ? 0 : -1; });
      img.classList.add("is-cambiando");
      var n = new Image();
      n.onload = function () { img.src = n.src; img.alt = "Lámpara " + l.nombre + " junto a una botella de vidrio de 1 L"; img.classList.remove("is-cambiando"); };
      n.src = "img/kasa/escala/kasa-escala-" + l.id + ".webp?v=" + V;
      document.getElementById("ini-escala-alto").textContent = cm(l.alto) + " cm";
      document.getElementById("ini-escala-ancho").textContent = cm(l.ancho) + " cm";
    };
    LAMPARAS.forEach(function (l) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "ini-chip";
      b.setAttribute("role", "radio");
      b.dataset.id = l.id;
      b.textContent = l.nombre;
      b.addEventListener("click", function () { elegir(l); });
      chips.appendChild(b);
    });
    chips.addEventListener("keydown", function (e) {
      var bs = Array.prototype.slice.call(chips.querySelectorAll("button"));
      var i = bs.indexOf(document.activeElement);
      var d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
      if (i < 0 || !d) return;
      e.preventDefault();
      var n = bs[(i + d + bs.length) % bs.length];
      n.focus();
      n.click();
    });
    elegir(LAMPARAS[0]);
  }
})();
