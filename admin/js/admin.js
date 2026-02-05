// ==========================================
// Panel de Administración - La Cachapera
// ==========================================

// Estado global
let productos = [];
let categorias = [];
let locales = [];
let currentUser = null;

// Alérgenos disponibles
const ALERGENOS = [
    { id: 'gluten', nombre: 'Gluten' },
    { id: 'lacteos', nombre: 'Lácteos' },
    { id: 'huevos', nombre: 'Huevos' },
    { id: 'pescado', nombre: 'Pescado' },
    { id: 'crustaceos', nombre: 'Crustáceos' },
    { id: 'moluscos', nombre: 'Moluscos' },
    { id: 'cacahuetes', nombre: 'Cacahuetes' },
    { id: 'soja', nombre: 'Soja' },
    { id: 'frutos_secos', nombre: 'Frutos secos' },
    { id: 'apio', nombre: 'Apio' },
    { id: 'mostaza', nombre: 'Mostaza' },
    { id: 'sesamo', nombre: 'Sésamo' },
    { id: 'sulfitos', nombre: 'Sulfitos' },
    { id: 'altramuces', nombre: 'Altramuces' }
];

// Locales por defecto
const LOCALES_DEFAULT = [
    { id: 'general', nombre: 'General', activo: true },
    { id: 'villarroel', nombre: 'Villarroel', activo: true },
    { id: 'sagrada', nombre: 'Sagrada Familia', activo: true },
    { id: 'chueca', nombre: 'Chueca', activo: true },
    { id: 'poblenou', nombre: 'Poblenou', activo: true },
    { id: 'sueca', nombre: 'Sueca', activo: true },
    { id: 'ferias', nombre: 'Ferias', activo: true }
];

// ==========================================
// Inicialización
// ==========================================

document.addEventListener('DOMContentLoaded', async function() {
    // Verificar autenticación
    try {
        currentUser = await checkAuth();
        updateUserInfo();
    } catch (error) {
        return; // Redirigirá a login
    }

    // Inicializar componentes
    initNavigation();
    initTabs();
    initModals();
    initImageUploads();
    initSearch();

    // Cargar datos iniciales
    await loadInitialData();

    // Renderizar grids estáticos
    renderAllergensGrid();
    renderAvailabilityGrid();
});

async function loadInitialData() {
    try {
        await Promise.all([
            loadCategories(),
            loadProducts(),
            loadLocales(),
            loadSettings()
        ]);
        updateDashboardStats();
    } catch (error) {
        console.error('Error cargando datos:', error);
        showToast('error', 'Error', 'No se pudieron cargar los datos');
    }
}

function updateUserInfo() {
    if (currentUser) {
        const userName = currentUser.email.split('@')[0];
        document.getElementById('user-name').textContent = userName;
        document.getElementById('user-avatar').textContent = userName.charAt(0).toUpperCase();
    }
}

// ==========================================
// Navegación
// ==========================================

function initNavigation() {
    // Navegación de secciones
    document.querySelectorAll('.nav-item[data-section]').forEach(item => {
        item.addEventListener('click', () => {
            const section = item.dataset.section;
            showSection(section);
        });
    });

    // Menu toggle para móvil
    document.getElementById('menu-toggle').addEventListener('click', () => {
        document.getElementById('sidebar').classList.toggle('open');
    });

    // Cerrar sidebar al hacer clic fuera en móvil
    document.addEventListener('click', (e) => {
        const sidebar = document.getElementById('sidebar');
        const menuToggle = document.getElementById('menu-toggle');
        if (!sidebar.contains(e.target) && !menuToggle.contains(e.target)) {
            sidebar.classList.remove('open');
        }
    });
}

function showSection(sectionId) {
    // Ocultar todas las secciones
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));

    // Mostrar sección seleccionada
    const section = document.getElementById(`section-${sectionId}`);
    if (section) section.classList.add('active');

    // Actualizar navegación activa
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.toggle('active', item.dataset.section === sectionId);
    });

    // Actualizar título de página
    const titles = {
        'dashboard': 'Dashboard',
        'products': 'Productos',
        'categories': 'Categorías',
        'settings': 'Configuración',
        'locales': 'Locales',
        'migrate': 'Migrar Datos'
    };
    document.getElementById('page-title').textContent = titles[sectionId] || sectionId;

    // Cerrar sidebar en móvil
    document.getElementById('sidebar').classList.remove('open');
}

// ==========================================
// Tabs
// ==========================================

function initTabs() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tabId = btn.dataset.tab;
            const container = btn.closest('.modal-body') || document;

            // Actualizar botones
            container.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            // Actualizar contenido
            container.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            container.querySelector(`#tab-${tabId}`).classList.add('active');
        });
    });
}

// ==========================================
// Modales
// ==========================================

