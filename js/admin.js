// ==================== ADMINISTRATION PANEL ====================

let currentAdmin = null;
let adminCurrentPage = 1;
let adminItemsPerPage = 10;
let usersChart = null;
let categoriesChart = null;

// Vérifier si l'utilisateur est admin
function checkAdminAccess() {
    const storedUser = localStorage.getItem('bini_currentUser');
    if (storedUser) {
        currentAdmin = JSON.parse(storedUser);
        if (currentAdmin.role !== 'admin' && currentAdmin.role !== 'moderator') {
            window.location.href = 'index.html';
            return false;
        }
        document.getElementById('adminName').innerHTML = `<i class="fas fa-user-shield"></i> ${currentAdmin.name}`;
        return true;
    } else {
        window.location.href = 'index.html';
        return false;
    }
}

// Afficher une page admin
function showAdminPage(page) {
    document.querySelectorAll('.admin-page').forEach(p => p.classList.remove('active'));
    document.getElementById(`${page}Page`).classList.add('active');
    
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    event.target.closest('.nav-item').classList.add('active');
    
    const titles = {
        dashboard: 'Tableau de bord',
        users: 'Gestion des utilisateurs',
        products: 'Gestion des annonces',
        reports: 'Signalements',
        transactions: 'Transactions',
        categories: 'Catégories',
        settings: 'Paramètres'
    };
    
    document.getElementById('pageTitle').textContent = titles[page];
    
    // Charger les données selon la page
    switch(page) {
        case 'dashboard':
            loadDashboardData();
            break;
        case 'users':
            loadUsers();
            break;
        case 'products':
            loadProductsAdmin();
            break;
        case 'reports':
            loadReports();
            break;
        case 'transactions':
            loadTransactionsAdmin();
            break;
        case 'categories':
            loadCategoriesAdmin();
            break;
    }
}

// Charger les données du tableau de bord
function loadDashboardData() {
    // Statistiques
    const users = window.db.users || [];
    const products = window.db.products || [];
    const transactions = window.db.transactions || [];
    const completedTransactions = transactions.filter(t => t.status === 'completed');
    const totalVolume = completedTransactions.reduce((sum, t) => sum + t.amount, 0);
    
    document.getElementById('totalUsers').textContent = users.length;
    document.getElementById('totalProducts').textContent = products.length;
    document.getElementById('totalTransactions').textContent = completedTransactions.length;
    document.getElementById('totalVolume').textContent = totalVolume.toLocaleString();
    
    // Évolution des inscriptions (30 derniers jours)
    const last30Days = [];
    for (let i = 29; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        last30Days.push(date.toISOString().split('T')[0]);
    }
    
    const registrations = last30Days.map(date => {
        return users.filter(u => u.createdAt && u.createdAt.split('T')[0] === date).length;
    });
    
    if (usersChart) usersChart.destroy();
    const ctx = document.getElementById('usersChart').getContext('2d');
    usersChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: last30Days.map(d => d.substring(5)),
            datasets: [{
                label: 'Nouveaux utilisateurs',
                data: registrations,
                borderColor: '#667eea',
                backgroundColor: 'rgba(102, 126, 234, 0.1)',
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { position: 'bottom' }
            }
        }
    });
    
    // Répartition des catégories
    const categories = {};
    products.forEach(p => {
        categories[p.category] = (categories[p.category] || 0) + 1;
    });
    
    if (categoriesChart) categoriesChart.destroy();
    const ctx2 = document.getElementById('categoriesChart').getContext('2d');
    categoriesChart = new Chart(ctx2, {
        type: 'doughnut',
        data: {
            labels: Object.keys(categories).map(getCategoryName),
            datasets: [{
                data: Object.values(categories),
                backgroundColor: ['#667eea', '#48bb78', '#ed8936', '#f56565', '#9f7aea', '#38b2ac']
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { position: 'bottom' }
            }
        }
    });
    
    // Activité récente
    const recentActivity = [];
    const recentProducts = [...products].sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);
    const recentTransactions = [...transactions].sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);
    
    recentProducts.forEach(p => {
        recentActivity.push({
            type: 'product',
            message: `Nouvelle annonce: "${p.title}" par ${p.sellerName}`,
            date: p.createdAt
        });
    });
    
    recentTransactions.forEach(t => {
        recentActivity.push({
            type: 'transaction',
            message: `Nouvelle transaction: ${t.amount.toLocaleString()} FCFA - ${t.productTitle}`,
            date: t.createdAt
        });
    });
    
    recentActivity.sort((a,b) => new Date(b.date) - new Date(a.date)).slice(0, 10);
    
    const activityHtml = recentActivity.map(activity => `
        <div class="activity-item">
            <div class="activity-icon ${activity.type}">
                <i class="fas ${activity.type === 'product' ? 'fa-box' : 'fa-shopping-cart'}"></i>
            </div>
            <div class="activity-content">
                <p>${activity.message}</p>
                <small>${formatTimeAgo(activity.date)}</small>
            </div>
        </div>
    `).join('');
    
    document.getElementById('recentActivity').innerHTML = activityHtml || '<p>Aucune activité récente</p>';
}

