

// =========================================================
// CACHE EN LOCALSTORAGE
// =========================================================
// Guarda la respuesta de cada API en localStorage junto con su
// marca de tiempo. Mientras el dato siga "fresco" (no haya pasado
// su TTL) NO se vuelve a llamar a la API: se sirve la copia local.
// Si la API falla, se intenta devolver la última copia guardada.
// =========================================================

const PREFIJO_CACHE = "finanzavista_cache_";

const TTL_POR_FUENTE = {
  noticias: 30 * 60 * 1000, // 30 minutos
  indices: 5 * 60 * 1000, // 5 minutos
  criptos: 5 * 60 * 1000, // 5 minutos
  divisas: 10 * 60 * 1000, // 10 minutos
  commodities: 12 * 60 * 60 * 1000, // 12 horas
  empresas: 24 * 60 * 60 * 1000, // 24 horas (cierre diario)
  dolares: 15 * 60 * 1000, // 15 minutos
  riesgoPais: 24 * 60 * 60 * 1000 // 24 horas
};

function guardarEnCache(claveFinal, datos) {
  try {
    localStorage.setItem(claveFinal, JSON.stringify({ guardadoEn: Date.now(), datos }));
  } catch (error) {
    console.warn("No se pudo guardar en localStorage:", error);
  }
  return datos;
}

/**
 * Devuelve el dato de la caché si está fresco (no pasó el TTL).
 * Si no existe o venció, ejecuta el cargador (fetch a la API),
 * guarda el resultado y lo devuelve.
 * Si la API falla, intenta devolver la copia guardada aunque esté vencida.
 *
 * @param {boolean} forzar  - Si es true, ignora la caché y fuerza el fetch
 *                            (pero igual guarda el resultado fresco).
 */
function obtenerConCache(clave, cargador, ttlMs, forzar = false) {
  const claveFinal = PREFIJO_CACHE + clave;
  const ttl = ttlMs !== undefined ? ttlMs : TTL_POR_FUENTE[clave];
  let registro = null;

  /* ---- Lectura de caché (solo si NO se fuerza) ---- */
  if (!forzar) {
    try {
      const crudo = localStorage.getItem(claveFinal);
      if (crudo) {
        registro = JSON.parse(crudo);
        const fresco = ttl === 0 || Date.now() - registro.guardadoEn < ttl;
        if (fresco && registro.datos !== undefined) {
          console.log(`📦 "${clave}" servido desde localStorage (sin llamar a la API)`);
          return Promise.resolve(registro.datos);
        }
      }
    } catch (error) {
      console.warn(`No se pudo leer localStorage para "${clave}":`, error);
    }
  } else {
    console.log(`⚡ "${clave}" forzado — se recarga desde la API`);
  }

  /* ---- Fetch a la API y guardado en caché ---- */
  return cargador()
    .then(datos => guardarEnCache(claveFinal, datos))
    .catch(error => {
      if (registro && registro.datos !== undefined) {
        console.warn(`La API falló para "${clave}", se usa la copia guardada.`, error);
        return registro.datos;
      }
      throw error;
    });
}

/**
 * Limpia TODAS las entradas de caché del localStorage.
 * Se usa antes de forzar una recarga completa.
 */
function limpiarCache() {
  const clavesABorrar = Object.keys(localStorage)
    .filter(k => k.startsWith(PREFIJO_CACHE));
  clavesABorrar.forEach(k => localStorage.removeItem(k));
  console.log(`🧹 Caché limpiada (${clavesABorrar.length} entradas borradas)`);
}

/**
 * Recarga forzada de TODAS las fuentes de datos.
 * Limpia la caché, muestra estados de carga y vuelve a pedir todo.
 */
function recargarDatos() {
  limpiarCache();
  mostrarCargando();
  iniciarNoticia(true);
  iniciarIndices(true);
  iniciarCriptos(true);
  iniciarDivisas(true);
  cargarEmpresasTabla(true);
  cargarDolares(true);
  cargarRiesgoPais(true);
  actualizarChipActualizado();
}

// =========================================================
// UTILIDADES DE SEGURIDAD (anti-XSS)
// =========================================================