function initModals() {
    // Cerrar modal al hacer clic fuera
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                overlay.classList.remove('active');
            }
        });
    });

    // Cerrar modal con Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
        }
    });
}

// ==========================================
// CRUD de Productos
// ==========================================

async function loadProducts() {
    try {
        const snapshot = await db.collection('productos').get();
        productos = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        renderProductsTable();
        renderRecentProducts();
    } catch (error) {
        console.error('Error cargando productos:', error);
        // Intentar cargar desde JSON local
        await loadProductsFromJSON();
    }
}

async function loadProductsFromJSON() {
    try {
        const response = await fetch('../js/products.json');
        productos = await response.json();
        renderProductsTable();
        renderRecentProducts();
    } catch (error) {
        console.error('Error cargando productos desde JSON:', error);
    }
}

function renderProductsTable() {
    const tbody = document.getElementById('products-body');
    const searchTerm = document.getElementById('product-search')?.value.toLowerCase() || '';
    const categoryFilter = document.getElementById('filter-category')?.value || '';
    const localFilter = document.getElementById('filter-local')?.value || '';

    let filtered = productos.filter(p => {
        const matchSearch = !searchTerm ||
            (p.name?.es || '').toLowerCase().includes(searchTerm) ||
            (p.name?.en || '').toLowerCase().includes(searchTerm);

        const matchCategory = !categoryFilter ||
            (p.category?.es || '').toLowerCase() === categoryFilter;

        const matchLocal = !localFilter ||
            (p.availability && p.availability[localFilter] !== false);

        return matchSearch && matchCategory && matchLocal;
    });

    tbody.innerHTML = filtered.map(p => `
        <tr>
            <td>
                <div class="product-cell">
                    <img src="${p.image || '../images/logo.png'}" alt="${p.name?.es || ''}" class="product-image" onerror="this.src='../images/logo.png'">
                    <div>
                        <div class="product-name">${p.name?.es || 'Sin nombre'}</div>
                        <div class="product-category">${p.category?.es || ''}</div>
                    </div>
                </div>
            </td>
            <td>${p.category?.es || '-'}</td>
            <td class="price">${(p.price || 0).toFixed(2)}€</td>
            <td>
                ${isProductActive(p) ?
                    '<span class="badge badge-success">Activo</span>' :
                    '<span class="badge badge-warning">Inactivo</span>'}
            </td>
            <td class="actions">
                <button class="btn btn-sm btn-secondary btn-icon" onclick="editProduct('${p.id}')" title="Editar">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px;height:16px">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                    </svg>
                </button>
                <button class="btn btn-sm btn-danger btn-icon" onclick="deleteProduct('${p.id}')" title="Eliminar">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px;height:16px">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    </svg>
                </button>
            </td>
        </tr>
    `).join('');
}

function renderRecentProducts() {
    const tbody = document.getElementById('recent-products-body');
    const recent = productos.slice(0, 5);

    tbody.innerHTML = recent.map(p => `
        <tr>
            <td>
                <div class="product-cell">
                    <img src="${p.image || '../images/logo.png'}" alt="${p.name?.es || ''}" class="product-image" onerror="this.src='../images/logo.png'">
                    <div>
                        <div class="product-name">${p.name?.es || 'Sin nombre'}</div>
                    </div>
                </div>
            </td>
            <td>${p.category?.es || '-'}</td>
            <td class="price">${(p.price || 0).toFixed(2)}€</td>
            <td>
                ${isProductActive(p) ?
                    '<span class="badge badge-success">Activo</span>' :
                    '<span class="badge badge-warning">Inactivo</span>'}
            </td>
        </tr>
    `).join('');
}

function isProductActive(product) {
    if (!product.availability) return true;
    return Object.values(product.availability).some(v => v === true);
}

function openProductModal(productId = null) {
    const modal = document.getElementById('product-modal');
    const title = document.getElementById('product-modal-title');

    if (productId) {
        title.textContent = 'Editar Producto';
        const product = productos.find(p => p.id === productId);
        if (product) fillProductForm(product);
    } else {
        title.textContent = 'Nuevo Producto';
        clearProductForm();
    }

    // Cargar categorías en select
    populateCategorySelect();

    modal.classList.add('active');
}

function closeProductModal() {
    document.getElementById('product-modal').classList.remove('active');
    clearProductForm();
}

function populateCategorySelect() {
    const select = document.getElementById('product-category');
    const filterSelect = document.getElementById('filter-category');

    const options = categorias.map(c =>
        `<option value="${c.id}">${c.name?.es || c.id}</option>`
    ).join('');

    select.innerHTML = '<option value="">Seleccionar categoría</option>' + options;
    filterSelect.innerHTML = '<option value="">Todas las categorías</option>' + options;
}

