// Chat Interface Module
let currentChatId = null;
let currentMessages = [];
let isWaitingForResponse = false;
let currentStreamingMessage = null;

// Initialize chat
document.addEventListener('DOMContentLoaded', () => {
    initializeChat();
    setupEventListeners();
    loadHistoryFromStorage();
    
    // Check if we should start a new chat or load existing
    if (currentMessages.length === 0) {
        createNewChat();
    }
});

function initializeChat() {
    // Setup marked.js options
    if (typeof marked !== 'undefined') {
        marked.setOptions({
            highlight: function(code, lang) {
                if (lang && hljs.getLanguage(lang)) {
                    return hljs.highlight(code, { language: lang }).value;
                }
                return hljs.highlightAuto(code).value;
            }
        });
    }
}

function setupEventListeners() {
    const sendBtn = document.getElementById('sendBtn');
    const messageInput = document.getElementById('messageInput');
    const newChatBtn = document.getElementById('newChatBtn');
    const editTitleBtn = document.getElementById('editTitleBtn');
    
    if (sendBtn) sendBtn.addEventListener('click', sendMessage);
    if (messageInput) {
        messageInput.addEventListener('keydown', handleKeyPress);
        messageInput.addEventListener('input', autoResizeTextarea);
        messageInput.addEventListener('input', updateCharCounter);
    }
    if (newChatBtn) newChatBtn.addEventListener('click', () => createNewChat());
    if (editTitleBtn) editTitleBtn.addEventListener('click', editChatTitle);
    
    // Menu toggle for mobile
    const menuToggle = document.getElementById('menuToggle');
    const sidebar = document.getElementById('sidebar');
    if (menuToggle && sidebar) {
        menuToggle.addEventListener('click', () => {
            sidebar.classList.toggle('open');
        });
        
        // Close sidebar when clicking outside on mobile
        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 768 && sidebar.classList.contains('open')) {
                if (!sidebar.contains(e.target) && !menuToggle.contains(e.target)) {
                    sidebar.classList.remove('open');
                }
            }
        });
    }
}

function handleKeyPress(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
}

function autoResizeTextarea() {
    const textarea = this;
    textarea.style.height = 'auto';
    const maxHeight = 120;
    textarea.style.height = Math.min(textarea.scrollHeight, maxHeight) + 'px';
}

function updateCharCounter() {
    const counter = document.getElementById('charCounter');
    const input = document.getElementById('messageInput');
    if (counter && input) {
        counter.textContent = input.value.length;
    }
}

async function sendMessage() {
    if (isWaitingForResponse) return;
    
    const input = document.getElementById('messageInput');
    const message = input.value.trim();
    
    if (!message) return;
    
    // Clear input
    input.value = '';
    input.style.height = 'auto';
    updateCharCounter();
    
    // Add user message to UI
    addMessageToUI('user', message);
    
    // Add to messages array
    currentMessages.push({
        role: 'user',
        content: message,
        timestamp: new Date().toISOString()
    });
    
    // Auto-save to history
    saveCurrentChat();
    
    // Show typing indicator
    showTypingIndicator();
    isWaitingForResponse = true;
    
    // Prepare messages for API (last 20 messages to stay within context)
    const apiMessages = currentMessages.slice(-20).map(msg => ({
        role: msg.role,
        content: msg.content
    }));
    
    try {
        // Create placeholder for AI message
        const aiMessageId = addMessageToUI('assistant', '', true);
        let streamingContent = '';
        
        await sendMessageToAPI(
            apiMessages,
            (chunk) => {
                // Update streaming content
                streamingContent += chunk;
                updateStreamingMessage(aiMessageId, streamingContent);
            },
            (fullResponse) => {
                // Finalize message
                finalizeStreamingMessage(aiMessageId, fullResponse);
                
                // Add to messages array
                currentMessages.push({
                    role: 'assistant',
                    content: fullResponse,
                    timestamp: new Date().toISOString()
                });
                
                // Auto-save to history
                saveCurrentChat();
                
                // Hide typing indicator
                hideTypingIndicator();
                isWaitingForResponse = false;
                
                // Scroll to bottom
                scrollToBottom();
            },
            (error) => {
                // Handle error
                hideTypingIndicator();
                isWaitingForResponse = false;
                showErrorMessage(error);
                
                // Remove placeholder if exists
                const placeholderMsg = document.getElementById(aiMessageId);
                if (placeholderMsg) placeholderMsg.remove();
            }
        );
        
    } catch (error) {
        hideTypingIndicator();
        isWaitingForResponse = false;
        showErrorMessage('Failed to send message. Please try again.');
    }
}