// Escapa texto que viene de APIs externas antes de inyectarlo con innerHTML
function escaparHTML(texto) {
  return String(texto ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

// Solo permite URLs http/https en href y src (evita javascript: o datos raros)
function urlSegura(url) {
  try {
    const u = new URL(url);
    return (u.protocol === "http:" || u.protocol === "https:") ? u.href : "#";
  } catch {
    return "#";
  }
}

// =========================================================
// ESTADOS DE CARGA
// =========================================================

// Muestra "Cargando…" en cada contenedor mientras llegan los datos
function mostrarCargando() {
  const contenedores = [
    { id: "newsList", html: "<p class='empty-state'>Cargando noticias…</p>" },
    { id: "marketTableBody", html: "<tr><td colspan='5' class='empty-state'>Cargando índices…</td></tr>" },
    { id: "fxTableBody", html: "<tr><td colspan='4' class='empty-state'>Cargando divisas…</td></tr>" },
    { id: "cryptos", html: "<p class='empty-state'>Cargando criptomonedas…</p>" },
    { id: "companiesWidget", html: "<tr><td colspan='5' class='empty-state'>Cargando empresas…</td></tr>" },
    { id: "cuerpo-tabla-dolares", html: "<tr><td colspan='3' class='empty-state'>Cargando dólares…</td></tr>" }
  ];

  contenedores.forEach(({ id, html }) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = html;
  });
}

// Actualiza el chip "Actualizado HH:MM" con la hora real
function actualizarChipActualizado() {
  const chip = document.getElementById("actualizadoIndices");
  if (!chip) return;
  const ahora = new Date();
  const hora = ahora.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });
  chip.textContent = `Actualizado ${hora}`;
}

// Rellena las mini-stats del hero con los primeros índices reales
function actualizarMiniStats(datos) {
  const contenedor = document.getElementById("miniStats");
  if (!contenedor || !datos || !datos.markets || !Array.isArray(datos.markets.us)) return;

  const indices = datos.markets.us;
  if (indices.length === 0) return;

  contenedor.innerHTML = indices.slice(0, 3).map(indice => {
    const subio = indice.price_movement && indice.price_movement.movement === "Up";
    const pct = Number(indice.price_movement?.percentage ?? 0);
    return `
      <div class="mini-card">
        <div class="mini-label">${escaparHTML(indice.name)}</div>
        <div class="mini-value ${subio ? "positive" : "negative"}">${pct >= 0 ? "+" : ""}${pct.toFixed(2)}%</div>
      </div>
    `;
  }).join("");
}

// Actualiza el chip "Actualizado HH:MM" indicando si los datos vienen de caché
function actualizarChipActualizado(forzado = false) {
  const chip = document.getElementById("actualizadoIndices");
  if (!chip) return;
  const ahora = new Date();
  const hora = ahora.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });
  const textoBase = `Actualizado ${hora}`;
  chip.textContent = forzado ? `${textoBase} · Forzado` : textoBase;
  chip.classList.toggle("cache-fresh", !forzado);
}

// Muestra los placeholders y la hora apenas carga el script
mostrarCargando();
actualizarChipActualizado();

///Noticias
async function cargarNoticias(forzar = false) {
    try {
    const datos = await obtenerConCache("noticias", async () => {
      const respuesta = await fetch("/api/noticias");
      if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
      return respuesta.json();
    }, undefined, forzar);
    return datos;
  } catch (error) {
    console.log("No pude traer los datos:", error);
    return[];
  }
}

function validarNoticia(datos) {
  const contenedor = document.getElementById("newsList");

  // 🛡️ VALIDACIÓN 1: ¿es un array?
  if (!Array.isArray(datos)) {
    console.error("Los datos no son un array");
    return false;
  }

  // 🛡️ VALIDACIÓN 2: ¿está vacío?
  if (datos.length === 0) {
    contenedor.innerHTML = "<p>No hay noticias</p>";
    return false;
  }

  return true;
}

function renderizarNoticia(datos){
const contenedor = document.getElementById("newsList");

    contenedor.innerHTML = datos.slice(0,4).map((noticia) => `
      <article class="news-card">
        <img src="${urlSegura(noticia.image)}" alt="${escaparHTML(noticia.headline)}" />
        <div class="news-content">
          <span class="news-source">${escaparHTML(noticia.source)}</span>
          <h3>${escaparHTML(noticia.headline)}</h3>
          <p>${escaparHTML(noticia.summary)}</p>
          <a href="${urlSegura(noticia.url)}" target="_blank" rel="noopener noreferrer">
            Leer más
          </a>
        </div>
      </article>
    `).join("");
}