// Charger les utilisateurs
function loadUsers() {
    const users = window.db.users || [];
    const searchTerm = document.getElementById('searchUsers')?.value.toLowerCase() || '';
    const roleFilter = document.getElementById('userRoleFilter')?.value || '';
    const statusFilter = document.getElementById('userStatusFilter')?.value || '';
    
    let filtered = users.filter(u => {
        const matchesSearch = !searchTerm || 
            u.name.toLowerCase().includes(searchTerm) || 
            u.email.toLowerCase().includes(searchTerm);
        const matchesRole = !roleFilter || u.role === roleFilter;
        const matchesStatus = !statusFilter || u.status === statusFilter;
        return matchesSearch && matchesRole && matchesStatus;
    });
    
    const start = (adminCurrentPage - 1) * adminItemsPerPage;
    const paginated = filtered.slice(start, start + adminItemsPerPage);
    
    const tbody = document.getElementById('usersTableBody');
    tbody.innerHTML = paginated.map(user => `
        <tr>
            <td>#${user.id}</td>
            <td>
                <div class="user-avatar">
                    <i class="fas fa-user-circle"></i>
                    <span>${escapeHtml(user.name)}</span>
                </div>
            </td>
            <td>${user.email}</td>
            <td><span class="status-badge status-${user.role || 'user'}">${getRoleName(user.role)}</span></td>
            <td><span class="status-badge status-${user.status || 'active'}">${getStatusName(user.status)}</span></td>
            <td>${window.db.products?.filter(p => p.sellerId === user.id).length || 0}</td>
            <td>${user.rating ? '★'.repeat(Math.round(user.rating)) : 'N/A'}</td>
            <td>${new Date(user.createdAt).toLocaleDateString()}</td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn view" onclick="viewUser(${user.id})"><i class="fas fa-eye"></i></button>
                    <button class="action-btn edit" onclick="editUser(${user.id})"><i class="fas fa-edit"></i></button>
                    ${user.status !== 'suspended' ? 
                        `<button class="action-btn suspend" onclick="suspendUser(${user.id})"><i class="fas fa-ban"></i></button>` :
                        `<button class="action-btn approve" onclick="activateUser(${user.id})"><i class="fas fa-check"></i></button>`
                    }
                    <button class="action-btn delete" onclick="deleteUser(${user.id})"><i class="fas fa-trash"></i></button>
                </div>
            </td>
        </tr>
    `).join('');
    
    const totalPages = Math.ceil(filtered.length / adminItemsPerPage);
    updateAdminPagination('usersPagination', totalPages, adminCurrentPage, () => loadUsers());
}