function fillProductForm(product) {
    document.getElementById('product-id').value = product.id || '';
    document.getElementById('product-name-es').value = product.name?.es || '';
    document.getElementById('product-name-en').value = product.name?.en || '';
    document.getElementById('product-name-ca').value = product.name?.ca || '';
    document.getElementById('product-category').value = product.category?.es?.toLowerCase() || '';
    document.getElementById('product-price').value = product.price || '';
    document.getElementById('product-image').value = product.image || '';
    document.getElementById('product-desc-es').value = product.description?.es || '';
    document.getElementById('product-desc-en').value = product.description?.en || '';
    document.getElementById('product-desc-ca').value = product.description?.ca || '';
    document.getElementById('product-sauces').value = (product.sauce || []).join(', ');

    // Marcar alérgenos
    ALERGENOS.forEach(a => {
        const checkbox = document.querySelector(`#allergen-${a.id}`);
        if (checkbox) {
            checkbox.checked = (product.allergens || []).includes(a.id);
            checkbox.closest('.allergen-checkbox').classList.toggle('selected', checkbox.checked);
        }
    });

    // Marcar disponibilidad
    LOCALES_DEFAULT.forEach(l => {
        const toggle = document.querySelector(`#avail-${l.id}`);
        if (toggle) {
            toggle.checked = product.availability ? product.availability[l.id] !== false : true;
        }
    });
}

function clearProductForm() {
    document.getElementById('product-form').reset();
    document.getElementById('product-id').value = '';

    // Reset alérgenos
    document.querySelectorAll('.allergen-checkbox').forEach(cb => {
        cb.classList.remove('selected');
        cb.querySelector('input').checked = false;
    });

    // Reset disponibilidad (todos activos por defecto)
    document.querySelectorAll('#availability-grid input').forEach(input => {
        input.checked = true;
    });

    // Reset tabs
    document.querySelectorAll('#product-modal .tab-btn').forEach((btn, i) => {
        btn.classList.toggle('active', i === 0);
    });
    document.querySelectorAll('#product-modal .tab-content').forEach((content, i) => {
        content.classList.toggle('active', i === 0);
    });
}

async function saveProduct() {
    const productId = document.getElementById('product-id').value;
    const categoryId = document.getElementById('product-category').value;
    const category = categorias.find(c => c.id === categoryId);

    const productData = {
        name: {
            es: document.getElementById('product-name-es').value.trim(),
            en: document.getElementById('product-name-en').value.trim() || document.getElementById('product-name-es').value.trim(),
            ca: document.getElementById('product-name-ca').value.trim() || document.getElementById('product-name-es').value.trim()
        },
        category: {
            es: category?.name?.es || categoryId,
            en: category?.name?.en || categoryId,
            ca: category?.name?.ca || categoryId
        },
        price: parseFloat(document.getElementById('product-price').value) || 0,
        image: document.getElementById('product-image').value.trim(),
        description: {
            es: document.getElementById('product-desc-es').value.trim(),
            en: document.getElementById('product-desc-en').value.trim(),
            ca: document.getElementById('product-desc-ca').value.trim()
        },
        allergens: getSelectedAllergens(),
        sauce: document.getElementById('product-sauces').value.split(',').map(s => s.trim()).filter(s => s),
        availability: getSelectedAvailability()
    };

    // Validación
    if (!productData.name.es) {
        showToast('error', 'Error', 'El nombre en español es obligatorio');
        return;
    }
    if (!categoryId) {
        showToast('error', 'Error', 'Debes seleccionar una categoría');
        return;
    }
    if (!productData.price || productData.price <= 0) {
        showToast('error', 'Error', 'El precio debe ser mayor a 0');
        return;
    }

    try {
        if (productId) {
            // Actualizar producto existente
            await db.collection('productos').doc(productId).update(productData);
            showToast('success', 'Actualizado', 'Producto actualizado correctamente');
        } else {
            // Crear nuevo producto
            const newId = generateProductId(categoryId);
            productData.id = newId;
            await db.collection('productos').doc(newId).set(productData);
            showToast('success', 'Creado', 'Producto creado correctamente');
        }

        closeProductModal();
        await loadProducts();
        updateDashboardStats();
    } catch (error) {
        console.error('Error guardando producto:', error);
        showToast('error', 'Error', 'No se pudo guardar el producto');
    }
}

function generateProductId(categoryId) {
    const categoryProducts = productos.filter(p =>
        p.category?.es?.toLowerCase() === categoryId.toLowerCase()
    );
    const nextNum = categoryProducts.length + 1;
    return `${categoryId}-${nextNum}`;
}

function getSelectedAllergens() {
    return ALERGENOS
        .filter(a => document.querySelector(`#allergen-${a.id}`)?.checked)
        .map(a => a.id);
}

