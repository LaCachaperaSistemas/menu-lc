let productos = [];
let traducciones = {};
let idiomaActual = 'es';
let localActual = 'general';

const CATEGORIAS_ORDEN = ['entrantes','desayunos','empanadas','cachapas','arepas','raciones','postres','bebidas','cafés','cervezas','cócteles','vinos','chupitos'];

const ALERGENOS_NOMBRES = {
    'gluten': 'Gluten', 'lacteos': 'Lácteos', 'huevos': 'Huevos', 'pescado': 'Pescado',
    'crustaceos': 'Crustáceos', 'moluscos': 'Moluscos', 'cacahuetes': 'Cacahuetes',
    'soja': 'Soja', 'frutos_secos': 'Frutos secos', 'apio': 'Apio', 'mostaza': 'Mostaza',
    'sesamo': 'Sésamo', 'sulfitos': 'Sulfitos', 'altramuces': 'Altramuces'
};

document.addEventListener('DOMContentLoaded', function() {
    cargarDatos();
    configurarEventos();
    leerParametrosURL();
});

async function cargarDatos() {
    try {
        const respProductos = await fetch('js/products.json');
        productos = await respProductos.json();
        const respTraducciones = await fetch('js/translations.json');
        traducciones = await respTraducciones.json();
        renderizarPagina();
    } catch (error) {
        console.error('Error cargando datos:', error);
    }
}

function leerParametrosURL() {
    const params = new URLSearchParams(window.location.search);
    const localParam = params.get('local') || params.get('');
    if (localParam && ['general','villarroel','sagrada','chueca','poblenou','sueca','ferias'].includes(localParam)) {
        localActual = localParam;
        document.getElementById('local-select').value = localActual;
    }
    const langParam = params.get('lang');
    if (langParam && ['es','en','ca'].includes(langParam)) cambiarIdioma(langParam);
}

function configurarEventos() {
    document.getElementById('local-select').addEventListener('change', function(e) {
        localActual = e.target.value;
        renderizarPagina();
        actualizarURL();
    });
    document.querySelectorAll('.lang-btn').forEach(btn => {
        btn.addEventListener('click', function() { cambiarIdioma(this.dataset.lang); });
    });
    document.getElementById('modal-close').addEventListener('click', cerrarModal);
    document.getElementById('product-modal').addEventListener('click', function(e) {
        if (e.target === this) cerrarModal();
    });
    document.addEventListener('keydown', function(e) { if (e.key === 'Escape') cerrarModal(); });
    const scrollBtn = document.getElementById('scroll-top');
    window.addEventListener('scroll', function() {
        scrollBtn.classList.toggle('visible', window.scrollY > 300);
    });
    scrollBtn.addEventListener('click', function() { window.scrollTo({ top: 0, behavior: 'smooth' }); });
}

function cambiarIdioma(idioma) {
    idiomaActual = idioma;
    document.querySelectorAll('.lang-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.lang === idioma);
    });
    renderizarPagina();
    actualizarURL();
}

function actualizarURL() {
    const params = new URLSearchParams();
    if (localActual !== 'general') params.set('local', localActual);
    if (idiomaActual !== 'es') params.set('lang', idiomaActual);
    const newURL = params.toString() ? `${window.location.pathname}?${params.toString()}` : window.location.pathname;
    window.history.replaceState({}, '', newURL);
}

function renderizarPagina() {
    renderizarNavegacionCategorias();
    renderizarRecomendados();
    renderizarCategorias();
}

function renderizarNavegacionCategorias() {
    const container = document.getElementById('categories-nav');
    container.innerHTML = '';
    const categoriasDisponibles = obtenerCategoriasDisponibles();
    categoriasDisponibles.forEach(categoria => {
        const btn = document.createElement('button');
        btn.className = 'category-btn';
        btn.textContent = categoria.charAt(0).toUpperCase() + categoria.slice(1);
        btn.addEventListener('click', () => {
            document.getElementById(`categoria-${categoria}`).scrollIntoView({ behavior: 'smooth' });
        });
        container.appendChild(btn);
    });
}

function obtenerCategoriasDisponibles() {
    const categoriasConProductos = new Set();
    productos.forEach(producto => {
        if (productoDisponible(producto)) {
            const cat = producto.category?.es?.toLowerCase();
            if (cat && CATEGORIAS_ORDEN.includes(cat)) {
                categoriasConProductos.add(cat);
            }
        }
    });
    return CATEGORIAS_ORDEN.filter(cat => categoriasConProductos.has(cat));
}