async function iniciarNoticia(forzar = false) {
  const datos = await cargarNoticias(forzar);
  if(validarNoticia(datos)===true){
  renderizarNoticia(datos);}
}

iniciarNoticia();

///Índices
async function cargarIndices(forzar = false) {
  try{
    const datos = await obtenerConCache("indices", async () => {
      const respuesta = await fetch("http://localhost:3000/api/indices");
      if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
      return respuesta.json();
    }, undefined, forzar);
    return datos;
  }
  catch(error){
    console.error("No se pueden mostrar los índices:", error);
    return [];
  }
}

function validarIndices(datos) {
  // ¿Es un objeto con la estructura esperada (datos.markets.us)?
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
    console.error("Los datos de índices no son válidos");
    return false;
  }

  return true;
}

function renderizarIndices(datos) {
  const contenedor = document.getElementById("marketTableBody");

  if (!contenedor) return;

  // El array está dentro de datos.markets.us
  const indices = datos.markets.us;

  if (!Array.isArray(indices) || indices.length === 0) {
    contenedor.innerHTML = "<tr><td colspan='5'>No hay índices disponibles</td></tr>";
    return;
  }

  // Ahora SÍ es un array, usamos map
contenedor.innerHTML = indices.map(indice => {
    const movimiento = indice.price_movement || { movement: 'Neutral', percentage: 0, value: 0 };
    const claseMovimiento = movimiento.movement === 'Up' ? 'trend-up' : (movimiento.movement === 'Down' ? 'trend-down' : '');
    const signo = movimiento.movement === 'Up' ? '+' : '';

    return `
    <tr>
      <td>${escaparHTML(indice.name)}</td>
      <td>$${indice.price.toFixed(2)}</td>
      <td class="${claseMovimiento}">${signo}${movimiento.percentage.toFixed(2)}%</td>
      <td>$${movimiento.value.toFixed(2)}</td>
      <td class="${claseMovimiento}">${escaparHTML(movimiento.movement)}</td>
    </tr>
    `;
  }).join("");


}

async function iniciarIndices(forzar = false) {
  const datos = await cargarIndices(forzar);
  if(validarIndices(datos) === true) {
    renderizarIndices(datos);
    actualizarMiniStats(datos);
    actualizarChipActualizado(forzar);
  }
}

iniciarIndices();


///Criptomonedas
async function cargarCriptos(forzar = false) {
  try {
    const datos = await obtenerConCache("criptos", async () => {
      const respuesta = await fetch("http://localhost:3000/api/cryptos");
      if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
      return respuesta.json();
    }, undefined, forzar);
    return datos;
  }
  catch(error) {
    console.error("No se pueden mostrar las criptomonedas:", error);
    return [];
  }
}

function validarCriptos(datos) {
  // ¿Es un array?
  if (!Array.isArray(datos)) {
    console.error("Los datos de criptos no son un array");
    return false;
  }

  return true;
}

function renderizarCriptos(datos) {
  const contenedor = document.getElementById("cryptos");

  if (!contenedor) return;

  // CoinGecko devuelve un array directamente
  if (!Array.isArray(datos) || datos.length === 0) {
    contenedor.innerHTML = "<p>No hay criptomonedas disponibles</p>";
    return;
  }

  // Renderizar como tarjetas (metric-card)
  contenedor.innerHTML = datos.map(cripto => {
    // Determina si subió o bajó basado en el cambio porcentual
    const esPositivo = cripto.price_change_percentage_24h > 0;
    const claseMovimiento = esPositivo ? 'trend-up' : 'trend-down';
    const signo = esPositivo ? '+' : '';

    return `
      <article class="panel metric-card">
        <div>
          <div class="metric-name">${escaparHTML(cripto.name)}</div>
          <div class="metric-value-lg">$${cripto.current_price.toFixed(2)}</div>
        </div>
        <span class="metric-trend ${claseMovimiento}">${signo}${cripto.price_change_percentage_24h.toFixed(2)}%</span>
      </article>
    `;
  }).join("");

  console.log("✅ Criptomonedas renderizadas exitosamente");
}

async function iniciarCriptos(forzar = false) {
  const datos = await cargarCriptos(forzar);
  if(validarCriptos(datos) === true) {
    renderizarCriptos(datos);
  }
}

iniciarCriptos();