function getSelectedAvailability() {
    const availability = {};
    LOCALES_DEFAULT.forEach(l => {
        const toggle = document.querySelector(`#avail-${l.id}`);
        availability[l.id] = toggle ? toggle.checked : true;
    });
    return availability;
}

function editProduct(productId) {
    openProductModal(productId);
}

async function deleteProduct(productId) {
    if (!confirm('¿Estás seguro de eliminar este producto?')) return;

    try {
        await db.collection('productos').doc(productId).delete();
        showToast('success', 'Eliminado', 'Producto eliminado correctamente');
        await loadProducts();
        updateDashboardStats();
    } catch (error) {
        console.error('Error eliminando producto:', error);
        showToast('error', 'Error', 'No se pudo eliminar el producto');
    }
}

// ==========================================
// CRUD de Categorías
// ==========================================

async function loadCategories() {
    try {
        const snapshot = await db.collection('categorias').orderBy('orden').get();
        categorias = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

        if (categorias.length === 0) {
            // Cargar categorías por defecto
            categorias = getDefaultCategories();
        }

        renderCategoriesList();
        populateCategorySelect();
    } catch (error) {
        console.error('Error cargando categorías:', error);
        categorias = getDefaultCategories();
        renderCategoriesList();
        populateCategorySelect();
    }
}

function getDefaultCategories() {
    return [
        { id: 'entrantes', name: { es: 'Entrantes', en: 'Starters', ca: 'Entrants' }, orden: 1 },
        { id: 'desayunos', name: { es: 'Desayunos', en: 'Breakfasts', ca: 'Esmorzars' }, orden: 2 },
        { id: 'empanadas', name: { es: 'Empanadas', en: 'Empanadas', ca: 'Empanades' }, orden: 3 },
        { id: 'cachapas', name: { es: 'Cachapas', en: 'Cachapas', ca: 'Cachapas' }, orden: 4 },
        { id: 'arepas', name: { es: 'Arepas', en: 'Arepas', ca: 'Arepas' }, orden: 5 },
        { id: 'raciones', name: { es: 'Raciones', en: 'Portions', ca: 'Racions' }, orden: 6 },
        { id: 'postres', name: { es: 'Postres', en: 'Desserts', ca: 'Postres' }, orden: 7 },
        { id: 'bebidas', name: { es: 'Bebidas', en: 'Drinks', ca: 'Begudes' }, orden: 8 },
        { id: 'cafés', name: { es: 'Cafés', en: 'Coffees', ca: 'Cafès' }, orden: 9 },
        { id: 'cervezas', name: { es: 'Cervezas', en: 'Beers', ca: 'Cerveses' }, orden: 10 },
        { id: 'cócteles', name: { es: 'Cócteles', en: 'Cocktails', ca: 'Còctels' }, orden: 11 },
        { id: 'vinos', name: { es: 'Vinos', en: 'Wines', ca: 'Vins' }, orden: 12 },
        { id: 'chupitos', name: { es: 'Chupitos', en: 'Shots', ca: 'Xupitos' }, orden: 13 }
    ];
}

function renderCategoriesList() {
    const container = document.getElementById('categories-list');
    const productCounts = getProductCountsByCategory();

    container.innerHTML = categorias.map(c => `
        <div class="category-item" draggable="true" data-id="${c.id}">
            <div class="category-handle">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="8" y1="6" x2="8" y2="6"></line>
                    <line x1="16" y1="6" x2="16" y2="6"></line>
                    <line x1="8" y1="12" x2="8" y2="12"></line>
                    <line x1="16" y1="12" x2="16" y2="12"></line>
                    <line x1="8" y1="18" x2="8" y2="18"></line>
                    <line x1="16" y1="18" x2="16" y2="18"></line>
                </svg>
            </div>
            <div class="category-info">
                <div class="category-name">${c.name?.es || c.id}</div>
                <div class="category-count">${productCounts[c.id] || 0} productos</div>
            </div>
            <div class="actions">
                <button class="btn btn-sm btn-secondary btn-icon" onclick="editCategory('${c.id}')" title="Editar">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px;height:16px">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                    </svg>
                </button>
                <button class="btn btn-sm btn-danger btn-icon" onclick="deleteCategory('${c.id}')" title="Eliminar">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px;height:16px">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    </svg>
                </button>
            </div>
        </div>
    `).join('');

    // Inicializar drag and drop
    initCategoryDragDrop();
}

function getProductCountsByCategory() {
    const counts = {};
    productos.forEach(p => {
        const cat = p.category?.es?.toLowerCase();
        if (cat) {
            counts[cat] = (counts[cat] || 0) + 1;
        }
    });
    return counts;
}

