// Authentication Module
const VALID_USERNAME = 'chikosr';
const VALID_PASSWORD = 'chikosr2010';

// Check authentication status
function checkAuth() {
    const isLoggedIn = sessionStorage.getItem('chiko_auth');
    const currentPage = window.location.pathname.split('/').pop();
    
    if (isLoggedIn === 'true') {
        if (currentPage === 'index.html' || currentPage === '') {
            window.location.href = 'chat.html';
        }
    } else {
        if (currentPage === 'chat.html') {
            window.location.href = 'index.html';
        }
    }
}

// Handle login
function handleLogin(event) {
    event.preventDefault();
    
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const errorDiv = document.getElementById('errorMessage');
    
    if (username === VALID_USERNAME && password === VALID_PASSWORD) {
        sessionStorage.setItem('chiko_auth', 'true');
        window.location.href = 'chat.html';
    } else {
        errorDiv.textContent = 'Invalid username or password. Please try again.';
        errorDiv.style.display = 'block';
        
        // Clear password field
        document.getElementById('password').value = '';
        
        // Hide error after 3 seconds
        setTimeout(() => {
            errorDiv.style.display = 'none';
        }, 3000);
    }
}

// Handle logout
function handleLogout() {
    sessionStorage.removeItem('chiko_auth');
    window.location.href = 'index.html';
}

// Initialize auth on page load
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    
    // Setup login form if it exists
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    // Setup logout button if it exists
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }
});