///Divisas y Forex
async function cargarDivisas(forzar = false) {
  try {
    const datos = await obtenerConCache("divisas", async () => {
      const respuesta = await fetch("http://localhost:3000/api/forex");
      if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
      return respuesta.json();
    }, undefined, forzar);
    return datos;
  }
  catch(error) {
    console.error("No se pueden mostrar las divisas:", error);
    return [];
  }
}

function validarDivisas(datos) {
  // ¿Es un array?
  if (!Array.isArray(datos)) {
    console.error("Los datos de divisas no son un array");
    return false;
  }

  return true;
}

function renderizarDivisas(datos) {
  const contenedor = document.getElementById("fxTableBody");

  if (!contenedor) return;

  // El servidor devuelve un array directamente
  if (!Array.isArray(datos) || datos.length === 0) {
    contenedor.innerHTML = "<tr><td colspan='4'>No hay divisas disponibles</td></tr>";
    return;
  }

  // Renderizar como filas de tabla
    contenedor.innerHTML = datos.map(divisa => {
    const movimiento = divisa.price_movement || { movement: 'Neutral', percentage: 0, value: 0 };
    const claseMovimiento = movimiento.movement === 'Up' ? 'trend-up' : (movimiento.movement === 'Down' ? 'trend-down' : '');
    const signo = movimiento.movement === 'Up' ? '+' : '';

    return `
      <tr>
        <td>${escaparHTML(divisa.name)} (ARS$)</td>
        <td>${divisa.price.toFixed(2)}</td>
        <td class="${claseMovimiento}">${signo}${movimiento.percentage.toFixed(2)}%</td>
        <td>${movimiento.value.toFixed(2)}</td>
      </tr>
    `;
  }).join("");

  console.log("✅ Divisas renderizadas exitosamente");
}

async function iniciarDivisas(forzar = false) {
  const datos = await cargarDivisas(forzar);
  if(validarDivisas(datos) === true) {
    renderizarDivisas(datos);

  }
}

iniciarDivisas();




const datosAcciones = {
    AAPL: {
        nombre: "Apple",
        precios: [225, 227, 226, 230, 229, 232, 234],
        precioActual: 234,
        variacion: "+2.45%"
    },

    MSFT: {
        nombre: "Microsoft",
        precios: [505, 507, 510, 508, 512, 515, 518],
        precioActual: 518,
        variacion: "+1.87%"
    },

    NVDA: {
        nombre: "NVIDIA",
        precios: [181, 184, 182, 187, 189, 191, 195],
        precioActual: 195,
        variacion: "+3.21%"
    },

    AMZN: {
        nombre: "Amazon",
        precios: [228, 230, 229, 232, 235, 234, 238],
        precioActual: 238,
        variacion: "+2.76%"
    },

    GOOGL: {
        nombre: "Google",
        precios: [201, 203, 202, 205, 207, 206, 209],
        precioActual: 209,
        variacion: "+1.94%"
    }
};

const canvas = document.getElementById("graficoAcciones");

const grafico = new Chart(canvas, {
    type: "line",

    data: {
        labels: [
            "09:30",
            "10:00",
            "10:30",
            "11:00",
            "11:30",
            "12:00",
            "12:30"
        ],

        datasets: [{
            label: "Apple",
            data: datosAcciones.AAPL.precios,

            borderWidth: 2,

            tension: 0.4,

            fill: true,

            pointRadius: 3
        }]
    },

    options: {
  responsive: true,
  maintainAspectRatio: false,

  scales: {
    x: {
      ticks: {
        maxTicksLimit: 6
      }
    }
  }
}
});

const selectorAccion = document.getElementById("selectorAccion");

const precioActual = document.getElementById("precioActual");

const variacion = document.getElementById("variacion");

selectorAccion.addEventListener("change", () => {

    const simbolo = selectorAccion.value;

    const accion = datosAcciones[simbolo];

    grafico.data.datasets[0].label = accion.nombre;

    grafico.data.datasets[0].data = accion.precios;

    precioActual.textContent = `$${accion.precioActual.toFixed(2)}`;

    variacion.textContent = accion.variacion;

    grafico.update();
});


async function cargarEmpresasTabla(forzar = false) {

    try {

        const empresas = await obtenerConCache("empresas", async () => {

            const respuesta = await fetch("/api/empresas");

            if (!respuesta.ok) {
                throw new Error(`HTTP ${respuesta.status}`);
            }

            return respuesta.json();
        }, undefined, forzar);

        console.log("Empresas recibidas:", empresas);

        renderizarEmpresasTabla(empresas);

    } catch (error) {

        console.error(
            "No se pudieron cargar las empresas:",
            error
        );
    }
}

