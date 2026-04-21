// js/app.js - Version corrigée avec redirection après inscription

const API_URL = 'http://localhost/bini-dang-market/php/';

let currentUser = null;

// Afficher une alerte
function showAlert(message, type) {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.innerHTML = message;
    document.body.appendChild(alertDiv);
    setTimeout(() => alertDiv.remove(), 3000);
}

// Changer de page
function showPage(pageName) {
    document.getElementById('homePage').style.display = 'none';
    document.getElementById('productsPage').style.display = 'none';
    document.getElementById('profilePage').style.display = 'none';
    
    if (pageName === 'home') document.getElementById('homePage').style.display = 'block';
    if (pageName === 'products') document.getElementById('productsPage').style.display = 'block';
    if (pageName === 'profile' && currentUser) document.getElementById('profilePage').style.display = 'block';
}

// Ouvrir/fermer modals
function showModal(modalId) {
    document.getElementById(modalId).style.display = 'flex';
}

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

// Mettre à jour l'interface
function updateUI() {
    const loginBtn = document.getElementById('loginBtn');
    const registerBtn = document.getElementById('registerBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    const navProfile = document.getElementById('navProfile');
    
    if (currentUser) {
        loginBtn.style.display = 'none';
        registerBtn.style.display = 'none';
        logoutBtn.style.display = 'inline-block';
        navProfile.style.display = 'inline-block';
    } else {
        loginBtn.style.display = 'inline-block';
        registerBtn.style.display = 'inline-block';
        logoutBtn.style.display = 'none';
        navProfile.style.display = 'none';
    }
}

// Vérifier la session
async function checkSession() {
    try {
        const response = await fetch(API_URL + 'check_session.php', {
            credentials: 'include'
        });
        const data = await response.json();
        
        if (data.success && data.user) {
            currentUser = data.user;
            updateUI();
            loadProfile();
            showPage('home');
        }
    } catch (error) {
        console.error('Erreur session:', error);
    }
}

// ========== INSCRIPTION CORRIGÉE ==========
document.getElementById('registerForm')?.addEventListener('submit', async (e) => {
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
    
    const submitBtn = e.target.querySelector('button');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Inscription...';
    submitBtn.disabled = true;
    
    try {
        const response = await fetch(API_URL + 'register.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ name, email, password, phone, location })
        });
        
        const data = await response.json();
        
        if (data.success) {
            // ✅ Succès - L'utilisateur est automatiquement connecté
            currentUser = data.user;
            updateUI();
            closeModal('registerModal');
            
            // Afficher un message de bienvenue
            showAlert(`✅ Inscription réussie ! Bienvenue ${name} ! Vous êtes maintenant connecté.`, 'success');
            
            // Réinitialiser le formulaire
            document.getElementById('registerForm').reset();
            
            // Charger le profil et afficher la page d'accueil
            loadProfile();
            showPage('home');
            
        } else {
            // ❌ Erreur - Afficher le message d'erreur
            showAlert(data.message, 'error');
        }
    } catch (error) {
        console.error('Erreur:', error);
        showAlert('Erreur de connexion au serveur. Vérifiez que XAMPP est démarré.', 'error');
    } finally {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
});

// ========== CONNEXION ==========
document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    
    if (!email || !password) {
        showAlert('Veuillez entrer email et mot de passe', 'error');
        return;
    }
    
    const submitBtn = e.target.querySelector('button');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Connexion...';
    submitBtn.disabled = true;
    
    try {
        const response = await fetch(API_URL + 'login.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (data.success) {
            currentUser = data.user;
            updateUI();
            closeModal('loginModal');
            showAlert(`✅ Bonjour ${currentUser.name} !`, 'success');
            document.getElementById('loginForm').reset();
            loadProfile();
            showPage('home');
        } else {
            showAlert(data.message, 'error');
        }
    } catch (error) {
        showAlert('Erreur de connexion au serveur', 'error');
    } finally {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
});

// Déconnexion
async function logout() {
    try {
        await fetch(API_URL + 'logout.php', {
            method: 'POST',
            credentials: 'include'
        });
        currentUser = null;
        updateUI();
        showAlert('Déconnecté avec succès', 'success');
        showPage('home');
        
        // Afficher le modal de connexion après déconnexion (optionnel)
        // showModal('loginModal');
    } catch (error) {
        console.error('Erreur déconnexion:', error);
    }
}

// Charger le profil
function loadProfile() {
    if (!currentUser) return;
    
    document.getElementById('profileInfo').innerHTML = `
        <div style="text-align:center;">
            <i class="fas fa-user-circle" style="font-size: 4rem; color: #667eea;"></i>
            <h3>${escapeHtml(currentUser.name)}</h3>
            <p><i class="fas fa-envelope"></i> ${currentUser.email}</p>
            <p><i class="fas fa-phone"></i> ${currentUser.phone || 'Non renseigné'}</p>
            <p><i class="fas fa-map-marker-alt"></i> ${currentUser.location || 'Non renseignée'}</p>
            <p><i class="fas fa-calendar"></i> Membre depuis: ${new Date(currentUser.created_at).toLocaleDateString()}</p>
        </div>
    `;
}

// Fonction utilitaire pour échapper le HTML
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Initialisation
document.addEventListener('DOMContentLoaded', () => {
    checkSession();
    showPage('home');
    
    // Fermer les modals en cliquant en dehors
    window.onclick = (event) => {
        if (event.target.classList.contains('modal')) {
            event.target.style.display = 'none';
        }
    };
});