

///Noticias
async function cargarNoticias() {
    try {
    const respuesta = await fetch("https://finnhub.io/api/v1/news?category=general&token=da11499r01qo0t0kl48gda11499r01qo0t0kl490");
    const datos = await respuesta.json();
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
        <img src="${noticia.image}" alt="${noticia.headline}" />
        <div class="news-content">
          <span class="news-source">${noticia.source}</span>
          <h3>${noticia.headline}</h3>
          <p>${noticia.summary}</p>
          <a href="${noticia.url}" target="_blank" rel="noopener noreferrer">
            Leer más
          </a>
        </div>
      </article>
    `).join("");
}

async function iniciarNoticia() {
  const datos = await cargarNoticias();
  if(validarNoticia(datos)===true){
  renderizarNoticia(datos);}
}

iniciarNoticia();

///Índices
async function cargarIndices() {
  try{
    const respuesta = await fetch("http://localhost:3000/api/indices");
    
    if (!respuesta.ok) {
      throw new Error(`HTTP ${respuesta.status}`);
    }
    
    const datos = await respuesta.json();
    console.log(datos);
    return datos;
  }
  catch(error){
    console.error("No se pueden mostrar los índices:", error);
    return [];
  }
}

function validarIndices(datos) {
  // ¿Es un objeto con datos?
  if (!datos || typeof datos !== 'object') {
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
    const claseMovimiento = indice.price_movement.movement === 'Up' ? 'trend-up' : 'trend-down';
    const signo = indice.price_movement.movement === 'Up' ? '+' : '';
    
    return `
    <tr>
      <td>${indice.name}</td>
      <td>$${indice.price.toFixed(2)}</td>
      <td class="${claseMovimiento}">${signo}${indice.price_movement.percentage.toFixed(2)}%</td>
      <td>$${indice.price_movement.value.toFixed(2)}</td>
      <td class="${claseMovimiento}">${indice.price_movement.movement}</td>
    </tr>
    `;
  }).join("");
  

}

async function iniciarIndices() {
  const datos = await cargarIndices();
  if(validarIndices(datos) === true) {
    renderizarIndices(datos);
  }
}

iniciarIndices();


///Criptomonedas
async function cargarCriptos() {
  try {
    const respuesta = await fetch("http://localhost:3000/api/cryptos");
    
    if (!respuesta.ok) {
      throw new Error(`HTTP ${respuesta.status}`);
    }
    
    const datos = await respuesta.json();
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
          <div class="metric-name">${cripto.name}</div>
          <div class="metric-value-lg">$${cripto.current_price.toFixed(2)}</div>
        </div>
        <span class="metric-trend ${claseMovimiento}">${signo}${cripto.price_change_percentage_24h.toFixed(2)}%</span>
      </article>
    `;
  }).join("");
  
  console.log("✅ Criptomonedas renderizadas exitosamente");
}

async function iniciarCriptos() {
  const datos = await cargarCriptos();
  if(validarCriptos(datos) === true) {
    renderizarCriptos(datos);
  }
}

iniciarCriptos();

///Divisas y Forex
async function cargarDivisas() {
  try {
    const respuesta = await fetch("http://localhost:3000/api/forex");
    
    if (!respuesta.ok) {
      throw new Error(`HTTP ${respuesta.status}`);
    }
    
    const datos = await respuesta.json();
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
    const claseMovimiento = divisa.price_movement.movement === 'Up' ? 'trend-up' : 'trend-down';
    const signo = divisa.price_movement.movement === 'Up' ? '+' : '';
    
    return `
      <tr>
        <td>${divisa.name} (ARS$)</td>
        <td>${divisa.price.toFixed(2)}</td>
        <td class="${claseMovimiento}">${signo}${divisa.price_movement.percentage.toFixed(2)}%</td>
        <td>${divisa.price_movement.value.toFixed(2)}</td>
      </tr>
    `;
  }).join("");
  
  console.log("✅ Divisas renderizadas exitosamente");
}

async function iniciarDivisas() {
  const datos = await cargarDivisas();
  if(validarDivisas(datos) === true) {
    renderizarDivisas(datos);
  
  }
}

iniciarDivisas();


async function cargarComoddities() {


    try {
        const response = await fetch("http://localhost:3000/api/comodities");

        console.log("2. El fetch terminó");
        console.log("Status:", response.status);

        const data = await response.json();

        console.log("3. Datos recibidos:");
        console.log(data);

    } catch (error) {
        console.error("4. Ocurrió un error:", error);
    }
}

cargarComoddities();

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


async function cargarEmpresasTabla() {

    try {

        const respuesta = await fetch("/api/empresas");

        if (!respuesta.ok) {
            throw new Error(`HTTP ${respuesta.status}`);
        }

        const empresas = await respuesta.json();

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

    tabla.innerHTML = "";

    resultados.forEach(empresa => {

        const datos = empresa.datos;

        const fila = document.createElement("tr");

        fila.innerHTML = `
            <td>
                <div class="company-symbol">

                    <div class="company-symbol-badge">
                        ${empresa.symbol.substring(0, 2)}
                    </div>

                    <div class="company-name">
                        <strong>${empresa.symbol}</strong>
                        <small>Acción</small>
                    </div>

                </div>
            </td>

            <td>
                $${Number(datos.close).toFixed(2)}
            </td>

            <td>
                $${Number(datos.open).toFixed(2)}
            </td>

            <td>
                $${Number(datos.high).toFixed(2)}
            </td>

            <td>
                $${Number(datos.low).toFixed(2)}
            </td>
        `;

        tabla.appendChild(fila);
    });
}



async function cargarDolares() {

  try {
    const response = await fetch("https://dolarapi.com/v1/dolares");


    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();

    console.log("DATOS:", data);
    renderizarDolares(data);
  } catch (error) {
    console.error("ERROR:", error);
  }
}

cargarDolares();

function renderizarDolares(data){
  const cuerpoTabla = document.getElementById("cuerpo-tabla-dolares");
  cuerpoTabla.innerHTML = "";
  data.forEach(dolar => {
    const fila = document.createElement("tr");
    fila.innerHTML=`
    <td>${dolar.nombre}</td>
    <td>${dolar.compra}</td>
    <td>${dolar.venta}</td>
    `

    cuerpoTabla.appendChild(fila);

  });
  
}

let graficoRiesgoPais;

const selectPeriodo = document.getElementById("selectPeriodo");


async function cargarRiesgoPais() {

  try {

    const response = await fetch(
      "https://api.argentinadatos.com/v1/finanzas/indices/riesgo-pais"
    );

    const data = await response.json();

    console.log("Riesgo País:", data);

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
      grace: '5%', // Agrega un margen para que la línea no toque los bordes arriba/abajo
      ticks: {
        maxTicksLimit: 5 // Cambia 'count' por 'maxTicksLimit'
      }
    },

    x: {
      ticks: {
        maxTicksLimit: 6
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

btnContacto.addEventListener("click", () => {
  modalContacto.classList.add("activo");
  modalContacto.setAttribute("aria-hidden", "false");
});

cerrarContacto.addEventListener("click", () => {
  cerrarModal();
});

modalContacto.addEventListener("click", (e) => {
  if (e.target === modalContacto) {
    cerrarModal();
  }
});

function cerrarModal() {
  modalContacto.classList.remove("activo");
  modalContacto.setAttribute("aria-hidden", "true");
}