cargarEmpresasTabla();

function renderizarEmpresasTabla(resultados) {

    const tabla = document.getElementById("companiesWidget");

    if (!tabla) return;

    if (!Array.isArray(resultados) || resultados.length === 0) {
      tabla.innerHTML = "<tr><td colspan='5' class='empty-state'>No hay empresas disponibles</td></tr>";
      return;
    }

    tabla.innerHTML = "";

    resultados.forEach(empresa => {
        const datos = empresa.datos || {};

        const fila = document.createElement("tr");

        fila.innerHTML = `
            <td>
                <div class="company-symbol">

                    <div class="company-symbol-badge">
                        ${escaparHTML(empresa.symbol?.substring(0, 2) ?? "")}
                    </div>

                    <div class="company-name">
                        <strong>${escaparHTML(empresa.symbol ?? "")}</strong>
                        <small>Acción</small>
                    </div>

                </div>
            </td>

            <td>
                $${Number(datos.close ?? 0).toFixed(2)}
            </td>

            <td>
                $${Number(datos.open ?? 0).toFixed(2)}
            </td>

            <td>
                $${Number(datos.high ?? 0).toFixed(2)}
            </td>

            <td>
                $${Number(datos.low ?? 0).toFixed(2)}
            </td>
        `;

        tabla.appendChild(fila);
    });
}



async function cargarDolares(forzar = false) {

  try {
    const data = await obtenerConCache("dolares", async () => {
      const response = await fetch("https://dolarapi.com/v1/dolares");

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      return response.json();
    }, undefined, forzar);

    renderizarDolares(data);
  } catch (error) {
    console.error("ERROR:", error);
  }
}

cargarDolares();

function renderizarDolares(data){
  const cuerpoTabla = document.getElementById("cuerpo-tabla-dolares");

  if (!cuerpoTabla) return;

  cuerpoTabla.innerHTML = "";

  if (!Array.isArray(data) || data.length === 0) {
    cuerpoTabla.innerHTML = "<tr><td colspan='3' class='empty-state'>No hay cotizaciones disponibles</td></tr>";
    return;
  }

  data.forEach(dolar => {
    const fila = document.createElement("tr");

    const tdNombre = document.createElement("td");
    tdNombre.textContent = dolar.nombre;

    const tdCompra = document.createElement("td");
    tdCompra.textContent = dolar.compra;

    const tdVenta = document.createElement("td");
    tdVenta.textContent = dolar.venta;

    fila.append(tdNombre, tdCompra, tdVenta);
    cuerpoTabla.appendChild(fila);
  });
}

let graficoRiesgoPais;

const selectPeriodo = document.getElementById("selectPeriodo");


