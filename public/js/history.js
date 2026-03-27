// History Management Module
const STORAGE_KEY = 'chiko_chats';

// Load history from localStorage
function loadHistoryFromStorage() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
        const chats = JSON.parse(saved);
        if (chats.length > 0) {
            // Load most recent chat
            const recentChat = chats.sort((a, b) => 
                new Date(b.updatedAt) - new Date(a.updatedAt)
            )[0];
            loadChat(recentChat.id);
        }
    }
    refreshHistoryList();
}

// Get all chats
function getAllChats() {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
}

// Save all chats
function saveAllChats(chats) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
}

// Save current chat
function saveCurrentChat() {
    if (!currentChatId) {
        currentChatId = generateChatId();
    }
    
    const chats = getAllChats();
    const existingIndex = chats.findIndex(c => c.id === currentChatId);
    
    // Generate title from first user message if empty
    let title = 'New Conversation';
    const firstUserMsg = currentMessages.find(m => m.role === 'user');
    if (firstUserMsg) {
        title = firstUserMsg.content.substring(0, 40);
        if (firstUserMsg.content.length > 40) title += '...';
    }
    
    const chatData = {
        id: currentChatId,
        title: title,
        pinned: existingIndex !== -1 ? chats[existingIndex].pinned : false,
        createdAt: existingIndex !== -1 ? chats[existingIndex].createdAt : new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messages: [...currentMessages]
    };
    
    if (existingIndex !== -1) {
        chats[existingIndex] = chatData;
    } else {
        chats.push(chatData);
    }
    
    saveAllChats(chats);
    
    // Update UI title
    document.getElementById('chatTitle').textContent = title;
    document.getElementById('editTitleBtn').style.display = title !== 'New Conversation' ? 'block' : 'none';
    
    refreshHistoryList();
}

// Load specific chat
function loadChat(chatId) {
    const chats = getAllChats();
    const chat = chats.find(c => c.id === chatId);
    
    if (chat) {
        currentChatId = chat.id;
        currentMessages = [...chat.messages];
        
        // Update UI
        const messagesContainer = document.getElementById('messages');
        messagesContainer.innerHTML = '';
        
        if (currentMessages.length === 0) {
            messagesContainer.innerHTML = `
                <div class="welcome-message">
                    <div class="welcome-icon">🤖</div>
                    <h3>Welcome to ChikoChat!</h3>
                    <p>I'm your AI assistant powered by Claude. How can I help you today?</p>
                </div>
            `;
        } else {
            currentMessages.forEach(msg => {
                addMessageToUI(msg.role, msg.content);
            });
        }
        
        // Update title
        document.getElementById('chatTitle').textContent = chat.title;
        document.getElementById('editTitleBtn').style.display = chat.title !== 'New Conversation' ? 'block' : 'none';
        
        // Scroll to bottom
        scrollToBottom();
        
        // Highlight active chat in sidebar
        highlightActiveChat(chatId);
    }
}

// Delete chat
function deleteChat(chatId) {
    if (confirm('Are you sure you want to delete this chat?')) {
        const chats = getAllChats();
        const filtered = chats.filter(c => c.id !== chatId);
        saveAllChats(filtered);
        
        if (currentChatId === chatId) {
            if (filtered.length > 0) {
                loadChat(filtered[0].id);
            } else {
                createNewChat();
            }
        }
        
        refreshHistoryList();
    }
}

// Toggle pin chat
function togglePinChat(chatId) {
    const chats = getAllChats();
    const chat = chats.find(c => c.id === chatId);
    if (chat) {
        chat.pinned = !chat.pinned;
        chat.updatedAt = new Date().toISOString();
        saveAllChats(chats);
        refreshHistoryList();
    }
}

