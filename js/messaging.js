// ==================== MESSAGERIE ====================

let currentChatUserId = null;

function contactSeller(sellerId, sellerName) {
    if (!currentUser) {
        showAlert('Veuillez vous connecter', 'error');
        return;
    }
    
    currentChatUserId = sellerId;
    document.getElementById('chatHeader').innerHTML = `
        <i class="fas fa-user-circle"></i> ${escapeHtml(sellerName)}
    `;
    document.getElementById('chatArea').style.display = 'flex';
    loadChatMessages();
}

function loadConversations() {
    if (!currentUser) return;
    
    const conversationsList = document.getElementById('conversationsList');
    const uniqueUsers = new Map();
    
    const userMessages = db.messages.filter(m => 
        m.fromId === currentUser.id || m.toId === currentUser.id
    );
    
    userMessages.forEach(msg => {
        const otherId = msg.fromId === currentUser.id ? msg.toId : msg.fromId;
        if (!uniqueUsers.has(otherId)) {
            const otherUser = db.users.find(u => u.id === otherId);
            if (otherUser) {
                uniqueUsers.set(otherId, {
                    user: otherUser,
                    lastMessage: msg
                });
            }
        } else {
            const conv = uniqueUsers.get(otherId);
            if (new Date(msg.createdAt) > new Date(conv.lastMessage.createdAt)) {
                conv.lastMessage = msg;
            }
        }
    });
    
    if (uniqueUsers.size === 0) {
        conversationsList.innerHTML = '<div style="padding:20px; text-align:center;">Aucune conversation</div>';
        return;
    }
    
    conversationsList.innerHTML = Array.from(uniqueUsers.values())
        .sort((a, b) => new Date(b.lastMessage.createdAt) - new Date(a.lastMessage.createdAt))
        .map(conv => `
            <div class="conversation-item ${currentChatUserId === conv.user.id ? 'active' : ''}" 
                 onclick="contactSeller(${conv.user.id}, '${conv.user.name}')">
                <div class="conversation-name">${escapeHtml(conv.user.name)}</div>
                <div class="conversation-last-message">
                    ${conv.lastMessage.fromId === currentUser.id ? 'Vous: ' : ''}
                    ${conv.lastMessage.content.substring(0, 50)}
                </div>
            </div>
        `).join('');
}

function loadChatMessages() {
    if (!currentUser || !currentChatUserId) return;
    
    const chatMessages = document.getElementById('chatMessages');
    const conversation = db.messages.filter(m => 
        (m.fromId === currentUser.id && m.toId === currentChatUserId) ||
        (m.fromId === currentChatUserId && m.toId === currentUser.id)
    ).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    
    chatMessages.innerHTML = conversation.map(msg => `
        <div class="message ${msg.fromId === currentUser.id ? 'sent' : 'received'}">
            <div class="message-content">${escapeHtml(msg.content)}</div>
            <div class="message-time">${new Date(msg.createdAt).toLocaleTimeString()}</div>
        </div>
    `).join('');
    
    if (conversation.length === 0) {
        chatMessages.innerHTML = '<div style="text-align:center; padding:40px;">Aucun message. Commencez la conversation !</div>';
    }
    
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function sendMessage() {
    const input = document.getElementById('messageInput');
    const content = input.value.trim();
    
    if (!content) return;
    if (!currentUser) {
        showAlert('Veuillez vous connecter', 'error');
        return;
    }
    if (!currentChatUserId) return;
    
    const message = {
        id: Date.now(),
        fromId: currentUser.id,
        fromName: currentUser.name,
        toId: currentChatUserId,
        content: content,
        createdAt: new Date().toISOString()
    };
    
    db.messages.push(message);
    saveToStorage();
    input.value = '';
    loadChatMessages();
    loadConversations();
}

// Envoyer avec Entrée
document.getElementById('messageInput')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});