function initCategoryDragDrop() {
    const container = document.getElementById('categories-list');
    const items = container.querySelectorAll('.category-item');

    items.forEach(item => {
        item.addEventListener('dragstart', handleDragStart);
        item.addEventListener('dragend', handleDragEnd);
        item.addEventListener('dragover', handleDragOver);
        item.addEventListener('drop', handleDrop);
    });
}

let draggedItem = null;

function handleDragStart(e) {
    draggedItem = this;
    this.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
}

function handleDragEnd() {
    this.classList.remove('dragging');
    draggedItem = null;
    saveCategoryOrder();
}

function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';

    const container = document.getElementById('categories-list');
    const afterElement = getDragAfterElement(container, e.clientY);

    if (afterElement == null) {
        container.appendChild(draggedItem);
    } else {
        container.insertBefore(draggedItem, afterElement);
    }
}

function handleDrop(e) {
    e.preventDefault();
}

function getDragAfterElement(container, y) {
    const draggableElements = [...container.querySelectorAll('.category-item:not(.dragging)')];

    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;

        if (offset < 0 && offset > closest.offset) {
            return { offset: offset, element: child };
        } else {
            return closest;
        }
    }, { offset: Number.NEGATIVE_INFINITY }).element;
}

async function saveCategoryOrder() {
    const items = document.querySelectorAll('.category-item');
    const batch = db.batch();

    items.forEach((item, index) => {
        const id = item.dataset.id;
        const ref = db.collection('categorias').doc(id);
        batch.update(ref, { orden: index + 1 });

        // Actualizar estado local
        const cat = categorias.find(c => c.id === id);
        if (cat) cat.orden = index + 1;
    });

    try {
        await batch.commit();
        showToast('success', 'Guardado', 'Orden de categorías actualizado');
    } catch (error) {
        console.error('Error guardando orden:', error);
    }
}

function openCategoryModal(categoryId = null) {
    const modal = document.getElementById('category-modal');
    const title = document.getElementById('category-modal-title');
    const idInput = document.getElementById('category-id-input');

    if (categoryId) {
        title.textContent = 'Editar Categoría';
        const category = categorias.find(c => c.id === categoryId);
        if (category) {
            document.getElementById('category-id').value = category.id;
            idInput.value = category.id;
            idInput.disabled = true;
            document.getElementById('category-name-es').value = category.name?.es || '';
            document.getElementById('category-name-en').value = category.name?.en || '';
            document.getElementById('category-name-ca').value = category.name?.ca || '';
        }
    } else {
        title.textContent = 'Nueva Categoría';
        document.getElementById('category-form').reset();
        document.getElementById('category-id').value = '';
        idInput.disabled = false;
    }

    modal.classList.add('active');
}

function closeCategoryModal() {
    document.getElementById('category-modal').classList.remove('active');
}

function editCategory(categoryId) {
    openCategoryModal(categoryId);
}

async function saveCategory() {
    const categoryId = document.getElementById('category-id').value;
    const newId = document.getElementById('category-id-input').value.toLowerCase().trim();

    const categoryData = {
        name: {
            es: document.getElementById('category-name-es').value.trim(),
            en: document.getElementById('category-name-en').value.trim() || document.getElementById('category-name-es').value.trim(),
            ca: document.getElementById('category-name-ca').value.trim() || document.getElementById('category-name-es').value.trim()
        },
        orden: categoryId ? (categorias.find(c => c.id === categoryId)?.orden || categorias.length + 1) : categorias.length + 1
    };

    if (!newId || !categoryData.name.es) {
        showToast('error', 'Error', 'El ID y nombre en español son obligatorios');
        return;
    }

    try {
        if (categoryId) {
            await db.collection('categorias').doc(categoryId).update(categoryData);
            showToast('success', 'Actualizado', 'Categoría actualizada correctamente');
        } else {
            await db.collection('categorias').doc(newId).set(categoryData);
            showToast('success', 'Creado', 'Categoría creada correctamente');
        }

        closeCategoryModal();
        await loadCategories();
        updateDashboardStats();
    } catch (error) {
        console.error('Error guardando categoría:', error);
        showToast('error', 'Error', 'No se pudo guardar la categoría');
    }
}

async function deleteCategory(categoryId) {
    const productCount = productos.filter(p => p.category?.es?.toLowerCase() === categoryId).length;

    if (productCount > 0) {
        showToast('error', 'Error', `No se puede eliminar. Hay ${productCount} productos en esta categoría`);
        return;
    }

    if (!confirm('¿Estás seguro de eliminar esta categoría?')) return;

    try {
        await db.collection('categorias').doc(categoryId).delete();
        showToast('success', 'Eliminado', 'Categoría eliminada correctamente');
        await loadCategories();
        updateDashboardStats();
    } catch (error) {
        console.error('Error eliminando categoría:', error);
        showToast('error', 'Error', 'No se pudo eliminar la categoría');
    }
}

