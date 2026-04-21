// ==================== ÉVALUATIONS ====================

// Configuration des étoiles
document.querySelectorAll('.rating-input i').forEach(star => {
    star.addEventListener('click', function() {
        const rating = parseInt(this.dataset.rating);
        document.getElementById('reviewRating').value = rating;
        
        const stars = this.parentElement.querySelectorAll('i');
        stars.forEach((s, index) => {
            s.className = index < rating ? 'fas fa-star' : 'far fa-star';
        });
    });
    
    star.addEventListener('mouseenter', function() {
        const rating = parseInt(this.dataset.rating);
        const stars = this.parentElement.querySelectorAll('i');
        stars.forEach((s, index) => {
            s.className = index < rating ? 'fas fa-star' : 'far fa-star';
        });
    });
    
    star.addEventListener('mouseleave', function() {
        const currentRating = parseInt(document.getElementById('reviewRating').value) || 0;
        const stars = this.parentElement.querySelectorAll('i');
        stars.forEach((s, index) => {
            s.className = index < currentRating ? 'fas fa-star' : 'far fa-star';
        });
    });
});

// Soumettre une évaluation
document.getElementById('reviewForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const rating = parseInt(document.getElementById('reviewRating').value);
    if (!rating) {
        showAlert('Veuillez sélectionner une note', 'error');
        return;
    }
    
    const review = {
        id: Date.now(),
        fromId: currentUser.id,
        fromName: currentUser.name,
        toId: parseInt(document.getElementById('reviewUserId').value),
        rating: rating,
        comment: document.getElementById('reviewComment').value,
        createdAt: new Date().toISOString()
    };
    
    db.reviews.push(review);
    
    // Mettre à jour la note moyenne
    const userReviews = db.reviews.filter(r => r.toId === review.toId);
    const avgRating = userReviews.reduce((sum, r) => sum + r.rating, 0) / userReviews.length;
    const user = db.users.find(u => u.id === review.toId);
    if (user) user.rating = avgRating;
    
    saveToStorage();
    closeModal('reviewModal');
    showAlert('Merci pour votre évaluation !', 'success');
    document.getElementById('reviewForm').reset();
    document.getElementById('reviewRating').value = '';
    
    // Réinitialiser les étoiles
    document.querySelectorAll('.rating-input i').forEach(star => {
        star.className = 'far fa-star';
    });
});

function rateUser(userId) {
    if (!currentUser) {
        showAlert('Veuillez vous connecter', 'error');
        return;
    }
    if (currentUser.id === userId) {
        showAlert('Vous ne pouvez pas vous évaluer vous-même', 'error');
        return;
    }
    
    document.getElementById('reviewUserId').value = userId;
    showModal('reviewModal');
}