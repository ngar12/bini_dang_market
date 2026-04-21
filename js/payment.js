// ==================== PAIEMENTS ====================

function initiatePayment(productId) {
    if (!currentUser) {
        showAlert('Veuillez vous connecter pour acheter', 'error');
        return;
    }
    
    const product = db.products.find(p => p.id === productId);
    if (!product) return;
    
    if (currentUser.id === product.sellerId) {
        showAlert('Vous ne pouvez pas acheter votre propre produit', 'error');
        return;
    }
    
    const paymentContent = `
        <div style="padding:20px;">
            <h3>${escapeHtml(product.title)}</h3>
            <div style="font-size:24px; color:#667eea; margin:15px 0;">${product.price.toLocaleString()} FCFA</div>
            <p>Vendeur: ${product.sellerName}</p>
            <hr>
            <h4>Choisissez votre méthode de paiement</h4>
            <div style="margin:15px 0;">
                <label style="display:block; margin:10px 0;">
                    <input type="radio" name="paymentMethod" value="mobile_money"> Mobile Money
                </label>
                <label style="display:block; margin:10px 0;">
                    <input type="radio" name="paymentMethod" value="cash"> Espèces (remise en main propre)
                </label>
                <label style="display:block; margin:10px 0;">
                    <input type="radio" name="paymentMethod" value="wave"> Wave
                </label>
            </div>
            <button class="btn-primary btn-block" onclick="processPayment(${product.id}, ${product.price})">
                Confirmer l'achat
            </button>
        </div>
    `;
    
    document.getElementById('paymentContent').innerHTML = paymentContent;
    showModal('paymentModal');
}

function processPayment(productId, amount) {
    const selectedMethod = document.querySelector('input[name="paymentMethod"]:checked');
    if (!selectedMethod) {
        showAlert('Veuillez choisir une méthode de paiement', 'error');
        return;
    }
    
    const product = db.products.find(p => p.id === productId);
    if (!product) return;
    
    const transaction = {
        id: Date.now(),
        productId: productId,
        productTitle: product.title,
        buyerId: currentUser.id,
        buyerName: currentUser.name,
        sellerId: product.sellerId,
        sellerName: product.sellerName,
        amount: amount,
        paymentMethod: selectedMethod.value,
        status: 'pending',
        createdAt: new Date().toISOString()
    };
    
    db.transactions.push(transaction);
    product.status = 'sold';
    saveToStorage();
    
    // Envoyer un message au vendeur
    const autoMessage = {
        id: Date.now(),
        fromId: currentUser.id,
        fromName: currentUser.name,
        toId: product.sellerId,
        content: `Bonjour, je souhaite acheter "${product.title}". Voici ma commande #${transaction.id}.`,
        createdAt: new Date().toISOString()
    };
    db.messages.push(autoMessage);
    saveToStorage();
    
    closeModal('paymentModal');
    showAlert('Commande effectuée avec succès ! Le vendeur vous contactera bientôt.', 'success');
    loadOrders();
}

function loadOrders() {
    if (!currentUser) return;
    
    const ordersList = document.getElementById('ordersList');
    const buyerOrders = db.transactions.filter(t => t.buyerId === currentUser.id);
    const sellerOrders = db.transactions.filter(t => t.sellerId === currentUser.id);
    
    ordersList.innerHTML = `
        <div style="margin-bottom:30px;">
            <h3>Mes achats</h3>
            ${buyerOrders.length === 0 ? '<p>Aucun achat</p>' : buyerOrders.map(order => `
                <div style="padding:15px; border:1px solid #e2e8f0; border-radius:8px; margin-bottom:10px;">
                    <div><strong>${escapeHtml(order.productTitle)}</strong></div>
                    <div>${order.amount.toLocaleString()} FCFA</div>
                    <div>Vendeur: ${order.sellerName}</div>
                    <div>Statut: ${order.status === 'pending' ? '⏳ En attente' : '✓ Terminé'}</div>
                </div>
            `).join('')}
        </div>
        <div>
            <h3>Mes ventes</h3>
            ${sellerOrders.length === 0 ? '<p>Aucune vente</p>' : sellerOrders.map(order => `
                <div style="padding:15px; border:1px solid #e2e8f0; border-radius:8px; margin-bottom:10px;">
                    <div><strong>${escapeHtml(order.productTitle)}</strong></div>
                    <div>${order.amount.toLocaleString()} FCFA</div>
                    <div>Acheteur: ${order.buyerName}</div>
                    <div>Statut: ${order.status === 'pending' ? '⏳ En attente' : '✓ Terminé'}</div>
                    ${order.status === 'pending' ? `<button class="btn-primary" style="margin-top:10px;" onclick="confirmOrder(${order.id})">Confirmer la vente</button>` : ''}
                </div>
            `).join('')}
        </div>
    `;
}

function confirmOrder(orderId) {
    const order = db.transactions.find(t => t.id === orderId);
    if (order) {
        order.status = 'completed';
        order.completedAt = new Date().toISOString();
        saveToStorage();
        showAlert('Vente confirmée !', 'success');
        loadOrders();
    }
}