// ==========================================
// CRUD de Locales
// ==========================================

async function loadLocales() {
    try {
        const snapshot = await db.collection('locales').get();
        locales = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

        if (locales.length === 0) {
            locales = LOCALES_DEFAULT;
        }

        renderLocalesTable();
    } catch (error) {
        console.error('Error cargando locales:', error);
        locales = LOCALES_DEFAULT;
        renderLocalesTable();
    }
}

function renderLocalesTable() {
    const tbody = document.getElementById('locales-body');

    tbody.innerHTML = locales.map(l => `
        <tr>
            <td><code>${l.id}</code></td>
            <td>${l.nombre}</td>
            <td>
                ${l.activo !== false ?
                    '<span class="badge badge-success">Activo</span>' :
                    '<span class="badge badge-warning">Inactivo</span>'}
            </td>
            <td class="actions">
                <button class="btn btn-sm btn-secondary btn-icon" onclick="editLocal('${l.id}')" title="Editar">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px;height:16px">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                    </svg>
                </button>
                ${l.id !== 'general' ? `
                <button class="btn btn-sm btn-danger btn-icon" onclick="deleteLocal('${l.id}')" title="Eliminar">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px;height:16px">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    </svg>
                </button>` : ''}
            </td>
        </tr>
    `).join('');
}

function openLocalModal(localId = null) {
    const modal = document.getElementById('local-modal');
    const title = document.getElementById('local-modal-title');
    const idInput = document.getElementById('local-id-input');

    if (localId) {
        title.textContent = 'Editar Local';
        const local = locales.find(l => l.id === localId);
        if (local) {
            document.getElementById('local-id').value = local.id;
            idInput.value = local.id;
            idInput.disabled = true;
            document.getElementById('local-name').value = local.nombre;
            document.getElementById('local-active').checked = local.activo !== false;
        }
    } else {
        title.textContent = 'Nuevo Local';
        document.getElementById('local-form').reset();
        document.getElementById('local-id').value = '';
        idInput.disabled = false;
    }

    modal.classList.add('active');
}

function closeLocalModal() {
    document.getElementById('local-modal').classList.remove('active');
}

function editLocal(localId) {
    openLocalModal(localId);
}

async function saveLocal() {
    const localId = document.getElementById('local-id').value;
    const newId = document.getElementById('local-id-input').value.toLowerCase().trim();

    const localData = {
        nombre: document.getElementById('local-name').value.trim(),
        activo: document.getElementById('local-active').checked
    };

    if (!newId || !localData.nombre) {
        showToast('error', 'Error', 'El ID y nombre son obligatorios');
        return;
    }

    try {
        if (localId) {
            await db.collection('locales').doc(localId).update(localData);
            showToast('success', 'Actualizado', 'Local actualizado correctamente');
        } else {
            await db.collection('locales').doc(newId).set(localData);
            showToast('success', 'Creado', 'Local creado correctamente');
        }

        closeLocalModal();
        await loadLocales();
        renderAvailabilityGrid();
        updateDashboardStats();
    } catch (error) {
        console.error('Error guardando local:', error);
        showToast('error', 'Error', 'No se pudo guardar el local');
    }
}

async function deleteLocal(localId) {
    if (!confirm('¿Estás seguro de eliminar este local?')) return;

    try {
        await db.collection('locales').doc(localId).delete();
        showToast('success', 'Eliminado', 'Local eliminado correctamente');
        await loadLocales();
        renderAvailabilityGrid();
        updateDashboardStats();
    } catch (error) {
        console.error('Error eliminando local:', error);
        showToast('error', 'Error', 'No se pudo eliminar el local');
    }
}

// ==========================================
// Configuración
// ==========================================

async function loadSettings() {
    try {
        const doc = await db.collection('config').doc('general').get();
        if (doc.exists) {
            const settings = doc.data();

            if (settings.banner) {
                document.getElementById('banner-preview').style.display = 'block';
                document.getElementById('banner-preview').querySelector('img').src = settings.banner;
            }

            if (settings.logo) {
                document.getElementById('logo-preview').style.display = 'block';
                document.getElementById('logo-preview').querySelector('img').src = settings.logo;
            }

            if (settings.imagesBaseUrl) {
                document.getElementById('images-base-url').value = settings.imagesBaseUrl;
            }
        }
    } catch (error) {
        console.error('Error cargando configuración:', error);
    }
}

