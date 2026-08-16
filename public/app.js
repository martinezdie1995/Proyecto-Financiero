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
        <td>${divisa.name}</td>
        <td>${divisa.price.toFixed(4)}</td>
        <td class="${claseMovimiento}">${signo}${divisa.price_movement.percentage.toFixed(2)}%</td>
        <td>${divisa.price_movement.value.toFixed(4)}</td>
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

iniciarDivisas();