async function cargarRiesgoPais(forzar = false) {

  try {

    const data = await obtenerConCache("riesgoPais", async () => {

      const response = await fetch(
        "https://api.argentinadatos.com/v1/finanzas/indices/riesgo-pais"
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      return response.json();
    }, undefined, forzar);

    renderizarGraficoRiesgoPais(data);

  } catch (error) {

    console.log(
      "No se pudieron cargar los datos de Riesgo País",
      error
    );

  }
}


function agruparPorPeriodo(data) {

  if (selectPeriodo.value === "1M") {

    return data.slice(-30);

  }

  if (selectPeriodo.value === "3M") {

    return agruparPorSemana(data).slice(-13);

  }

  if (selectPeriodo.value === "6M") {

    return agruparPorSemana(data).slice(-26);

  }

  if (selectPeriodo.value === "12M") {

    return agruparPorMes(data).slice(-12);

  }

  /* Fallback por seguridad */
  return data.slice(-30);
}


function agruparPorSemana(data) {

  const semanas = {};

  data.forEach(item => {

    const fecha = new Date(item.fecha);

    const dia = fecha.getDay();

    const diferencia = dia === 0 ? -6 : 1 - dia;

    fecha.setDate(fecha.getDate() + diferencia);

    const semana = fecha.toISOString().slice(0, 10);

    semanas[semana] = item.valor;

  });

  return Object.entries(semanas)
    .map(([fecha, valor]) => ({
      fecha,
      valor
    }));

}

function agruparPorMes(data) {

  const meses = {};

  data.forEach(item => {

    const mes = item.fecha.slice(0, 7);

    meses[mes] = item.valor;

  });

  return Object.entries(meses)
    .map(([fecha, valor]) => ({
      fecha,
      valor
    }));

}

function renderizarGraficoRiesgoPais(data) {

  const grafico = document.getElementById("comparisonChart");

  if (!grafico) return;

  if (!Array.isArray(data) || data.length === 0) {
    console.warn("No hay datos de Riesgo País para graficar");
    return;
  }

  const datosPeriodo = agruparPorPeriodo(data);

  const titulos = datosPeriodo.map(item => item.fecha);
  const valores = datosPeriodo.map(item => item.valor);

  if (graficoRiesgoPais) {
    graficoRiesgoPais.destroy();
  }

  graficoRiesgoPais = new Chart(grafico, {

    type: "line",

    data: {

      labels: titulos,

      datasets: [{
        label: "Riesgo País",
        data: valores
      }]

    },
options: {
  responsive: true,
  maintainAspectRatio: false,

  scales: {
    y: {
      beginAtZero: false,
      grace: '5%',
      ticks: {
        maxTicksLimit: 5
      }
    },

    x: {
      ticks: {
        maxTicksLimit: 6,
        autoSkip: true,
        maxRotation: 35,
        minRotation: 35
      }
    }
  }
}})}
selectPeriodo.addEventListener("change", () => {

  cargarRiesgoPais();
});


cargarRiesgoPais();


const btnContacto = document.getElementById("btnContacto");
const modalContacto = document.getElementById("modalContacto");
const cerrarContacto = document.getElementById("cerrarContacto");
const formContacto = document.getElementById("formContacto");

let focoPrevio = null;

const FOCUSABLES_MODAL =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled])';

function abrirModal() {
  focoPrevio = document.activeElement;

  modalContacto.classList.add("activo");
  modalContacto.setAttribute("aria-hidden", "false");
  modalContacto.setAttribute("aria-modal", "true");

  // Mueve el foco al primer campo del formulario
  const primerCampo = modalContacto.querySelector("input, textarea, button");
  if (primerCampo) primerCampo.focus();
  // El modal deja de estar oculto para lectores de pantalla
  document.body.style.overflow = "hidden";
}

function cerrarModal() {
  modalContacto.classList.remove("activo");
  modalContacto.setAttribute("aria-hidden", "true");
  modalContacto.removeAttribute("aria-modal");
  document.body.style.overflow = "";

  // Devuelve el foco al botón que abrió el modal
  if (focoPrevio && typeof focoPrevio.focus === "function") {
    focoPrevio.focus();
  }
}

btnContacto.addEventListener("click", abrirModal);
cerrarContacto.addEventListener("click", cerrarModal);

modalContacto.addEventListener("click", (e) => {
  if (e.target === modalContacto) {
    cerrarModal();
  }
});

// Cierra con Escape y mantiene el foco dentro del modal (focus trap)
modalContacto.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    cerrarModal();
    return;
  }

  if (e.key !== "Tab") return;

  const focusables = Array.from(
    modalContacto.querySelectorAll(FOCUSABLES_MODAL)
  ).filter(el => el.offsetParent !== null);

  if (focusables.length === 0) return;

  const primero = focusables[0];
  const ultimo = focusables[focusables.length - 1];

  if (e.shiftKey && document.activeElement === primero) {
    e.preventDefault();
    ultimo.focus();
  } else if (!e.shiftKey && document.activeElement === ultimo) {
    e.preventDefault();
    primero.focus();
  }
});

// Envío del formulario (por ahora muestra un mensaje y cierra)
formContacto.addEventListener("submit", (e) => {
  e.preventDefault();
  const formData = new FormData(formContacto);
  console.log("Mensaje enviado:", Object.fromEntries(formData));
  formContacto.reset();
  cerrarModal();
});

// =========================================================
// BOTÓN DE REFRESH GLOBAL (limpia caché y recarga todo)
// =========================================================
const btnRefresh = document.getElementById("btnRefresh");
if (btnRefresh) {
  btnRefresh.addEventListener("click", () => {
    btnRefresh.setAttribute("aria-busy", "true");
    btnRefresh.disabled = true;
    recargarDatos();
    setTimeout(() => {
      btnRefresh.disabled = false;
      btnRefresh.removeAttribute("aria-busy");
    }, 500);
  });
}