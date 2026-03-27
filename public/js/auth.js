// auth.js - Simple client side

let currentUser = null;

// Cek login
async function checkAuth() {
    const token = sessionStorage.getItem('token');
    
    if (token) {
        try {
            const res = await fetch('/api/auth/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token })
            });
            
            const data = await res.json();
            
            if (data.valid) {
                currentUser = data.user;
                const page = window.location.pathname.split('/').pop();
                if (page === 'index.html' || page === '') {
                    window.location.href = 'chat.html';
                }
                return;
            }
        } catch (err) {
            console.error(err);
        }
    }
    
    // Gak login
    sessionStorage.removeItem('token');
    const page = window.location.pathname.split('/').pop();
    if (page === 'chat.html') {
        window.location.href = 'index.html';
    }
}

// Login
async function handleLogin(e) {
    e.preventDefault();
    
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const errorDiv = document.getElementById('errorMessage');
    const btn = document.querySelector('.login-btn');
    
    btn.disabled = true;
    btn.innerHTML = '<span>Loading...</span>';
    
    try {
        const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        
        const data = await res.json();
        
        if (res.ok && data.success) {
            sessionStorage.setItem('token', data.token);
            currentUser = data.user;
            window.location.href = 'chat.html';
        } else {
            errorDiv.textContent = data.error || 'Login gagal';
            errorDiv.style.display = 'block';
            document.getElementById('password').value = '';
            
            setTimeout(() => {
                errorDiv.style.display = 'none';
            }, 3000);
        }
    } catch (err) {
        errorDiv.textContent = 'Network error';
        errorDiv.style.display = 'block';
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<span>Masuk</span><span class="btn-arrow">→</span>';
    }
}

// Logout
async function handleLogout() {
    const token = sessionStorage.getItem('token');
    
    if (token) {
        try {
            await fetch('/api/auth/logout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token })
            });
        } catch (err) {
            console.error(err);
        }
    }
    
    sessionStorage.removeItem('token');
    window.location.href = 'index.html';
}

// Init
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }
});