function addMessageToUI(role, content, isStreaming = false) {
    const messagesContainer = document.getElementById('messages');
    const messageId = 'msg_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    
    // Remove welcome message if exists and this is first message
    const welcomeMsg = messagesContainer.querySelector('.welcome-message');
    if (welcomeMsg && currentMessages.length === 0) {
        welcomeMsg.remove();
    }
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${role}`;
    messageDiv.id = messageId;
    
    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    
    if (!isStreaming && content) {
        contentDiv.innerHTML = renderMarkdown(content);
        addCopyButtonsToCodeBlocks(contentDiv);
    } else if (isStreaming) {
        contentDiv.innerHTML = '';
    }
    
    const timeDiv = document.createElement('div');
    timeDiv.className = 'message-time';
    timeDiv.textContent = formatTime(new Date());
    
    messageDiv.appendChild(contentDiv);
    messageDiv.appendChild(timeDiv);
    
    messagesContainer.appendChild(messageDiv);
    scrollToBottom();
    
    return messageId;
}

function updateStreamingMessage(messageId, content) {
    const messageDiv = document.getElementById(messageId);
    if (messageDiv) {
        const contentDiv = messageDiv.querySelector('.message-content');
        if (contentDiv) {
            contentDiv.innerHTML = renderMarkdown(content);
            addCopyButtonsToCodeBlocks(contentDiv);
            scrollToBottom();
        }
    }
}

function finalizeStreamingMessage(messageId, content) {
    const messageDiv = document.getElementById(messageId);
    if (messageDiv) {
        const contentDiv = messageDiv.querySelector('.message-content');
        if (contentDiv) {
            contentDiv.innerHTML = renderMarkdown(content);
            addCopyButtonsToCodeBlocks(contentDiv);
        }
    }
}

function renderMarkdown(content) {
    if (typeof marked !== 'undefined') {
        return marked.parse(content);
    }
    return content.replace(/\n/g, '<br>');
}

function addCopyButtonsToCodeBlocks(element) {
    const codeBlocks = element.querySelectorAll('pre');
    codeBlocks.forEach(pre => {
        const code = pre.querySelector('code');
        if (code && !pre.querySelector('.copy-btn')) {
            const language = code.className.replace('language-', '') || 'text';
            const copyBtn = document.createElement('button');
            copyBtn.className = 'copy-btn';
            copyBtn.textContent = 'Copy';
            copyBtn.onclick = () => copyCode(code.textContent, copyBtn);
            
            // Add language indicator
            const langSpan = document.createElement('span');
            langSpan.className = 'lang-indicator';
            langSpan.textContent = language.toUpperCase();
            langSpan.style.cssText = 'position: absolute; top: 8px; left: 8px; font-size: 10px; color: var(--text-muted);';
            
            pre.style.position = 'relative';
            pre.appendChild(copyBtn);
            pre.appendChild(langSpan);
        }
    });
}

function copyCode(code, button) {
    navigator.clipboard.writeText(code).then(() => {
        const originalText = button.textContent;
        button.textContent = 'Copied!';
        setTimeout(() => {
            button.textContent = originalText;
        }, 2000);
    });
}

function showTypingIndicator() {
    const indicator = document.getElementById('typingIndicator');
    if (indicator) {
        indicator.style.display = 'flex';
        scrollToBottom();
    }
}

function hideTypingIndicator() {
    const indicator = document.getElementById('typingIndicator');
    if (indicator) {
        indicator.style.display = 'none';
    }
}

function showErrorMessage(message) {
    const messagesContainer = document.getElementById('messages');
    const errorDiv = document.createElement('div');
    errorDiv.className = 'message assistant';
    errorDiv.innerHTML = `
        <div class="message-content" style="background: rgba(255, 59, 48, 0.1); color: #FF3B30;">
            ⚠️ ${message}
        </div>
    `;
    messagesContainer.appendChild(errorDiv);
    scrollToBottom();
    
    setTimeout(() => {
        errorDiv.remove();
    }, 5000);
}

function formatTime(date) {
    return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

function scrollToBottom() {
    const container = document.getElementById('messagesContainer');
    if (container) {
        container.scrollTop = container.scrollHeight;
    }
}

function createNewChat() {
    // Save current chat if it has messages
    if (currentMessages.length > 0) {
        saveCurrentChat();
    }
    
    // Reset current chat
    currentChatId = generateChatId();
    currentMessages = [];
    
    // Clear messages in UI
    const messagesContainer = document.getElementById('messages');
    messagesContainer.innerHTML = `
        <div class="welcome-message">
            <div class="welcome-icon">🤖</div>
            <h3>Welcome to ChikoChat!</h3>
            <p>I'm your AI assistant powered by Claude. How can I help you today?</p>
        </div>
    `;
    
    // Update title
    document.getElementById('chatTitle').textContent = 'New Conversation';
    document.getElementById('editTitleBtn').style.display = 'none';
    
    // Save empty chat
    saveCurrentChat();
    
    // Refresh history list
    refreshHistoryList();
}

function generateChatId() {
    return Date.now().toString() + '_' + Math.random().toString(36).substr(2, 9);
}

function editChatTitle() {
    const titleElement = document.getElementById('chatTitle');
    const currentTitle = titleElement.textContent;
    const newTitle = prompt('Edit chat title:', currentTitle);
    
    if (newTitle && newTitle.trim()) {
        updateChatTitle(currentChatId, newTitle.trim());
        titleElement.textContent = newTitle.trim();
    }
}

function updateChatTitle(chatId, newTitle) {
    const chats = getAllChats();
    const chatIndex = chats.findIndex(c => c.id === chatId);
    if (chatIndex !== -1) {
        chats[chatIndex].title = newTitle;
        chats[chatIndex].updatedAt = new Date().toISOString();
        saveAllChats(chats);
        refreshHistoryList();
    }
}