// Refresh history list in sidebar
function refreshHistoryList() {
    const searchTerm = document.getElementById('searchHistory')?.value.toLowerCase() || '';
    const chats = getAllChats();
    
    // Filter by search term
    let filtered = chats.filter(chat => 
        chat.title.toLowerCase().includes(searchTerm)
    );
    
    // Sort by updatedAt
    filtered.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    
    // Separate pinned and recent
    const pinned = filtered.filter(chat => chat.pinned);
    const recent = filtered.filter(chat => !chat.pinned);
    
    // Render pinned section
    const pinnedList = document.getElementById('pinnedList');
    if (pinnedList) {
        if (pinned.length === 0) {
            pinnedList.innerHTML = '<div class="empty-history">No pinned chats</div>';
        } else {
            pinnedList.innerHTML = pinned.map(chat => renderHistoryItem(chat)).join('');
        }
    }
    
    // Render recent section
    const recentList = document.getElementById('recentList');
    if (recentList) {
        if (recent.length === 0) {
            recentList.innerHTML = '<div class="empty-history">No recent chats</div>';
        } else {
            recentList.innerHTML = recent.map(chat => renderHistoryItem(chat)).join('');
        }
    }
    
    // Attach event listeners to new elements
    attachHistoryItemEvents();
    
    // Highlight active chat
    if (currentChatId) {
        highlightActiveChat(currentChatId);
    }
}

function renderHistoryItem(chat) {
    const lastMessage = chat.messages[chat.messages.length - 1];
    const preview = lastMessage ? 
        (lastMessage.content.substring(0, 50) + (lastMessage.content.length > 50 ? '...' : '')) : 
        'No messages';
    const timeAgo = getTimeAgo(new Date(chat.updatedAt));
    
    return `
        <div class="history-item" data-chat-id="${chat.id}">
            <div class="history-item-title">
                <span>${escapeHtml(chat.title)}</span>
                <div class="history-item-actions">
                    <button class="pin-btn" data-chat-id="${chat.id}" title="${chat.pinned ? 'Unpin' : 'Pin'}">
                        ${chat.pinned ? '📌' : '📍'}
                    </button>
                    <button class="edit-btn" data-chat-id="${chat.id}" title="Edit">✎</button>
                    <button class="delete-btn" data-chat-id="${chat.id}" title="Delete">🗑️</button>
                </div>
            </div>
            <div class="history-item-preview">${escapeHtml(preview)}</div>
            <div class="history-item-time">${timeAgo}</div>
        </div>
    `;
}

function attachHistoryItemEvents() {
    // Chat item click
    document.querySelectorAll('.history-item').forEach(item => {
        item.addEventListener('click', (e) => {
            // Don't trigger if clicking on action buttons
            if (!e.target.classList.contains('pin-btn') && 
                !e.target.classList.contains('delete-btn') &&
                !e.target.classList.contains('edit-btn')) {
                const chatId = item.dataset.chatId;
                if (chatId) loadChat(chatId);
            }
        });
    });
    
    // Pin buttons
    document.querySelectorAll('.pin-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const chatId = btn.dataset.chatId;
            if (chatId) togglePinChat(chatId);
        });
    });
    
    // Delete buttons
    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const chatId = btn.dataset.chatId;
            if (chatId) deleteChat(chatId);
        });
    });
    
    // Edit buttons
    document.querySelectorAll('.edit-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const chatId = btn.dataset.chatId;
            if (chatId) {
                const chats = getAllChats();
                const chat = chats.find(c => c.id === chatId);
                if (chat) {
                    const newTitle = prompt('Edit chat title:', chat.title);
                    if (newTitle && newTitle.trim()) {
                        chat.title = newTitle.trim();
                        chat.updatedAt = new Date().toISOString();
                        saveAllChats(chats);
                        refreshHistoryList();
                        if (currentChatId === chatId) {
                            document.getElementById('chatTitle').textContent = newTitle.trim();
                        }
                    }
                }
            }
        });
    });
}

function highlightActiveChat(chatId) {
    document.querySelectorAll('.history-item').forEach(item => {
        if (item.dataset.chatId === chatId) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });
}

function getTimeAgo(date) {
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    
    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Search history functionality
document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('searchHistory');
    if (searchInput) {
        searchInput.addEventListener('input', () => {
            refreshHistoryList();
        });
    }
});