// ==================== GESTION DES PRODUITS ====================

// Publication d'annonce
document.getElementById('createProductForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    
    if (!currentUser) {
        showAlert('Veuillez vous connecter', 'error');
        return;
    }
    
    const newProduct = {
        id: Date.now(),
        title: document.getElementById('productTitle').value,
        description: document.getElementById('productDescription').value,
        price: parseInt(document.getElementById('productPrice').value),
        category: document.getElementById('productCategory').value,
        images: [],
        sellerId: currentUser.id,
        sellerName: currentUser.name,
        status: 'active',
        views: 0,
        createdAt: new Date().toISOString()
    };
    
    db.products.push(newProduct);
    saveToStorage();
    closeModal('createProductModal');
    showAlert('Annonce publiée avec succès !', 'success');
    loadProducts();
    document.getElementById('createProductForm').reset();
});

// Charger tous les produits
function loadProducts() {
    const productsList = document.getElementById('productsList');
    if (!productsList) return;
    
    const activeProducts = db.products.filter(p => p.status === 'active');
    const start = (currentPage - 1) * itemsPerPage;
    const paginated = activeProducts.slice(start, start + itemsPerPage);
    
    productsList.innerHTML = paginated.map(p => createProductCard(p)).join('');
    
    if (paginated.length === 0) {
        productsList.innerHTML = '<div style="text-align:center; padding:40px;">Aucune annonce trouvée</div>';
    }
    
    updatePagination(activeProducts.length);
}

function updatePagination(total) {
    const pagination = document.getElementById('productsPagination');
    if (!pagination) return;
    
    const totalPages = Math.ceil(total / itemsPerPage);
    if (totalPages <= 1) {
        pagination.innerHTML = '';
        return;
    }
    
    let html = '';
    for (let i = 1; i <= totalPages; i++) {
        html += `<button class="${i === currentPage ? 'active' : ''}" onclick="goToPage(${i})">${i}</button>`;
    }
    pagination.innerHTML = html;
}

function goToPage(page) {
    currentPage = page;
    loadProducts();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Filtrer les produits
function filterProducts() {
    const searchTerm = document.getElementById('searchInput')?.value.toLowerCase() || '';
    const category = document.getElementById('categoryFilter')?.value || '';
    const minPrice = parseInt(document.getElementById('minPrice')?.value) || 0;
    const maxPrice = parseInt(document.getElementById('maxPrice')?.value) || Infinity;
    
    let filtered = db.products.filter(p => p.status === 'active');
    
    if (searchTerm) {
        filtered = filtered.filter(p => 
            p.title.toLowerCase().includes(searchTerm) || 
            p.description.toLowerCase().includes(searchTerm)
        );
    }
    if (category) filtered = filtered.filter(p => p.category === category);
    if (minPrice) filtered = filtered.filter(p => p.price >= minPrice);
    if (maxPrice !== Infinity) filtered = filtered.filter(p => p.price <= maxPrice);
    
    const productsList = document.getElementById('productsList');
    productsList.innerHTML = filtered.map(p => createProductCard(p)).join('');
    
    if (filtered.length === 0) {
        productsList.innerHTML = '<div style="text-align:center; padding:40px;">Aucun résultat trouvé</div>';
    }
}

function showProductDetail(productId) {
    const product = db.products.find(p => p.id === productId);
    if (!product) return;
    
    const modalContent = `
        <div class="modal-header">
            <h2>${escapeHtml(product.title)}</h2>
            <span class="close" onclick="closeModal('productDetailModal')">&times;</span>
        </div>
        <div class="product-detail" style="padding:20px;">
            <div class="product-price-large" style="font-size:24px; color:#667eea; margin-bottom:15px;">
                ${product.price.toLocaleString()} FCFA
            </div>
            <p><strong>Catégorie:</strong> ${getCategoryName(product.category)}</p>
            <p><strong>Vendeur:</strong> ${product.sellerName}</p>
            <p><strong>Description:</strong></p>
            <p>${escapeHtml(product.description)}</p>
            <p><small>Publié le ${new Date(product.createdAt).toLocaleDateString()}</small></p>
            ${currentUser && currentUser.id !== product.sellerId ? `
                <div style="display:flex; gap:10px; margin-top:20px;">
                    <button class="btn-contact" onclick="contactSeller(${product.sellerId}, '${product.sellerName}'); closeModal('productDetailModal')">
                        Contacter
                    </button>
                    <button class="btn-buy" onclick="initiatePayment(${product.id}); closeModal('productDetailModal')">
                        Acheter
                    </button>
                </div>
            ` : ''}
        </div>
    `;
    
    let modal = document.getElementById('productDetailModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'productDetailModal';
        modal.className = 'modal';
        document.body.appendChild(modal);
    }
    
    modal.innerHTML = `<div class="modal-content">${modalContent}</div>`;
    modal.style.display = 'flex';
}