function productoDisponible(producto) {
    if (!producto.availability) return true;
    return producto.availability[localActual] !== false;
}

function renderizarRecomendados() {
    const grid = document.getElementById('recommendations-grid');
    grid.innerHTML = '';
    const idsRecomendados = ['cachapas-1','entrantes-1','arepas-8','arepas-1'];
    const productosRecomendados = productos.filter(p => idsRecomendados.includes(p.id) && productoDisponible(p));
    productosRecomendados.forEach(producto => { grid.appendChild(crearTarjetaProducto(producto)); });
    document.getElementById('recommendations').style.display = productosRecomendados.length > 0 ? 'block' : 'none';
}

function renderizarCategorias() {
    const container = document.getElementById('categories-content');
    container.innerHTML = '';
    const categoriasDisponibles = obtenerCategoriasDisponibles();
    categoriasDisponibles.forEach(categoria => {
        const productosCategoria = productos.filter(p => {
            if (!productoDisponible(p)) return false;
            return p.category?.es?.toLowerCase() === categoria;
        });
        if (productosCategoria.length > 0) {
            const section = document.createElement('section');
            section.className = 'category-section';
            section.id = `categoria-${categoria}`;
            const titulo = categoria.charAt(0).toUpperCase() + categoria.slice(1);
            section.innerHTML = `<h2 class="section-title">${titulo}</h2><div class="products-grid"></div>`;
            container.appendChild(section);
            const grid = section.querySelector('.products-grid');
            productosCategoria.forEach(producto => { grid.appendChild(crearTarjetaProducto(producto)); });
        }
    });
}

function crearTarjetaProducto(producto) {
    const card = document.createElement('div');
    card.className = 'product-card';
    card.addEventListener('click', () => abrirModal(producto));
    const nombre = producto.name?.[idiomaActual] || producto.name?.es || 'Sin nombre';
    const descripcion = producto.description?.[idiomaActual] || producto.description?.es || '';
    const precio = producto.price || 0;
    const imagen = producto.image || 'images/logo.png';
    card.innerHTML = `
        <div class="product-image"><img src="${imagen}" alt="${nombre}" loading="lazy" onerror="this.src='images/logo.png'"></div>
        <div class="product-info">
            <h3 class="product-name">${nombre}</h3>
            <p class="product-description">${descripcion}</p>
            <div class="product-footer">
                <span class="product-price">${precio.toFixed(2)}€</span>
                <div class="product-allergens">${renderizarAlergenosIconos(producto.allergens || [])}</div>
            </div>
        </div>`;
    return card;
}

function renderizarAlergenosIconos(alergenos) {
    return alergenos.slice(0, 3).map(a => `<img class="allergen-icon" src="images/allergens/${a}.png" alt="${a}" title="${ALERGENOS_NOMBRES[a] || a}">`).join('');
}

function abrirModal(producto) {
    const modal = document.getElementById('product-modal');
    const body = document.getElementById('modal-body');
    const nombre = producto.name?.[idiomaActual] || producto.name?.es || 'Sin nombre';
    const descripcion = producto.description?.[idiomaActual] || producto.description?.es || '';
    const precio = producto.price || 0;
    const imagen = producto.image || 'images/logo.png';
    const alergenos = producto.allergens || [];
    const salsas = producto.sauce || [];
    body.innerHTML = `
        <img class="modal-image" src="${imagen}" alt="${nombre}" onerror="this.src='images/logo.png'">
        <div class="modal-info">
            <h2 class="modal-name">${nombre}</h2>
            <p class="modal-description">${descripcion}</p>
            <p class="modal-price">${precio.toFixed(2)}€</p>
            ${alergenos.length > 0 ? `<div class="modal-allergens"><h4>Alérgenos</h4><div class="allergens-list">${alergenos.map(a => `<div class="allergen-item"><img src="images/allergens/${a}.png" alt="${a}"><span>${ALERGENOS_NOMBRES[a] || a}</span></div>`).join('')}</div></div>` : ''}
            ${salsas.length > 0 ? `<div class="modal-sauces"><h4>Salsas disponibles</h4><div class="sauces-list">${salsas.map(s => `<span class="sauce-tag">${s}</span>`).join('')}</div></div>` : ''}
        </div>`;
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function cerrarModal() {
    document.getElementById('product-modal').classList.remove('active');
    document.body.style.overflow = '';
}