// Charger les annonces (admin)
function loadProductsAdmin() {
    let products = window.db.products || [];
    const searchTerm = document.getElementById('searchProducts')?.value.toLowerCase() || '';
    const statusFilter = document.getElementById('productStatusFilter')?.value || '';
    const categoryFilter = document.getElementById('productCategoryFilter')?.value || '';
    
    let filtered = products.filter(p => {
        const matchesSearch = !searchTerm || 
            p.title.toLowerCase().includes(searchTerm) || 
            p.description.toLowerCase().includes(searchTerm);
        const matchesStatus = !statusFilter || p.status === statusFilter;
        const matchesCategory = !categoryFilter || p.category === categoryFilter;
        return matchesSearch && matchesStatus && matchesCategory;
    });
    
    const start = (adminCurrentPage - 1) * adminItemsPerPage;
    const paginated = filtered.slice(start, start + adminItemsPerPage);
    
    const tbody = document.getElementById('productsTableBody');
    tbody.innerHTML = paginated.map(product => `
        <tr>
            <td>#${product.id}</td>
            <td>
                <strong>${escapeHtml(product.title)}</strong><br>
                <small>${product.description.substring(0, 50)}...</small>
            </td>
            <td>${product.sellerName}</td>
            <td>${product.price.toLocaleString()} FCFA</td>
            <td>${getCategoryName(product.category)}</td>
            <td>${product.views || 0}</td>
            <td><span class="status-badge status-${product.status}">${getProductStatusName(product.status)}</span></td>
            <td>${new Date(product.createdAt).toLocaleDateString()}</td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn view" onclick="viewProductAdmin(${product.id})"><i class="fas fa-eye"></i></button>
                    ${product.status === 'pending' ? 
                        `<button class="action-btn approve" onclick="approveProduct(${product.id})"><i class="fas fa-check"></i></button>` : ''
                    }
                    <button class="action-btn delete" onclick="deleteProductAdmin(${product.id})"><i class="fas fa-trash"></i></button>
                </div>
            </td>
        </tr>
    `).join('');
    
    const totalPages = Math.ceil(filtered.length / adminItemsPerPage);
    updateAdminPagination('productsPagination', totalPages, adminCurrentPage, () => loadProductsAdmin());
}

