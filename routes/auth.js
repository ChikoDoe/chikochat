const express = require('express');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const sqlite3 = require('sqlite3');
const sqlite = require('sqlite');
const path = require('path');

const router = express.Router();
let db;

async function getDb() {
    if (!db) {
        db = await sqlite.open({
            filename: path.join(__dirname, '../database/database.sqlite'),
            driver: sqlite3.Database
        });
    }
    return db;
}

// Login
router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    
    if (!username || !password) {
        return res.status(400).json({ error: 'Username dan password wajib diisi' });
    }
    
    try {
        const db = await getDb();
        
        // Cari user
        const user = await db.get('SELECT * FROM users WHERE username = ?', [username]);
        
        if (!user) {
            return res.status(401).json({ error: 'Username atau password salah' });
        }
        
        // Cek password
        const valid = await bcrypt.compare(password, user.password_hash);
        
        if (!valid) {
            return res.status(401).json({ error: 'Username atau password salah' });
        }
        
        // Buat session token
        const token = crypto.randomBytes(32).toString('hex');
        const expires = new Date();
        expires.setDate(expires.getDate() + 7); // 7 hari
        
        // Simpan session
        await db.run(
            'INSERT INTO sessions (user_id, token, expires_at) VALUES (?, ?, ?)',
            [user.id, token, expires.toISOString()]
        );
        
        res.json({
            success: true,
            token: token,
            user: { id: user.id, username: user.username }
        });
        
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Verify session
router.post('/verify', async (req, res) => {
    const { token } = req.body;
    
    if (!token) {
        return res.status(401).json({ error: 'No token' });
    }
    
    try {
        const db = await getDb();
        
        const session = await db.get(`
            SELECT s.*, u.username 
            FROM sessions s 
            JOIN users u ON u.id = s.user_id 
            WHERE s.token = ? AND s.expires_at > CURRENT_TIMESTAMP
        `, [token]);
        
        if (!session) {
            return res.status(401).json({ error: 'Invalid session' });
        }
        
        res.json({
            valid: true,
            user: { id: session.user_id, username: session.username }
        });
        
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Logout
router.post('/logout', async (req, res) => {
    const { token } = req.body;
    
    if (!token) {
        return res.status(400).json({ error: 'No token' });
    }
    
    try {
        const db = await getDb();
        await db.run('DELETE FROM sessions WHERE token = ?', [token]);
        res.json({ success: true });
        
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;