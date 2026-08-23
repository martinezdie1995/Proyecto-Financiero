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

  // Aquí iría la lógica para renderizar índices

  
  // Por ahora, solo mostramos que se conectó
  console.log("Índices recibidos:", datos);
}

async function iniciarIndices() {
  const datos = await cargarIndices();
  if(validarIndices(datos) === true) {
    renderizarIndices(datos);
  }
}

iniciarIndices();

console.log("APP.JS SE CARGÓ");

async function cargarDolares() {
  console.log("ENTRÉ A cargarDolares");

  try {
    const response = await fetch("https://dolarapi.com/v1/dolares");

    console.log("RESPUESTA:", response);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();

    console.log("DATOS:", data);
  } catch (error) {
    console.error("ERROR:", error);
  }
}

cargarDolares();