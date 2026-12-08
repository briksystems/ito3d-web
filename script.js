/* ==========================================================================
   ITO 3D · Comportamiento de todas las páginas
   Cada bloque revisa si su elemento existe, así el mismo archivo sirve
   para index.html, tienda.html, producto.html y cotiza.html.
   Los productos salen de catalogo.js.
   ========================================================================== */

(function () {
  "use strict";

  /* Número de WhatsApp Business con código de país, sin + ni espacios */
  var WHATSAPP_NUMBER = "573001299545";

  var CLAVE_CARRITO = "ito3d-carrito";
  var CATALOGO = window.ITO_CATALOGO || { categorias: [], productos: [] };
  /* Versión de las fotos: al cambiar una foto, sube este número para que los navegadores no muestren la vieja */
  var VERSION_FOTOS = "20261110k";
  function conVersion(r) { return r && r.indexOf("?") < 0 ? r + "?v=" + VERSION_FOTOS : r; }
  CATALOGO.productos.forEach(function (p) {
    p.fotos = (p.fotos || []).map(conVersion);
    (p.piezas || []).forEach(function (z) { z.fotos = (z.fotos || []).map(conVersion); });
  });
  var CLASE_COLOR = { "Carbón": "carbon", "Blanco": "blanco", "Hueso": "hueso", "Arena": "arena", "Bermellón": "bermellon", "Gris": "gris", "Salvia": "salvia" };
  var PESOS = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });

  // Marca la página como "con JS" para que el menú del celular arranque cerrado
  document.documentElement.classList.add("js");

  /* Utilidades --------------------------------------------------------- */

  function crear(tag, clase, texto) {
    var n = document.createElement(tag);
    if (clase) n.className = clase;
    if (texto !== undefined && texto !== null) n.textContent = texto;
    return n;
  }

  function waLink(texto) {
    return "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(texto);
  }

  function precioTexto(precio) {
    return precio === null || precio === undefined ? "Precio a consultar" : PESOS.format(precio);
  }

  // Precio según la opción elegida (la opción va al inicio de "color": "Opción · Color")
  function precioDe(p, color) {
    if (p && p.preciosOpciones && p.opciones && color) {
      // La opción puede contener " · " (ej. "Hilo · x5"): se busca la opción más larga que coincida
      var c = String(color), i = -1, largo = -1;
      p.opciones.forEach(function (o, k) {
        if ((c === o || c.indexOf(o + " · ") === 0) && o.length > largo) { i = k; largo = o.length; }
      });
      if (i >= 0 && p.preciosOpciones[i] !== undefined) return p.preciosOpciones[i];
    }
    return p ? p.precio : null;
  }

  // Precio para listados: "Desde" cuando el precio cambia según la opción
  function precioListado(p) {
    if (p && p.preciosOpciones && p.precio !== null && p.precio !== undefined) return "Desde " + PESOS.format(p.precio);
    return precioTexto(p ? p.precio : null);
  }

  /* Bloque de foto: usa la foto real si el producto la tiene; si no, el relleno de color */
  function bloqueFoto(p, indice, texto, clase) {
    var caja = crear("div", "ph ph--" + p.categoria + (clase ? " " + clase : ""));
    var ruta = p.fotos && p.fotos[indice || 0];
    if (ruta) {
      caja.classList.add("ph--foto");
      var img = document.createElement("img");
      img.src = ruta;
      img.alt = p.nombre;
      img.loading = "lazy";
      img.decoding = "async";
      caja.appendChild(img);
    } else {
      caja.textContent = texto || "Foto";
    }
    return caja;
  }

  function productoPorId(id) {
    for (var i = 0; i < CATALOGO.productos.length; i++) {
      if (CATALOGO.productos[i].id === id) return CATALOGO.productos[i];
    }
    return null;
  }

  function categoriaPorId(id) {
    for (var i = 0; i < CATALOGO.categorias.length; i++) {
      if (CATALOGO.categorias[i].id === id) return CATALOGO.categorias[i];
    }
    return null;
  }

  function puntosDeColor(colores) {
    var cont = crear("span", "dots");
    cont.setAttribute("aria-label", "Colores disponibles");
    (colores || []).forEach(function (c) {
      cont.appendChild(crear("span", "dot dot--" + (CLASE_COLOR[c] || "carbon")));
    });
    return cont;
  }

  function avisar(texto) {
    var zona = document.getElementById("aviso-global");
    if (zona) zona.textContent = texto;
  }

  /* 1. Ventana del carrito ---------------------------------------------- */

  function abrirVentana(dialogo) {
    if (!dialogo || dialogo.open) return;
    if (typeof dialogo.showModal === "function") {
      dialogo.showModal();
    } else {
      dialogo.setAttribute("open", "");
    }
  }

  function cerrarVentanas() {
    document.querySelectorAll("dialog[open]").forEach(function (d) {
      if (typeof d.close === "function") d.close();
      else d.removeAttribute("open");
    });
  }

  function setupVentanas() {
    document.querySelectorAll("dialog.modal").forEach(function (d) {
      // Clic fuera de la caja cierra la ventana
      d.addEventListener("click", function (e) {
        if (e.target === d) d.close();
      });
    });

    document.addEventListener("click", function (e) {
      var cerrar = e.target.closest("[data-cerrar]");
      if (cerrar) {
        var d = cerrar.closest("dialog");
        if (d) d.close();
        return;
      }

      if (e.target.closest("[data-abrir-carrito]")) {
        e.preventDefault();
        cerrarVentanas();
        abrirVentana(document.getElementById("carrito-panel"));
        return;
      }

      var agregar = e.target.closest("[data-agregar]");
      if (agregar) {
        var p = productoPorId(agregar.getAttribute("data-agregar"));
        if (p && p.opciones && p.opciones.length) {
          window.location.href = "producto.html?id=" + encodeURIComponent(p.id);
          return;
        }
        if (p) {
          agregarAlCarrito(p.id, p.colores[0], "", 1);
          agregar.textContent = "Agregado";
          window.setTimeout(function () {
            agregar.textContent = "Agregar";
          }, 1400);
        }
      }
    });
  }

  /* 2. Tienda: ventana de catálogo con filtros ------------------------- */

  function filtrosVacios() {
    return { texto: "", min: "", max: "", tamanos: {}, materiales: {}, colores: {} };
  }

  var tienda = { categoria: "todo", orden: "destacados", f: filtrosVacios() };

  function tamanoDe(p) {
    var mayor = Math.max.apply(null, p.medidas && p.medidas.length ? p.medidas : [0]);
    var lista = CATALOGO.tamanos || [];
    for (var i = 0; i < lista.length; i++) {
      if (mayor <= lista[i].hasta) return lista[i];
    }
    return lista.length ? lista[lista.length - 1] : { id: "", nombre: "" };
  }

  function materialDe(p) {
    var lista = CATALOGO.materiales || [];
    for (var i = 0; i < lista.length; i++) {
      if (lista[i].id === p.material) return lista[i];
    }
    return null;
  }

  function medidasTexto(p) {
    return p.medidas && p.medidas.length ? p.medidas.join(" × ") + " cm" : "[ANCHO × LARGO × ALTO] cm";
  }

  function coloresDelCatalogo() {
    var usados = {};
    CATALOGO.productos.forEach(function (p) {
      (p.colores || []).forEach(function (c) { usados[c] = true; });
    });
    return Object.keys(CLASE_COLOR).filter(function (c) { return usados[c]; });
  }

  function hayMarcados(grupo) {
    return Object.keys(grupo).some(function (k) { return grupo[k]; });
  }

  function productosFiltrados() {
    var f = tienda.f;
    var texto = f.texto.trim().toLowerCase();
    var min = f.min === "" ? null : Number(f.min);
    var max = f.max === "" ? null : Number(f.max);

    var lista = CATALOGO.productos.filter(function (p) {
      if (tienda.categoria !== "todo" && p.categoria !== tienda.categoria) return false;
      if (texto && p.nombre.toLowerCase().indexOf(texto) === -1) return false;
      if (min !== null || max !== null) {
        if (p.precio === null || p.precio === undefined) return false;
        if (min !== null && p.precio < min) return false;
        if (max !== null && p.precio > max) return false;
      }
      if (hayMarcados(f.tamanos) && !f.tamanos[tamanoDe(p).id]) return false;
      if (hayMarcados(f.materiales) && !f.materiales[p.material]) return false;
      if (hayMarcados(f.colores) && !(p.colores || []).some(function (c) { return f.colores[c]; })) return false;
      return true;
    });

    var precio = function (p) { return p.precio === null || p.precio === undefined ? Infinity : p.precio; };
    var posicion = function (p) { return CATALOGO.productos.indexOf(p); };
    lista.sort(function (a, b) {
      switch (tienda.orden) {
        case "precio-asc": return precio(a) - precio(b);
        case "precio-desc": return (precio(b) === Infinity ? -1 : precio(b)) - (precio(a) === Infinity ? -1 : precio(a));
        case "nuevos": return String(b.creado || "").localeCompare(String(a.creado || ""));
        case "nombre": return a.nombre.localeCompare(b.nombre, "es");
        default: return (b.destacado ? 1 : 0) - (a.destacado ? 1 : 0) || posicion(a) - posicion(b);
      }
    });
    return lista;
  }

  function filtrosActivos() {
    var f = tienda.f;
    var n = 0;
    if (f.min !== "" || f.max !== "") n += 1;
    if (hayMarcados(f.tamanos)) n += 1;
    if (hayMarcados(f.materiales)) n += 1;
    if (hayMarcados(f.colores)) n += 1;
    return n;
  }

  /* Panel de filtros: se arma una vez cada vez que se abre la tienda */
  function grupoDeChecks(titulo, grupo, opciones) {
    var set = crear("fieldset", "filter");
    set.appendChild(crear("legend", "", titulo));
    opciones.forEach(function (o) {
      var label = crear("label", "check");
      var input = document.createElement("input");
      input.type = "checkbox";
      input.setAttribute("data-grupo", grupo);
      input.value = o.id;
      input.checked = !!tienda.f[grupo][o.id];
      label.appendChild(input);
      if (o.clase) label.appendChild(crear("span", "dot " + o.clase));
      var texto = crear("span", "check__text");
      texto.appendChild(document.createTextNode(o.nombre));
      if (o.detalle) texto.appendChild(crear("small", "", o.detalle));
      label.appendChild(texto);
      set.appendChild(label);
    });
    return set;
  }

  function construirFiltros() {
    var panel = document.getElementById("catalogo-filtros");
    if (!panel) return;
    panel.textContent = "";

    var precio = crear("fieldset", "filter");
    precio.appendChild(crear("legend", "", "Precio (COP)"));
    var fila = crear("div", "filter__price");
    [["min", "Desde"], ["max", "Hasta"]].forEach(function (par) {
      var campo = crear("div", "field");
      var etiqueta = crear("label", "", par[1]);
      etiqueta.htmlFor = "filtro-" + par[0];
      var input = document.createElement("input");
      input.type = "number";
      input.id = "filtro-" + par[0];
      input.min = "0";
      input.step = "1000";
      input.inputMode = "numeric";
      input.placeholder = par[0] === "min" ? "0" : "Sin tope";
      input.setAttribute("data-precio", par[0]);
      input.value = tienda.f[par[0]];
      campo.appendChild(etiqueta);
      campo.appendChild(input);
      fila.appendChild(campo);
    });
    precio.appendChild(fila);
    panel.appendChild(precio);

    panel.appendChild(grupoDeChecks("Tamaño", "tamanos", CATALOGO.tamanos || []));
    panel.appendChild(grupoDeChecks("Material", "materiales", CATALOGO.materiales || []));
    panel.appendChild(grupoDeChecks("Color", "colores", coloresDelCatalogo().map(function (c) {
      return { id: c, nombre: c, clase: "dot--" + CLASE_COLOR[c] };
    })));

    var limpiar = crear("button", "link-btn filters__clear", "Quitar todos los filtros");
    limpiar.type = "button";
    limpiar.id = "catalogo-limpiar";
    panel.appendChild(limpiar);

    var aplicar = crear("button", "btn btn--primary btn--block filters__apply", "Ver productos");
    aplicar.type = "button";
    aplicar.id = "catalogo-aplicar";
    panel.appendChild(aplicar);
  }

  /* Pasar fotos dentro de la tarjeta sin entrar al producto: flechas, puntos y paso automático al pasar el cursor */
  function galeriaEnTarjeta(p, media) {
    var fotos = (p.fotos || []).filter(function (r) { return !/_3_dimensiones|_colores/.test(r); });
    if (fotos.length < 2) return;
    var img = media.querySelector("img");
    if (!img) return;
    var i = 0, timer = null;
    var puntos = crear("div", "cat-dots");
    fotos.forEach(function (_, k) { puntos.appendChild(crear("span", "cat-dots__d" + (k === 0 ? " is-on" : ""))); });
    function ir(n) {
      i = (n + fotos.length) % fotos.length;
      img.src = fotos[i];
      Array.prototype.forEach.call(puntos.children, function (d, k) { d.classList.toggle("is-on", k === i); });
    }
    function flecha(clase, etiqueta, paso) {
      var b = crear("button", "cat-arrow " + clase, paso > 0 ? "›" : "‹");
      b.type = "button";
      b.setAttribute("aria-label", etiqueta + " de " + p.nombre);
      b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); detener(); ir(i + paso); });
      return b;
    }
    function detener() { if (timer) { clearInterval(timer); timer = null; } }
    media.appendChild(flecha("cat-arrow--prev", "Foto anterior", -1));
    media.appendChild(flecha("cat-arrow--next", "Foto siguiente", 1));
    media.appendChild(puntos);
    // precargar al primer contacto
    var precargado = false;
    function precargar() { if (precargado) return; precargado = true; fotos.forEach(function (r) { var x = new Image(); x.src = r; }); }
    media.addEventListener("mouseenter", function () {
      precargar();
      if (window.matchMedia && !window.matchMedia("(hover: hover)").matches) return;
      detener(); ir(i + 1); timer = setInterval(function () { ir(i + 1); }, 1300);
    });
    media.addEventListener("mouseleave", function () { detener(); });
    media.addEventListener("touchstart", precargar, { passive: true });
  }

  function tarjetaDeProducto(p) {
    var item = crear("article", "cat-item");

    var enlace = crear("a", "cat-item__link");
    enlace.href = "producto.html?id=" + encodeURIComponent(p.id);
    var media = crear("div", "cat-item__media");
    media.appendChild(bloqueFoto(p, 0, "Foto del producto"));
    if (p.ejemplo) media.appendChild(crear("span", "badge-ejemplo", "Ejemplo"));
    enlace.appendChild(media);
    galeriaEnTarjeta(p, media);
    enlace.appendChild(crear("h3", "cat-item__name", p.nombre));
    item.appendChild(enlace);

    var mat = materialDe(p);
    var meta = tamanoDe(p).nombre + (mat ? " · " + mat.nombre.split(" (")[0] : "");
    item.appendChild(crear("p", "cat-item__meta", meta));

    var fila = crear("div", "cat-item__row");
    fila.appendChild(crear("span", "cat-item__price", precioListado(p)));
    fila.appendChild(puntosDeColor(p.colores));
    item.appendChild(fila);

    var boton = crear("button", "btn btn--primary btn--sm", "Agregar");
    boton.type = "button";
    boton.setAttribute("data-agregar", p.id);
    boton.setAttribute("aria-label", "Agregar " + p.nombre + " al carrito");
    item.appendChild(boton);
    return item;
  }

  function dibujarTienda() {
    var lista = document.getElementById("catalogo-lista");
    if (!lista) return;

    var cat = categoriaPorId(tienda.categoria);
    document.getElementById("catalogo-titulo").textContent = cat ? cat.nombre : "Tienda";
    document.title = (cat ? cat.nombre + " · Tienda" : "Tienda") + " · ITO 3D";
    document.getElementById("catalogo-frase").textContent = cat ? cat.frase : "Todo lo que fabricamos, hecho a pedido.";

    // Botones de categoría
    var chips = document.getElementById("catalogo-chips");
    chips.textContent = "";
    [{ id: "todo", nombre: "Todo" }].concat(CATALOGO.categorias).forEach(function (c) {
      var b = crear("button", "chip", c.nombre);
      b.type = "button";
      var activo = c.id === tienda.categoria;
      b.setAttribute("aria-pressed", String(activo));
      if (activo) b.classList.add("is-active");
      b.addEventListener("click", function () {
        tienda.categoria = c.id;
        guardarCategoriaEnDireccion();
        dibujarTienda();
      });
      chips.appendChild(b);
    });

    // Resultados
    var productos = productosFiltrados();
    lista.textContent = "";
    productos.forEach(function (p) { lista.appendChild(tarjetaDeProducto(p)); });

    var n = productos.length;
    var texto = n + (n === 1 ? " producto" : " productos");
    document.getElementById("catalogo-conteo").textContent = texto;
    document.getElementById("catalogo-vacio").hidden = n > 0;

    var activos = filtrosActivos();
    var marca = document.getElementById("filtros-n");
    if (marca) {
      marca.textContent = activos ? String(activos) : "";
      marca.hidden = activos === 0;
    }
    var aplicar = document.getElementById("catalogo-aplicar");
    if (aplicar) aplicar.textContent = "Ver " + texto;
    var limpiar = document.getElementById("catalogo-limpiar");
    if (limpiar) limpiar.hidden = activos === 0 && tienda.f.texto === "";
  }

  /* La categoría elegida queda en la dirección: tienda.html?categoria=casa */
  function guardarCategoriaEnDireccion() {
    try {
      var url = new URL(window.location.href);
      if (tienda.categoria === "todo") url.searchParams.delete("categoria");
      else url.searchParams.set("categoria", tienda.categoria);
      url.searchParams.delete("buscar");
      window.history.replaceState(null, "", url.pathname + url.search);
    } catch (err) {
      /* sin historial: la página funciona igual */
    }
  }

  function setupTienda() {
    var lista = document.getElementById("catalogo-lista");
    if (!lista) return;

    var params = new URLSearchParams(window.location.search);
    var pedida = params.get("categoria");
    tienda.categoria = categoriaPorId(pedida) ? pedida : "todo";

    var buscar = document.getElementById("catalogo-buscar");
    var orden = document.getElementById("catalogo-orden");
    var panel = document.getElementById("catalogo-filtros");
    var boton = document.getElementById("catalogo-filtros-btn");

    construirFiltros();
    dibujarTienda();

    if (buscar) {
      buscar.addEventListener("input", function () {
        tienda.f.texto = buscar.value;
        dibujarTienda();
      });
      if (params.get("buscar")) buscar.focus();
    }

    if (orden) {
      orden.addEventListener("change", function () {
        tienda.orden = orden.value;
        dibujarTienda();
      });
    }

    // En el celular los filtros se abren y se cierran con este botón
    if (boton) {
      boton.addEventListener("click", function () {
        var abierto = !panel.classList.contains("is-open");
        panel.classList.toggle("is-open", abierto);
        boton.setAttribute("aria-expanded", String(abierto));
      });
    }

    panel.addEventListener("input", function (e) {
      var campo = e.target;
      var precio = campo.getAttribute("data-precio");
      var grupo = campo.getAttribute("data-grupo");
      if (precio) tienda.f[precio] = campo.value;
      else if (grupo) tienda.f[grupo][campo.value] = campo.checked;
      dibujarTienda();
    });

    function quitarFiltros() {
      tienda.f = filtrosVacios();
      if (buscar) buscar.value = "";
      construirFiltros();
      dibujarTienda();
    }

    panel.addEventListener("click", function (e) {
      if (e.target.closest("#catalogo-limpiar")) {
        quitarFiltros();
      } else if (e.target.closest("#catalogo-aplicar")) {
        panel.classList.remove("is-open");
        if (boton) boton.setAttribute("aria-expanded", "false");
        var res = document.getElementById("catalogo-resultados");
        if (res) res.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });

    var vaciar = document.getElementById("catalogo-vacio-limpiar");
    if (vaciar) vaciar.addEventListener("click", quitarFiltros);
  }

  /* 3. Carrito ---------------------------------------------------------- */

  var carrito = [];

  function leerCarrito() {
    try {
      var guardado = JSON.parse(window.localStorage.getItem(CLAVE_CARRITO) || "[]");
      if (Array.isArray(guardado)) {
        carrito = guardado.filter(function (l) {
          return l && productoPorId(l.id) && l.cant > 0;
        });
      }
    } catch (err) {
      carrito = [];
    }
  }

  function guardarCarrito() {
    try {
      window.localStorage.setItem(CLAVE_CARRITO, JSON.stringify(carrito));
    } catch (err) {
      /* sin almacenamiento: el carrito vive solo en esta página */
    }
  }

  function agregarAlCarrito(id, color, texto, cant) {
    texto = (texto || "").trim();
    var existente = null;
    carrito.forEach(function (l) {
      if (l.id === id && l.color === color && (l.texto || "") === texto) existente = l;
    });
    if (existente) {
      existente.cant = Math.min(99, existente.cant + cant);
    } else {
      carrito.push({ id: id, color: color, texto: texto, cant: cant });
    }
    guardarCarrito();
    dibujarCarrito();
    var p = productoPorId(id);
    avisar((p ? p.nombre : "Producto") + " agregado al carrito.");
  }

  // El taller KASA (kasa.html) agrega al carrito desde su propio script
  window.ITO_agregarAlCarrito = function (id, color, texto, cant) { agregarAlCarrito(id, color, texto, cant || 1); };

  function totalCarrito() {
    var total = 0;
    var completo = true;
    carrito.forEach(function (l) {
      var p = productoPorId(l.id);
      var precio = precioDe(p, l.color);
      if (!p || precio === null || precio === undefined) completo = false;
      else total += precio * l.cant;
    });
    return { total: total, completo: completo };
  }

  /* Envío: zona elegida, costo y meta de envío gratis */
  var ENVIO = CATALOGO.envio || null;
  var CLAVE_ZONA = "ito3d-zona";

  function zonaElegida() {
    var id = null;
    try { id = window.localStorage.getItem(CLAVE_ZONA); } catch (e) { id = null; }
    if (!ENVIO) return null;
    for (var i = 0; i < ENVIO.zonas.length; i++) if (ENVIO.zonas[i].id === id) return ENVIO.zonas[i];
    return null;
  }

  function guardarZona(id) {
    try { window.localStorage.setItem(CLAVE_ZONA, id); } catch (e) { /* sin almacenamiento */ }
  }

  function pesoCarrito() {
    return carrito.reduce(function (s, l) {
      var p = productoPorId(l.id);
      return s + (p && p.envioKg ? p.envioKg : 1) * l.cant;
    }, 0);
  }

  // Devuelve { estado: "gratis" | "valor" | "cotizar" | "sin-zona", valor, faltan }
  function envioCarrito(subtotal) {
    if (!ENVIO) return { estado: "cotizar", valor: null, faltan: null };
    var zona = zonaElegida();
    var faltan = Math.max(0, ENVIO.gratisDesde - subtotal);
    if (zona && zona.base === null) return { estado: "cotizar", valor: null, faltan: null, zona: zona };
    if (subtotal >= ENVIO.gratisDesde) return { estado: "gratis", valor: 0, faltan: 0, zona: zona };
    if (!zona) return { estado: "sin-zona", valor: null, faltan: faltan };
    var extra = Math.max(0, Math.ceil(pesoCarrito() - zona.kgIncluidos - 1e-9));
    return { estado: "valor", valor: zona.base + extra * zona.kgExtra, faltan: faltan, zona: zona };
  }

  function textoPedido() {
    var t = totalCarrito();
    var lineas = ["Hola, quiero hacer este pedido:"];
    carrito.forEach(function (l) {
      var p = productoPorId(l.id);
      var detalle = [l.color];
      if (l.texto) detalle.push('personalizado con "' + l.texto + '"');
      lineas.push("- " + l.cant + " x " + p.nombre + " (" + detalle.join(", ") + ")");
    });
    var env = envioCarrito(t.total);
    if (!t.completo) {
      lineas.push("Total: por confirmar");
    } else {
      lineas.push("Subtotal: " + PESOS.format(t.total));
      if (env.zona) lineas.push("Destino: " + env.zona.nombre);
      if (env.estado === "gratis") lineas.push("Envío: gratis");
      else if (env.estado === "valor") lineas.push("Envío: " + PESOS.format(env.valor));
      else lineas.push("Envío: por cotizar (mi ciudad es: )");
      lineas.push("Total: " + (env.valor === null ? "por confirmar" : PESOS.format(t.total + env.valor)));
    }
    return lineas.join("\n");
  }

  function botonCantidad(texto, etiqueta, accion) {
    var b = crear("button", "qty__btn", texto);
    b.type = "button";
    b.setAttribute("aria-label", etiqueta);
    b.addEventListener("click", accion);
    return b;
  }

  function dibujarEnvio(pie, t, env) {
    if (!pie || !ENVIO) return;
    var caja = document.getElementById("carrito-envio");
    if (!caja) {
      caja = crear("div", "cart__ship");
      caja.id = "carrito-envio";
      var lab = crear("label", "cart__ship-label", "Destino del envío");
      lab.setAttribute("for", "carrito-zona");
      var sel = document.createElement("select");
      sel.id = "carrito-zona";
      var vacia = document.createElement("option");
      vacia.value = ""; vacia.textContent = "Elige tu ciudad";
      sel.appendChild(vacia);
      ENVIO.zonas.forEach(function (z) {
        var op = document.createElement("option");
        op.value = z.id; op.textContent = z.nombre;
        sel.appendChild(op);
      });
      sel.addEventListener("change", function () { guardarZona(sel.value); dibujarCarrito(); });
      caja.appendChild(lab);
      caja.appendChild(sel);
      caja.appendChild(crear("div", "cart__row", ""));
      caja.appendChild(crear("div", "cart__row", ""));
      caja.appendChild(crear("p", "cart__free", ""));
      var total = pie.querySelector(".cart__total");
      pie.insertBefore(caja, total);
    }
    var zona = zonaElegida();
    document.getElementById("carrito-zona").value = zona ? zona.id : "";
    var filas = caja.querySelectorAll(".cart__row");
    filas[0].textContent = "";
    filas[0].appendChild(crear("span", "", "Subtotal"));
    filas[0].appendChild(crear("span", "", t.completo ? PESOS.format(t.total) : "Por confirmar"));
    filas[1].textContent = "";
    filas[1].appendChild(crear("span", "", "Envío"));
    var valor = env.estado === "gratis" ? "Gratis" : env.estado === "valor" ? PESOS.format(env.valor)
      : env.estado === "cotizar" ? "Por cotizar" : "Elige el destino";
    filas[1].appendChild(crear("span", env.estado === "gratis" ? "cart__gratis" : "", valor));
    var libre = caja.querySelector(".cart__free");
    if (!t.completo || env.estado === "cotizar") libre.textContent = "";
    else if (env.estado === "gratis") libre.textContent = "Tu pedido tiene envío gratis.";
    else libre.textContent = "Te faltan " + PESOS.format(env.faltan) + " para el envío gratis (desde " + PESOS.format(ENVIO.gratisDesde) + ").";
  }

  function dibujarCarrito() {
    var lista = document.getElementById("carrito-lista");
    var vacio = document.getElementById("carrito-vacio");
    var pie = document.getElementById("carrito-pie");
    var totalEl = document.getElementById("carrito-total");
    var nota = document.getElementById("carrito-nota");
    var wa = document.getElementById("carrito-wa");

    var unidades = carrito.reduce(function (s, l) { return s + l.cant; }, 0);
    document.querySelectorAll(".cart-count").forEach(function (b) {
      b.textContent = String(unidades);
      b.hidden = unidades === 0;
    });
    document.querySelectorAll(".cart-btn").forEach(function (b) {
      b.setAttribute("aria-label", unidades ? "Abrir carrito, " + unidades + (unidades === 1 ? " producto" : " productos") : "Abrir carrito");
    });

    if (!lista) return;
    lista.textContent = "";
    vacio.hidden = carrito.length > 0;
    pie.hidden = carrito.length === 0;

    carrito.forEach(function (l, i) {
      var p = productoPorId(l.id);
      var li = crear("li", "cart-line");

      var foto = bloqueFoto(p, 0, "Foto", "cart-line__ph");
      li.appendChild(foto);

      var info = crear("div", "cart-line__info");
      var nombre = crear("a", "cart-line__name", p.nombre);
      nombre.href = "producto.html?id=" + encodeURIComponent(p.id);
      info.appendChild(nombre);
      info.appendChild(crear("span", "cart-line__meta", l.color + (l.texto ? ' · "' + l.texto + '"' : "")));

      var control = crear("div", "qty");
      control.appendChild(botonCantidad("−", "Quitar una unidad de " + p.nombre, function () {
        if (l.cant > 1) l.cant -= 1;
        else carrito.splice(i, 1);
        guardarCarrito();
        dibujarCarrito();
      }));
      var n = crear("span", "qty__n", String(l.cant));
      n.setAttribute("aria-label", l.cant + (l.cant === 1 ? " unidad" : " unidades"));
      control.appendChild(n);
      control.appendChild(botonCantidad("+", "Agregar una unidad de " + p.nombre, function () {
        l.cant = Math.min(99, l.cant + 1);
        guardarCarrito();
        dibujarCarrito();
      }));
      info.appendChild(control);
      li.appendChild(info);

      var lado = crear("div", "cart-line__side");
      lado.appendChild(crear("span", "cart-line__price", precioTexto(precioDe(p, l.color) === null ? null : precioDe(p, l.color) * l.cant)));
      var quitar = crear("button", "link-btn", "Quitar");
      quitar.type = "button";
      quitar.setAttribute("aria-label", "Quitar " + p.nombre + " del carrito");
      quitar.addEventListener("click", function () {
        carrito.splice(i, 1);
        guardarCarrito();
        dibujarCarrito();
      });
      lado.appendChild(quitar);
      li.appendChild(lado);

      lista.appendChild(li);
    });

    var t = totalCarrito();
    var env = envioCarrito(t.total);
    dibujarEnvio(pie, t, env);
    var conEnvio = t.completo && env.valor !== null;
    totalEl.textContent = conEnvio ? PESOS.format(t.total + env.valor) : "Por confirmar";
    if (!t.completo) nota.textContent = "Algunos precios aún no están definidos. Confirmamos el total por WhatsApp.";
    else if (env.estado === "sin-zona") nota.textContent = "Elige el destino para calcular el envío.";
    else if (env.estado === "cotizar") nota.textContent = "Para tu zona cotizamos el envío por WhatsApp.";
    else nota.textContent = "Paga este valor en Wompi.";
    if (wa) wa.href = waLink(textoPedido());
  }

  function setupCarrito() {
    leerCarrito();
    dibujarCarrito();

    var vaciar = document.getElementById("carrito-vaciar");
    if (vaciar) {
      vaciar.addEventListener("click", function () {
        carrito = [];
        guardarCarrito();
        dibujarCarrito();
      });
    }
    // Si se agrega algo desde otra pestaña, esta se actualiza
    window.addEventListener("storage", function (e) {
      if (e.key === CLAVE_CARRITO) {
        leerCarrito();
        dibujarCarrito();
      }
    });
  }

  /* 4. Enlaces de WhatsApp y precios en tarjetas ------------------------ */

  function setupWhatsAppLinks() {
    document.querySelectorAll("a[data-wa]").forEach(function (a) {
      var texto = a.getAttribute("data-wa-text");
      if (texto) a.href = waLink(texto);
      a.target = "_blank";
      a.rel = "noopener";
    });
  }

  function setupPrecios() {
    document.querySelectorAll("[data-precio]").forEach(function (n) {
      var p = productoPorId(n.getAttribute("data-precio"));
      if (p) n.textContent = precioListado(p);
    });
  }

  /* Página de Ayuda: tarifas de envío y días de fabricación salen del catálogo */
  function setupAyuda() {
    if (CATALOGO.diasFabricacion) {
      document.querySelectorAll("[data-dias]").forEach(function (n) { n.textContent = CATALOGO.diasFabricacion; });
    }
    var tabla = document.getElementById("tabla-envios");
    var envio = CATALOGO.envio;
    if (!tabla || !envio) return;
    tabla.textContent = "";
    envio.zonas.forEach(function (z) {
      var tr = document.createElement("tr");
      tr.appendChild(crear("th", "", z.nombre)).setAttribute("scope", "row");
      if (z.base === null || z.base === undefined) {
        tr.appendChild(crear("td", "", "Se cotiza por WhatsApp")).setAttribute("colspan", "2");
      } else {
        tr.appendChild(crear("td", "", PESOS.format(z.base)));
        tr.appendChild(crear("td", "", PESOS.format(z.kgExtra)));
      }
      tabla.appendChild(tr);
    });
    var gratis = document.getElementById("envio-gratis");
    if (gratis && envio.gratisDesde) gratis.textContent = "El envío es gratis en pedidos desde " + PESOS.format(envio.gratisDesde) + ".";
  }

  /* 5. Menú del celular ------------------------------------------------- */

  function setupMenu() {
    var toggle = document.querySelector(".menu-toggle");
    var menu = document.getElementById("menu-principal");
    if (!toggle || !menu) return;

    function setOpen(abierto) {
      menu.classList.toggle("is-open", abierto);
      toggle.setAttribute("aria-expanded", String(abierto));
      toggle.setAttribute("aria-label", abierto ? "Cerrar menú" : "Abrir menú");
    }

    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    menu.addEventListener("click", function (e) {
      if (e.target.closest("a")) setOpen(false);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        toggle.focus();
      }
    });
  }

  /* 6. Ficha de producto ------------------------------------------------ */

  function dibujarProducto(p) {
    var cat = categoriaPorId(p.categoria);
    document.title = p.nombre + " · ITO 3D";

    document.getElementById("producto-nombre").textContent = p.nombre;
    document.getElementById("crumb-producto").textContent = p.nombre;
    document.getElementById("producto-precio").textContent = precioListado(p);
    var desc = document.getElementById("producto-desc");
    desc.textContent = p.descripcion || "[DESCRIPCIÓN CORTA]";
    // Productos con página propia (ej. el taller KASA): enlace para diseñarlo allá
    if (p.enlace && !document.getElementById("producto-enlace")) {
      var ir = crear("a", "btn btn--outline", "Diséñala en 3D en el taller KASA");
      ir.id = "producto-enlace";
      ir.href = p.enlace;
      ir.style.marginTop = "14px";
      desc.insertAdjacentElement("afterend", ir);
    }
    document.getElementById("spec-medidas").textContent = medidasTexto(p);
    var mat = materialDe(p);
    document.getElementById("spec-material").textContent = mat ? mat.detalle : "[MATERIAL]";
    document.getElementById("producto-ejemplo").hidden = !p.ejemplo;
    document.getElementById("producto-dias").textContent =
      ((p.dias || CATALOGO.diasFabricacion) ? "Se fabrica en " + (p.dias || CATALOGO.diasFabricacion) + " días hábiles" : "Tiempo de fabricación a confirmar") + " · envío a todo el país" + (CATALOGO.envio ? ", gratis desde " + PESOS.format(CATALOGO.envio.gratisDesde) : "");

    var crumb = document.getElementById("crumb-cat");
    if (cat && crumb) {
      crumb.textContent = cat.nombre;
      crumb.href = "tienda.html?categoria=" + encodeURIComponent(cat.id);
    }

    // Opciones (pieza o tamaño), si el producto las tiene
    var grupoColor = document.getElementById("swatches").closest(".field-group");
    var previo = document.getElementById("grupo-opcion");
    if (previo) previo.remove();
    if (p.opciones && p.opciones.length && grupoColor) {
      var fs = crear("div", "field-group");
      fs.id = "grupo-opcion";
      var lab = crear("label", "", (p.opcionesNombre || "Opción") + ":");
      lab.setAttribute("for", "opcion");
      lab.style.fontWeight = "600";
      var sel = document.createElement("select");
      sel.id = "opcion";
      p.opciones.forEach(function (o) {
        var op = document.createElement("option");
        op.value = o; op.textContent = o;
        sel.appendChild(op);
      });
      fs.appendChild(lab);
      fs.appendChild(sel);
      grupoColor.parentNode.insertBefore(fs, grupoColor);
    }

    // Colores
    var cont = document.getElementById("swatches");
    cont.textContent = "";
    p.colores.forEach(function (nombre, i) {
      var label = crear("label", "swatch");
      var input = document.createElement("input");
      input.type = "radio";
      input.name = "color";
      input.value = nombre;
      if (i === 0) input.checked = true;
      label.appendChild(input);
      label.appendChild(crear("span", "swatch__dot sw--" + (CLASE_COLOR[nombre] || "carbon")));
      label.appendChild(crear("span", "sr-only", nombre));
      cont.appendChild(label);
    });
    document.getElementById("color-elegido").textContent = p.colores[0];

    // Galería: foto grande + miniaturas
    var principal = document.getElementById("foto-principal");
    var miniaturas = document.querySelector(".gallery__thumbs");
    var NOMBRES_FOTO = { solo: "Producto", colores: "Colores", ambiente: "Ambiente", uso: "En uso", dimensiones: "Medidas",
      detalle: "Detalle", "en-mano": "En mano", cable: "Cable", "por-dentro": "Por dentro", plato: "Plato", "plato-removible": "Plato removible",
      "en-tablero": "En el tablero", kit: "Kit completo" };
    function etiquetaFoto(r) {
      var m = r.match(/_(?:\d_)?([a-z-]+)\.webp(?:\?.*)?$/);
      return m && NOMBRES_FOTO[m[1]] ? NOMBRES_FOTO[m[1]] : "";
    }
    var iColores = -1;
    function pintarGaleria(fotos, titulo) {
      if (!principal || !miniaturas || !fotos || !fotos.length) return;
      var etiquetas = fotos.map(etiquetaFoto);
      var grande = document.createElement("img");
      grande.alt = titulo;
      principal.textContent = "";
      principal.classList.add("ph--foto");
      principal.appendChild(grande);
      miniaturas.textContent = "";
      miniaturas.style.gridTemplateColumns = "repeat(" + fotos.length + ", minmax(0, 1fr))";
      fotos.forEach(function (ruta, i) {
        var b = crear("button", "thumb thumb--foto" + (i === 0 ? " is-active" : ""));
        b.type = "button";
        b.setAttribute("aria-label", "Ver foto: " + (etiquetas[i] || i + 1));
        b.setAttribute("aria-pressed", i === 0 ? "true" : "false");
        var mini = document.createElement("img");
        mini.src = ruta;
        mini.alt = "";
        mini.loading = "lazy";
        b.appendChild(mini);
        b.addEventListener("click", function () {
          grande.src = ruta;
          grande.alt = titulo + " · " + (etiquetas[i] || "");
          Array.prototype.forEach.call(miniaturas.children, function (o) {
            o.classList.toggle("is-active", o === b);
            o.setAttribute("aria-pressed", o === b ? "true" : "false");
          });
        });
        miniaturas.appendChild(b);
      });
      grande.src = fotos[0];
      iColores = etiquetas.indexOf("Colores");
    }
    pintarGaleria(p.fotos, p.nombre);
    // al elegir un color, mostrar la foto con todos los colores
    cont.addEventListener("change", function () {
      var t = iColores > -1 && miniaturas && miniaturas.children[iColores];
      if (t) t.click();
    });

    // Piezas: lista con fotos de cada una; al elegirla cambia la galería
    var seccion = document.getElementById("piezas");
    var selPieza = document.getElementById("opcion");
    if (seccion) seccion.hidden = !(p.piezas && p.piezas.length);
    if (seccion && p.piezas && p.piezas.length) {
      document.getElementById("piezas-intro").textContent = p.piezasIntro || "";
      var lista = document.getElementById("piezas-lista");
      lista.textContent = "";
      var tarjetas = [];
      function piezaDeOpcion(valor) {
        return p.piezas.filter(function (z) { return (z.opciones || [z.nombre]).indexOf(valor) > -1; })[0];
      }
      function marcar(valor) {
        var z = piezaDeOpcion(valor);
        tarjetas.forEach(function (t) { t.el.classList.toggle("is-elegida", t.pieza === z); });
        pintarGaleria(z ? z.fotos : p.fotos, z ? p.nombre + " · " + z.nombre : p.nombre);
      }
      p.piezas.forEach(function (z) {
        var card = crear("article", "pieza");
        var fotos = crear("div", "pieza__fotos");
        z.fotos.forEach(function (ruta) {
          var b = crear("button", "pieza__foto");
          b.type = "button";
          var im = document.createElement("img");
          im.src = ruta; im.alt = z.nombre + " · " + etiquetaFoto(ruta); im.loading = "lazy";
          b.appendChild(im);
          b.appendChild(crear("span", "", etiquetaFoto(ruta)));
          b.addEventListener("click", function () { elegir(); });
          fotos.appendChild(b);
        });
        card.appendChild(fotos);
        card.appendChild(crear("h3", "pieza__nombre", z.nombre));
        card.appendChild(crear("p", "pieza__desc", z.descripcion));
        var pie = crear("div", "pieza__pie");
        pie.appendChild(crear("span", "", z.medidas));
        var boton = crear("button", "btn btn--outline btn--sm", "Elegir esta pieza");
        boton.type = "button";
        boton.addEventListener("click", function () { elegir(); });
        pie.appendChild(boton);
        card.appendChild(pie);
        function elegir() {
          if (selPieza) {
            selPieza.value = (z.opciones || [z.nombre])[0];
            selPieza.dispatchEvent(new Event("change"));
          }
          var g = document.querySelector(".gallery");
          if (g) g.scrollIntoView({ behavior: "smooth", block: "start" });
        }
        tarjetas.push({ el: card, pieza: z });
        lista.appendChild(card);
      });
      if (selPieza) {
        selPieza.addEventListener("change", function () { marcar(selPieza.value); });
        marcar(selPieza.value);
      }
    }

    // Personalización
    var campo = document.getElementById("campo-personalizacion");
    campo.hidden = !p.personalizable;
    var sinValor = p.extraPersonalizacion === null || p.extraPersonalizacion === undefined;
    document.getElementById("etiqueta-personalizacion").textContent = sinValor
      ? "Personalización: escribe el nombre, texto o logo que quieres"
      : "Personalización (opcional, + " + PESOS.format(p.extraPersonalizacion) + ")";

    // Relacionados: primero los de la misma categoría
    var rel = document.getElementById("relacionados");
    rel.textContent = "";
    var otros = CATALOGO.productos.filter(function (x) { return x.id !== p.id; });
    otros.sort(function (a, b) {
      return (b.categoria === p.categoria ? 1 : 0) - (a.categoria === p.categoria ? 1 : 0);
    });
    otros.slice(0, 4).forEach(function (x) {
      var a = crear("a", "related-card");
      a.href = "producto.html?id=" + encodeURIComponent(x.id);
      a.appendChild(bloqueFoto(x, 0, "Foto"));
      a.appendChild(crear("span", "related-card__name", x.nombre));
      a.appendChild(crear("span", "", precioListado(x)));
      rel.appendChild(a);
    });
  }

  function setupProduct() {
    var nombre = document.getElementById("producto-nombre");
    if (!nombre) return;

    var id = new URLSearchParams(window.location.search).get("id") || (CATALOGO.productos[0] && CATALOGO.productos[0].id);
    var producto = productoPorId(id) || CATALOGO.productos[0];
    if (producto) dibujarProducto(producto);

    var colorLabel = document.getElementById("color-elegido");
    var personal = document.getElementById("personalizacion");
    var pedir = document.getElementById("pedir-wa");

    function colorActual() {
      var marcado = document.querySelector('input[name="color"]:checked');
      var color = marcado ? marcado.value : "";
      var opcion = document.getElementById("opcion");
      return opcion ? opcion.value + " · " + color : color;
    }

    function textoPersonal() {
      return personal && !personal.closest("[hidden]") ? personal.value.trim() : "";
    }

    function actualizarWhatsApp() {
      var color = colorActual();
      var marcado = document.querySelector('input[name="color"]:checked');
      var precioNodo = document.getElementById("producto-precio");
      if (precioNodo && producto && document.getElementById("opcion")) precioNodo.textContent = precioTexto(precioDe(producto, color));
      if (colorLabel) colorLabel.textContent = marcado ? marcado.value : "";

      var texto = "Hola, quiero pedir: " + nombre.textContent.trim();
      if (color) texto += ", " + (document.getElementById("opcion") ? color.replace(" · ", ", color ") : "color " + color);
      if (textoPersonal()) texto += ', personalizado con "' + textoPersonal() + '"';
      texto += ". " + window.location.href;
      if (pedir) pedir.href = waLink(texto);
    }

    document.getElementById("swatches").addEventListener("change", actualizarWhatsApp);
    var selOpcion = document.getElementById("opcion");
    if (selOpcion) selOpcion.addEventListener("change", actualizarWhatsApp);
    if (personal) personal.addEventListener("input", actualizarWhatsApp);
    actualizarWhatsApp();

    var agregar = document.getElementById("agregar-carrito");
    if (agregar && producto) {
      agregar.addEventListener("click", function () {
        agregarAlCarrito(producto.id, colorActual(), textoPersonal(), 1);
        cerrarVentanas();
        abrirVentana(document.getElementById("carrito-panel"));
      });
    }
  }

  /* 7. Formulario Cotiza tu diseño -------------------------------------- */

  function setupQuoteForm() {
    var form = document.getElementById("form-cotiza");
    if (!form) return;

    var archivo = document.getElementById("q-archivo");
    var enlace = document.getElementById("q-enlace");
    var estado = document.getElementById("form-estado");
    var MAX_BYTES = 50 * 1024 * 1024; // 50 MB, según el brief

    // Hace falta el archivo o el enlace (uno de los dos)
    function revisarArchivoOEnlace() {
      var hayArchivo = archivo.files && archivo.files.length > 0;
      var hayEnlace = enlace.value.trim() !== "";
      var mensaje = "";

      if (!hayArchivo && !hayEnlace) {
        mensaje = "Sube el archivo o pega el enlace del modelo.";
      } else if (hayArchivo && archivo.files[0].size > MAX_BYTES) {
        mensaje = "El archivo pesa más de 50 MB.";
      }
      archivo.setCustomValidity(mensaje);
    }

    archivo.addEventListener("change", revisarArchivoOEnlace);
    enlace.addEventListener("input", revisarArchivoOEnlace);
    revisarArchivoOEnlace();

    function valor(nombre) {
      var campo = form.elements[nombre];
      return campo ? String(campo.value).trim() : "";
    }

    function textoSolicitud() {
      var lineas = ["Hola, quiero cotizar una pieza."];
      lineas.push("Nombre: " + valor("nombre"));
      lineas.push("WhatsApp: " + valor("whatsapp"));
      lineas.push("Correo: " + valor("correo"));
      if (archivo.files.length) lineas.push("Archivo: " + archivo.files[0].name + " (lo adjunto en este chat)");
      if (valor("enlace")) lineas.push("Enlace del modelo: " + valor("enlace"));
      lineas.push("Origen del archivo: " + valor("origen"));
      lineas.push("Licencia: " + valor("licencia"));
      lineas.push("Cantidad: " + valor("cantidad"));
      if (valor("fecha")) lineas.push("Para cuándo: " + valor("fecha"));
      if (valor("color")) lineas.push("Color o material: " + valor("color"));
      lineas.push("Para qué es: " + valor("uso"));
      lineas.push("Confirmo que tengo derecho a usar este archivo y acepto las condiciones.");
      return lineas.join("\n");
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      revisarArchivoOEnlace();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      /* La solicitud llega por WhatsApp, que es donde ITO 3D responde la cotización.
         Un enlace de WhatsApp no puede llevar el archivo: la persona lo adjunta en el chat.
         TODO: guardar también cada solicitud en correo y hoja de cálculo (ver README). */
      var url = waLink(textoSolicitud());
      window.open(url, "_blank", "noopener");

      estado.textContent = "";
      var msg = archivo.files.length
        ? "Se abrió WhatsApp con tu solicitud. Adjunta el archivo en el chat y envíalo. "
        : "Se abrió WhatsApp con tu solicitud. Envíala desde el chat. ";
      estado.appendChild(document.createTextNode(msg));
      estado.appendChild(document.createTextNode("¿No se abrió? "));
      var a = crear("a", "", "Toca aquí para abrir WhatsApp");
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener";
      estado.appendChild(a);
    });
  }

  /* 8. Formulario Empresas ---------------------------------------------- */

  function setupEmpresaForm() {
    var form = document.getElementById("form-empresa");
    if (!form) return;
    var estado = document.getElementById("form-empresa-estado");
    var select = document.getElementById("e-producto");
    var cat = window.ITO_CATALOGO;

    if (cat && select) {
      cat.productos.forEach(function (p) {
        var o = crear("option", "", p.nombre);
        o.value = p.nombre;
        select.appendChild(o);
      });
      ["Otro producto", "Aún no lo sé, necesito asesoría"].forEach(function (t) {
        var o = crear("option", "", t);
        o.value = t;
        select.appendChild(o);
      });
    }

    function valor(n) { var c = form.elements[n]; return c ? String(c.value).trim() : ""; }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var l = ["Hola, quiero una propuesta para mi empresa."];
      l.push("Empresa: " + valor("empresa"));
      l.push("Contacto: " + valor("contacto"));
      l.push("WhatsApp: " + valor("whatsapp"));
      l.push("Correo: " + valor("correo"));
      l.push("Producto: " + valor("producto"));
      l.push("Cantidad: " + valor("cantidad"));
      if (valor("fecha")) l.push("Para cuándo: " + valor("fecha"));
      if (valor("detalle")) l.push("Detalles: " + valor("detalle"));
      l.push("Adjunto el logo en este chat.");
      var url = waLink(l.join("\n"));
      window.open(url, "_blank", "noopener");
      estado.textContent = "Se abrió WhatsApp con tu solicitud. Adjunta tu logo y envíala. ¿No se abrió? ";
      var a = crear("a", "", "Toca aquí para abrir WhatsApp");
      a.href = url; a.target = "_blank"; a.rel = "noopener";
      estado.appendChild(a);
    });
  }

  /* Inicio -------------------------------------------------------------- */

  setupWhatsAppLinks();
  setupMenu();
  setupVentanas();
  setupTienda();
  setupCarrito();
  setupPrecios();
  setupAyuda();
  setupProduct();
  setupQuoteForm();
  setupEmpresaForm();
})();
