// ==================== AUTHENTIFICATION ====================

// Inscription
document.getElementById('registerForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const name = document.getElementById('registerName').value.trim();
    const email = document.getElementById('registerEmail').value.trim();
    const password = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('registerConfirmPassword').value;
    const phone = document.getElementById('registerPhone').value.trim();
    const location = document.getElementById('registerLocation').value.trim();
    
    // Validations
    if (!name || !email || !password) {
        showAlert('Veuillez remplir tous les champs obligatoires', 'error');
        return;
    }
    
    if (password !== confirmPassword) {
        showAlert('Les mots de passe ne correspondent pas', 'error');
        return;
    }
    
    if (password.length < 6) {
        showAlert('Le mot de passe doit contenir au moins 6 caractères', 'error');
        return;
    }
    
    // Vérifier si l'email existe déjà
    if (db.users.find(u => u.email === email)) {
        showAlert('Cet email est déjà utilisé', 'error');
        return;
    }
    
    // Créer l'utilisateur
    const newUser = {
        id: Date.now(),
        name: name,
        email: email,
        password: password,
        phone: phone || '',
        location: location || '',
        role: 'user',
        status: 'active',
        rating: 0,
        createdAt: new Date().toISOString()
    };
    
    db.users.push(newUser);
    currentUser = newUser;
    saveToStorage();
    updateUI();
    closeModal('registerModal');
    showAlert(`✅ Inscription réussie ! Bienvenue ${name} !`, 'success');
    showPage('home');
    
    // Réinitialiser le formulaire
    document.getElementById('registerForm').reset();
});

// Connexion
document.getElementById('loginForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    
    if (!email || !password) {
        showAlert('Veuillez entrer votre email et mot de passe', 'error');
        return;
    }
    
    const user = db.users.find(u => u.email === email && u.password === password);
    
    if (user) {
        if (user.status !== 'active') {
            showAlert('Votre compte a été suspendu', 'error');
            return;
        }
        
        currentUser = user;
        saveToStorage();
        updateUI();
        closeModal('loginModal');
        showAlert(`Bonjour ${user.name} !`, 'success');
        showPage('home');
        document.getElementById('loginForm').reset();
    } else {
        showAlert('Email ou mot de passe incorrect', 'error');
    }
});

// Déconnexion
function logout() {
    currentUser = null;
    saveToStorage();
    updateUI();
    showAlert('Déconnexion réussie', 'success');
    showPage('home');
}

// Modification profil
document.getElementById('editProfileForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    
    if (currentUser) {
        currentUser.name = document.getElementById('editName').value || currentUser.name;
        currentUser.phone = document.getElementById('editPhone').value || currentUser.phone;
        currentUser.location = document.getElementById('editLocation').value || currentUser.location;
        
        const index = db.users.findIndex(u => u.id === currentUser.id);
        if (index !== -1) db.users[index] = currentUser;
        
        saveToStorage();
        closeModal('editProfileModal');
        showAlert('Profil mis à jour !', 'success');
        loadProfile();
    }
});

// Chargement du profil
function loadProfile() {
    if (!currentUser) return;
    
    document.getElementById('profileInfo').innerHTML = `
        <h2>${escapeHtml(currentUser.name)}</h2>
        <p><i class="fas fa-envelope"></i> ${currentUser.email}</p>
        <p><i class="fas fa-phone"></i> ${currentUser.phone || 'Non renseigné'}</p>
        <p><i class="fas fa-map-marker-alt"></i> ${currentUser.location || 'Non renseignée'}</p>
    `;
    
    const userProducts = db.products.filter(p => p.sellerId === currentUser.id);
    const userSales = db.transactions.filter(t => t.sellerId === currentUser.id && t.status === 'completed');
    
    document.getElementById('statProducts').textContent = userProducts.length;
    document.getElementById('statSales').textContent = userSales.length;
    document.getElementById('statRating').textContent = (currentUser.rating || 0).toFixed(1);
    
    showProfileTab('products');
}

function showProfileTab(tab) {
    const content = document.getElementById('profileTabContent');
    const userProducts = db.products.filter(p => p.sellerId === currentUser?.id);
    
    if (tab === 'products') {
        if (userProducts.length === 0) {
            content.innerHTML = '<p style="text-align:center; padding:20px;">Vous n\'avez pas encore publié d\'annonce</p>';
        } else {
            content.innerHTML = '<div class="products-grid"></div>';
            const grid = content.querySelector('.products-grid');
            grid.innerHTML = userProducts.map(p => createProductCard(p)).join('');
        }
    } else if (tab === 'reviews') {
        const userReviews = db.reviews.filter(r => r.toId === currentUser?.id);
        if (userReviews.length === 0) {
            content.innerHTML = '<p style="text-align:center; padding:20px;">Aucun avis reçu</p>';
        } else {
            content.innerHTML = userReviews.map(r => `
                <div class="review-card" style="padding:15px; border-bottom:1px solid #e2e8f0;">
                    <div style="display:flex; justify-content:space-between;">
                        <strong>${escapeHtml(r.fromName)}</strong>
                        <span style="color:#fbbf24;">${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</span>
                    </div>
                    <p style="margin-top:8px;">${escapeHtml(r.comment)}</p>
                    <small style="color:#718096;">${new Date(r.createdAt).toLocaleDateString()}</small>
                </div>
            `).join('');
        }
    } else if (tab === 'history') {
        const userTransactions = db.transactions.filter(t => t.buyerId === currentUser?.id || t.sellerId === currentUser?.id);
        if (userTransactions.length === 0) {
            content.innerHTML = '<p style="text-align:center; padding:20px;">Aucun historique</p>';
        } else {
            content.innerHTML = userTransactions.map(t => `
                <div class="transaction-card" style="padding:15px; border-bottom:1px solid #e2e8f0;">
                    <div><strong>${escapeHtml(t.productTitle)}</strong></div>
                    <div style="color:#667eea;">${t.amount.toLocaleString()} FCFA</div>
                    <div>${t.buyerId === currentUser?.id ? 'Achat' : 'Vente'} - ${new Date(t.createdAt).toLocaleDateString()}</div>
                </div>
            `).join('');
        }
    }
    
    // Activer le bon onglet
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
}

// Paramètres de paiement
document.getElementById('paymentSettingsForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    showAlert('Méthodes de paiement enregistrées', 'success');
    closeModal('paymentSettingsModal');
});