function initImageUploads() {
    // Banner upload
    const bannerUpload = document.getElementById('banner-upload');
    const bannerInput = document.getElementById('banner-input');

    bannerUpload.addEventListener('click', () => bannerInput.click());
    bannerUpload.addEventListener('dragover', handleDragOverImage);
    bannerUpload.addEventListener('dragleave', handleDragLeaveImage);
    bannerUpload.addEventListener('drop', (e) => handleDropImage(e, 'banner'));
    bannerInput.addEventListener('change', (e) => handleFileSelect(e, 'banner'));

    // Logo upload
    const logoUpload = document.getElementById('logo-upload');
    const logoInput = document.getElementById('logo-input');

    logoUpload.addEventListener('click', () => logoInput.click());
    logoUpload.addEventListener('dragover', handleDragOverImage);
    logoUpload.addEventListener('dragleave', handleDragLeaveImage);
    logoUpload.addEventListener('drop', (e) => handleDropImage(e, 'logo'));
    logoInput.addEventListener('change', (e) => handleFileSelect(e, 'logo'));

    // Settings form
    document.getElementById('settings-form').addEventListener('submit', saveSettings);
}

function handleDragOverImage(e) {
    e.preventDefault();
    this.classList.add('dragover');
}

function handleDragLeaveImage() {
    this.classList.remove('dragover');
}

function handleDropImage(e, type) {
    e.preventDefault();
    this.classList.remove('dragover');

    const files = e.dataTransfer.files;
    if (files.length > 0) {
        handleImageFile(files[0], type);
    }
}

function handleFileSelect(e, type) {
    const files = e.target.files;
    if (files.length > 0) {
        handleImageFile(files[0], type);
    }
}

async function handleImageFile(file, type) {
    if (!file.type.startsWith('image/')) {
        showToast('error', 'Error', 'El archivo debe ser una imagen');
        return;
    }

    const maxSize = type === 'banner' ? 5 * 1024 * 1024 : 2 * 1024 * 1024;
    if (file.size > maxSize) {
        showToast('error', 'Error', `El archivo es demasiado grande. Máximo ${maxSize / 1024 / 1024}MB`);
        return;
    }

    // Preview local
    const reader = new FileReader();
    reader.onload = (e) => {
        const preview = document.getElementById(`${type}-preview`);
        preview.style.display = 'block';
        preview.querySelector('img').src = e.target.result;
    };
    reader.readAsDataURL(file);

    // Subir a Firebase Storage
    try {
        showToast('info', 'Subiendo', 'Subiendo imagen...');

        const storageRef = storage.ref(`${type}/${Date.now()}_${file.name}`);
        const snapshot = await storageRef.put(file);
        const url = await snapshot.ref.getDownloadURL();

        // Guardar URL en Firestore
        await db.collection('config').doc('general').set({
            [type]: url
        }, { merge: true });

        showToast('success', 'Completado', 'Imagen subida correctamente');
    } catch (error) {
        console.error('Error subiendo imagen:', error);
        showToast('error', 'Error', 'No se pudo subir la imagen');
    }
}

function removeBannerPreview() {
    document.getElementById('banner-preview').style.display = 'none';
    document.getElementById('banner-input').value = '';
}

function removeLogoPreview() {
    document.getElementById('logo-preview').style.display = 'none';
    document.getElementById('logo-input').value = '';
}

async function saveSettings(e) {
    e.preventDefault();

    const settings = {
        imagesBaseUrl: document.getElementById('images-base-url').value.trim()
    };

    try {
        await db.collection('config').doc('general').set(settings, { merge: true });
        showToast('success', 'Guardado', 'Configuración guardada correctamente');
    } catch (error) {
        console.error('Error guardando configuración:', error);
        showToast('error', 'Error', 'No se pudo guardar la configuración');
    }
}

// ==========================================
// Migración de Datos
// ==========================================

async function checkMigrationStatus() {
    try {
        // Contar productos en JSON
        const response = await fetch('../js/products.json');
        const jsonProducts = await response.json();
        document.getElementById('migrate-products-count').textContent = jsonProducts.length;

        // Contar productos en Firebase
        const snapshot = await db.collection('productos').get();
        document.getElementById('migrate-firebase-count').textContent = snapshot.size;

        showToast('info', 'Estado', `JSON: ${jsonProducts.length} productos, Firebase: ${snapshot.size} productos`);
    } catch (error) {
        console.error('Error verificando estado:', error);
        showToast('error', 'Error', 'No se pudo verificar el estado');
    }
}