// Charger les signalements
function loadReports() {
    const reports = window.db.reports || [];
    const searchTerm = document.getElementById('searchReports')?.value.toLowerCase() || '';
    const statusFilter = document.getElementById('reportStatusFilter')?.value || '';
    
    let filtered = reports.filter(r => {
        const matchesSearch = !searchTerm || 
            r.reason.toLowerCase().includes(searchTerm) ||
            (r.description && r.description.toLowerCase().includes(searchTerm));
        const matchesStatus = !statusFilter || r.status === statusFilter;
        return matchesSearch && matchesStatus;
    });
    
    const tbody = document.getElementById('reportsTableBody');
    tbody.innerHTML = filtered.map(report => {
        const reporter = window.db.users?.find(u => u.id === report.reporterId);
        const target = report.reportedUserId ? 
            window.db.users?.find(u => u.id === report.reportedUserId) : 
            window.db.products?.find(p => p.id === report.reportedProductId);
        
        return `
            <tr>
                <td>#${report.id}</td>
                <td>${reporter?.name || 'N/A'}</td>
                <td>${target?.name || target?.title || 'N/A'}</td>
                <td>${report.reportedUserId ? 'Utilisateur' : 'Annonce'}</td>
                <td>${report.reason}</td>
                <td><span class="status-badge status-${report.status}">${getReportStatusName(report.status)}</span></td>
                <td>${new Date(report.createdAt).toLocaleDateString()}</td>
                <td>
                    <div class="action-buttons">
                        <button class="action-btn view" onclick="viewReport(${report.id})"><i class="fas fa-eye"></i></button>
                        ${report.status === 'pending' ? 
                            `<button class="action-btn approve" onclick="resolveReport(${report.id})"><i class="fas fa-check"></i></button>`
                            : ''
                        }
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// Charger les transactions (admin)
function loadTransactionsAdmin() {
    let transactions = window.db.transactions || [];
    const startDate = document.getElementById('startDate')?.value;
    const endDate = document.getElementById('endDate')?.value;
    const statusFilter = document.getElementById('transactionStatusFilter')?.value || '';
    
    let filtered = transactions.filter(t => {
        const matchesDate = (!startDate || new Date(t.createdAt) >= new Date(startDate)) &&
                           (!endDate || new Date(t.createdAt) <= new Date(endDate));
        const matchesStatus = !statusFilter || t.status === statusFilter;
        return matchesDate && matchesStatus;
    });
    
    const tbody = document.getElementById('transactionsTableBody');
    tbody.innerHTML = filtered.map(transaction => `
        <tr>
            <td>#${transaction.id}</td>
            <td>${transaction.productTitle}</td>
            <td>${transaction.buyerName}</td>
            <td>${transaction.sellerName}</td>
            <td>${transaction.amount.toLocaleString()} FCFA</td>
            <td>${getPaymentMethodName(transaction.paymentMethod)}</td>
            <td><span class="status-badge status-${transaction.status}">${getOrderStatusText(transaction.status)}</span></td>
            <td>${new Date(transaction.createdAt).toLocaleDateString()}</td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn view" onclick="viewTransaction(${transaction.id})"><i class="fas fa-eye"></i></button>
                </div>
            </td>
        </tr>
    `).join('');
}

// Charger les catégories
function loadCategoriesAdmin() {
    const categories = [
        { id: 1, name: 'Électronique', icon: '📱', count: window.db.products?.filter(p => p.category === 'electronique').length || 0 },
        { id: 2, name: 'Vêtements', icon: '👕', count: window.db.products?.filter(p => p.category === 'vetements').length || 0 },
        { id: 3, name: 'Livres', icon: '📚', count: window.db.products?.filter(p => p.category === 'livres').length || 0 },
        { id: 4, name: 'Services', icon: '🔧', count: window.db.products?.filter(p => p.category === 'services').length || 0 },
        { id: 5, name: 'Alimentation', icon: '🍎', count: window.db.products?.filter(p => p.category === 'alimentation').length || 0 },
        { id: 6, name: 'Autres', icon: '🎁', count: window.db.products?.filter(p => p.category === 'autres').length || 0 }
    ];
    
    const grid = document.getElementById('categoriesGrid');
    grid.innerHTML = categories.map(cat => `
        <div class="category-card">
            <div class="category-icon">${cat.icon}</div>
            <div class="category-name">${cat.name}</div>
            <div class="category-count">${cat.count} annonces</div>
            <button class="category-delete" onclick="deleteCategory(${cat.id})"><i class="fas fa-trash"></i></button>
        </div>
    `).join('');
}

// Fonctions d'action admin
function viewUser(userId) {
    const user = window.db.users?.find(u => u.id === userId);
    if (!user) return;
    
    const userProducts = window.db.products?.filter(p => p.sellerId === userId) || [];
    const userReviews = window.db.reviews?.filter(r => r.toId === userId) || [];
    const userTransactions = window.db.transactions?.filter(t => t.buyerId === userId || t.sellerId === userId) || [];
    
    const content = `
        <div class="user-detail">
            <div class="detail-header">
                <i class="fas fa-user-circle fa-3x"></i>
                <div>
                    <h3>${escapeHtml(user.name)}</h3>
                    <p>${user.email}</p>
                </div>
            </div>
            <div class="detail-stats">
                <div class="detail-stat">
                    <span class="label">Téléphone</span>
                    <span>${user.phone || 'Non renseigné'}</span>
                </div>
                <div class="detail-stat">
                    <span class="label">Localisation</span>
                    <span>${user.location || 'Non renseignée'}</span>
                </div>
                <div class="detail-stat">
                    <span class="label">Rôle</span>
                    <span>${getRoleName(user.role)}</span>
                </div>
                <div class="detail-stat">
                    <span class="label">Note</span>
                    <span>${user.rating ? '★'.repeat(Math.round(user.rating)) : 'N/A'}</span>
                </div>
                <div class="detail-stat">
                    <span class="label">Annonces</span>
                    <span>${userProducts.length}</span>
                </div>
                <div class="detail-stat">
                    <span class="label">Transactions</span>
                    <span>${userTransactions.length}</span>
                </div>
                <div class="detail-stat">
                    <span class="label">Membre depuis</span>
                    <span>${new Date(user.createdAt).toLocaleDateString()}</span>
                </div>
            </div>
            <div class="detail-actions">
                <button class="btn-secondary" onclick="editUser(${userId}); closeModal('userDetailModal')">Modifier</button>
                <button class="btn-danger" onclick="deleteUser(${userId}); closeModal('userDetailModal')">Supprimer</button>
            </div>
        </div>
    `;
    
    document.getElementById('userDetailContent').innerHTML = content;
    showModal('userDetailModal');
}

function editUser(userId) {
    const user = window.db.users?.find(u => u.id === userId);
    if (!user) return;
    
    // Remplir le formulaire d'édition
    document.getElementById('addUserName').value = user.name;
    document.getElementById('addUserEmail').value = user.email;
    document.getElementById('addUserRole').value = user.role || 'user';
    
    // Modifier le titre du modal
    document.querySelector('#addUserModal .modal-header h2').textContent = 'Modifier l\'utilisateur';
    
    // Modifier la soumission
    const form = document.getElementById('addUserForm');
    const originalSubmit = form.onsubmit;
    form.onsubmit = (e) => {
        e.preventDefault();
        user.name = document.getElementById('addUserName').value;
        user.email = document.getElementById('addUserEmail').value;
        user.role = document.getElementById('addUserRole').value;
        
        const index = window.db.users.findIndex(u => u.id === userId);
        if (index !== -1) window.db.users[index] = user;
        
        saveToStorage();
        closeModal('addUserModal');
        showAlert('Utilisateur modifié', 'success');
        loadUsers();
        
        // Restaurer
        document.querySelector('#addUserModal .modal-header h2').textContent = 'Ajouter un utilisateur';
        form.onsubmit = originalSubmit;
        form.reset();
    };
    
    showModal('addUserModal');
}

function suspendUser(userId) {
    if (confirm('Suspendre cet utilisateur ?')) {
        const user = window.db.users.find(u => u.id === userId);
        if (user) {
            user.status = 'suspended';
            saveToStorage();
            showAlert('Utilisateur suspendu', 'success');
            loadUsers();
        }
    }
}

function activateUser(userId) {
    const user = window.db.users.find(u => u.id === userId);
    if (user) {
        user.status = 'active';
        saveToStorage();
        showAlert('Utilisateur réactivé', 'success');
        loadUsers();
    }
}

function deleteUser(userId) {
    if (confirm('Supprimer définitivement cet utilisateur ? Cette action est irréversible.')) {
        window.db.users = window.db.users.filter(u => u.id !== userId);
        // Supprimer aussi ses annonces et messages
        window.db.products = window.db.products.filter(p => p.sellerId !== userId);
        window.db.messages = window.db.messages.filter(m => m.fromId !== userId && m.toId !== userId);
        saveToStorage();
        showAlert('Utilisateur supprimé', 'success');
        loadUsers();
    }
}

function approveProduct(productId) {
    const product = window.db.products.find(p => p.id === productId);
    if (product) {
        product.status = 'active';
        saveToStorage();
        showAlert('Annonce approuvée', 'success');
        loadProductsAdmin();
    }
}

function deleteProductAdmin(productId) {
    if (confirm('Supprimer cette annonce ?')) {
        window.db.products = window.db.products.filter(p => p.id !== productId);
        saveToStorage();
        showAlert('Annonce supprimée', 'success');
        loadProductsAdmin();
    }
}

function resolveReport(reportId) {
    const report = window.db.reports.find(r => r.id === reportId);
    if (report) {
        report.status = 'resolved';
        report.resolvedAt = new Date().toISOString();
        report.resolvedBy = currentAdmin.id;
        saveToStorage();
        showAlert('Signalement résolu', 'success');
        loadReports();
    }
}

function viewTransaction(transactionId) {
    const transaction = window.db.transactions.find(t => t.id === transactionId);
    if (!transaction) return;
    
    const content = `
        <div class="transaction-detail">
            <h3>${transaction.productTitle}</h3>
            <div class="detail-stats">
                <div class="detail-stat">
                    <span class="label">Montant</span>
                    <span>${transaction.amount.toLocaleString()} FCFA</span>
                </div>
                <div class="detail-stat">
                    <span class="label">Acheteur</span>
                    <span>${transaction.buyerName}</span>
                </div>
                <div class="detail-stat">
                    <span class="label">Vendeur</span>
                    <span>${transaction.sellerName}</span>
                </div>
                <div class="detail-stat">
                    <span class="label">Méthode de paiement</span>
                    <span>${getPaymentMethodName(transaction.paymentMethod)}</span>
                </div>
                <div class="detail-stat">
                    <span class="label">Statut</span>
                    <span>${getOrderStatusText(transaction.status)}</span>
                </div>
                <div class="detail-stat">
                    <span class="label">Date</span>
                    <span>${new Date(transaction.createdAt).toLocaleString()}</span>
                </div>
            </div>
        </div>
    `;
    
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `<div class="modal-content">${content}<button class="btn-primary" onclick="this.parentElement.parentElement.remove()">Fermer</button></div>`;
    document.body.appendChild(modal);
    modal.style.display = 'flex';
}

function exportTransactions() {
    const transactions = window.db.transactions || [];
    const csv = [
        ['ID', 'Produit', 'Acheteur', 'Vendeur', 'Montant', 'Méthode', 'Statut', 'Date'],
        ...transactions.map(t => [
            t.id,
            t.productTitle,
            t.buyerName,
            t.sellerName,
            t.amount,
            t.paymentMethod,
            t.status,
            new Date(t.createdAt).toLocaleString()
        ])
    ].map(row => row.join(',')).join('\n');
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transactions_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
}

function adminLogout() {
    localStorage.removeItem('bini_currentUser');
    window.location.href = 'index.html';
}

// Utilitaires
function getRoleName(role) {
    const roles = { 'user': 'Utilisateur', 'moderator': 'Modérateur', 'admin': 'Admin' };
    return roles[role] || 'Utilisateur';
}

function getStatusName(status) {
    const statuses = { 'active': 'Actif', 'suspended': 'Suspendu', 'banned': 'Banni' };
    return statuses[status] || 'Actif';
}

function getProductStatusName(status) {
    const statuses = { 'active': 'Active', 'pending': 'En attente', 'sold': 'Vendue', 'archived': 'Archivée' };
    return statuses[status] || status;
}

function getReportStatusName(status) {
    const statuses = { 'pending': 'En attente', 'reviewed': 'En cours', 'resolved': 'Résolu', 'dismissed': 'Rejeté' };
    return statuses[status] || status;
}

function getPaymentMethodName(method) {
    const methods = { 'mobile_money': 'Mobile Money', 'cash': 'Espèces', 'wave': 'Wave', 'bank_transfer': 'Virement' };
    return methods[method] || method;
}

function updateAdminPagination(containerId, totalPages, currentPage, onPageChange) {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    if (totalPages <= 1) {
        container.innerHTML = '';
        return;
    }
    
    let html = '';
    for (let i = 1; i <= totalPages; i++) {
        html += `<button class="${i === currentPage ? 'active' : ''}" onclick="adminCurrentPage = ${i}; ${onPageChange.name}()">${i}</button>`;
    }
    container.innerHTML = html;
}

function searchUsers() { adminCurrentPage = 1; loadUsers(); }
function filterUsers() { adminCurrentPage = 1; loadUsers(); }
function searchProducts() { adminCurrentPage = 1; loadProductsAdmin(); }
function filterProducts() { adminCurrentPage = 1; loadProductsAdmin(); }
function searchReports() { loadReports(); }
function filterReports() { loadReports(); }
function filterTransactions() { loadTransactionsAdmin(); }

// Initialisation
document.addEventListener('DOMContentLoaded', () => {
    if (checkAdminAccess()) {
        loadDashboardData();
    }
});

// Formulaires admin
document.getElementById('addUserForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const newUser = {
        id: Date.now(),
        name: document.getElementById('addUserName').value,
        email: document.getElementById('addUserEmail').value,
        password: document.getElementById('addUserPassword').value,
        role: document.getElementById('addUserRole').value,
        status: 'active',
        createdAt: new Date().toISOString()
    };
    
    window.db.users.push(newUser);
    saveToStorage();
    closeModal('addUserModal');
    showAlert('Utilisateur ajouté', 'success');
    loadUsers();
    document.getElementById('addUserForm').reset();
});

document.getElementById('addCategoryForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    // Dans une vraie application, on ajouterait à la base de données
    showAlert('Catégorie ajoutée (démonstration)', 'success');
    closeModal('addCategoryModal');
    document.getElementById('addCategoryForm').reset();
});