async function startMigration() {
    if (!confirm('¿Estás seguro de iniciar la migración? Esto sobrescribirá los datos existentes en Firebase.')) {
        return;
    }

    const statusDiv = document.getElementById('migrate-status');
    const progressBar = document.getElementById('migrate-progress');
    const statusText = document.getElementById('migrate-status-text');
    const btn = document.getElementById('btn-migrate');

    statusDiv.style.display = 'block';
    btn.disabled = true;

    try {
        // Cargar productos desde JSON
        statusText.textContent = 'Cargando productos desde JSON...';
        const response = await fetch('../js/products.json');
        const jsonProducts = await response.json();

        // Migrar productos
        const total = jsonProducts.length;
        let migrated = 0;

        for (const product of jsonProducts) {
            await db.collection('productos').doc(product.id).set(product);
            migrated++;
            progressBar.style.width = `${(migrated / total) * 100}%`;
            statusText.textContent = `Migrando productos: ${migrated}/${total}`;
        }

        // Migrar categorías
        statusText.textContent = 'Migrando categorías...';
        const defaultCategories = getDefaultCategories();
        for (const cat of defaultCategories) {
            await db.collection('categorias').doc(cat.id).set(cat);
        }

        // Migrar locales
        statusText.textContent = 'Migrando locales...';
        for (const local of LOCALES_DEFAULT) {
            await db.collection('locales').doc(local.id).set(local);
        }

        progressBar.style.width = '100%';
        statusText.textContent = `¡Migración completada! ${total} productos migrados.`;

        showToast('success', 'Completado', 'Migración realizada correctamente');

        // Recargar datos
        await loadInitialData();
    } catch (error) {
        console.error('Error en migración:', error);
        statusText.textContent = 'Error durante la migración: ' + error.message;
        showToast('error', 'Error', 'La migración falló');
    }

    btn.disabled = false;
}

// ==========================================
// Búsqueda y Filtros
// ==========================================

function initSearch() {
    const searchInput = document.getElementById('product-search');
    const categoryFilter = document.getElementById('filter-category');
    const localFilter = document.getElementById('filter-local');

    if (searchInput) {
        searchInput.addEventListener('input', debounce(renderProductsTable, 300));
    }

    if (categoryFilter) {
        categoryFilter.addEventListener('change', renderProductsTable);
    }

    if (localFilter) {
        localFilter.addEventListener('change', renderProductsTable);
    }
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// ==========================================
// Renderizar Grids Estáticos
// ==========================================

function renderAllergensGrid() {
    const grid = document.getElementById('allergens-grid');

    grid.innerHTML = ALERGENOS.map(a => `
        <label class="allergen-checkbox">
            <input type="checkbox" id="allergen-${a.id}" onchange="this.closest('.allergen-checkbox').classList.toggle('selected', this.checked)">
            <img src="../images/allergens/${a.id}.png" alt="${a.nombre}" onerror="this.style.display='none'">
            <span>${a.nombre}</span>
        </label>
    `).join('');
}

function renderAvailabilityGrid() {
    const grid = document.getElementById('availability-grid');
    const localesList = locales.length > 0 ? locales : LOCALES_DEFAULT;

    grid.innerHTML = localesList.map(l => `
        <div class="availability-item">
            <label for="avail-${l.id}">${l.nombre}</label>
            <label class="toggle-switch">
                <input type="checkbox" id="avail-${l.id}" checked>
                <span class="toggle-slider"></span>
            </label>
        </div>
    `).join('');
}

// ==========================================
// Dashboard
// ==========================================

function updateDashboardStats() {
    document.getElementById('stat-products').textContent = productos.length;
    document.getElementById('stat-active').textContent = productos.filter(isProductActive).length;
    document.getElementById('stat-categories').textContent = categorias.length;
    document.getElementById('stat-locales').textContent = locales.length || LOCALES_DEFAULT.length;
}

// ==========================================
// Toast Notifications
// ==========================================

function showToast(type, title, message) {
    const container = document.getElementById('toast-container');

    const icons = {
        success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>',
        error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>',
        warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>',
        info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>'
    };

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <div class="toast-icon">${icons[type]}</div>
        <div class="toast-content">
            <div class="toast-title">${title}</div>
            <div class="toast-message">${message}</div>
        </div>
        <button class="toast-close" onclick="this.parentElement.remove()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px;height:16px">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
        </button>
    `;

    container.appendChild(toast);

    // Auto remove after 5 seconds
    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s ease reverse';
        setTimeout(() => toast.remove(), 300);
    }, 5000);
}

// ==========================================
// Exportar funciones globales
// ==========================================

window.showSection = showSection;
window.openProductModal = openProductModal;
window.closeProductModal = closeProductModal;
window.saveProduct = saveProduct;
window.editProduct = editProduct;
window.deleteProduct = deleteProduct;
window.openCategoryModal = openCategoryModal;
window.closeCategoryModal = closeCategoryModal;
window.saveCategory = saveCategory;
window.editCategory = editCategory;
window.deleteCategory = deleteCategory;
window.openLocalModal = openLocalModal;
window.closeLocalModal = closeLocalModal;
window.saveLocal = saveLocal;
window.editLocal = editLocal;
window.deleteLocal = deleteLocal;
window.startMigration = startMigration;
window.checkMigrationStatus = checkMigrationStatus;
window.removeBannerPreview = removeBannerPreview;
window.removeLogoPreview = removeLogoPreview;
