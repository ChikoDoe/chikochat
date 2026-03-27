const sqlite3 = require('sqlite3');
const sqlite = require('sqlite');
const bcrypt = require('bcrypt');
const path = require('path');
const fs = require('fs');

// Pastikan folder database ada
if (!fs.existsSync(__dirname)) {
    fs.mkdirSync(__dirname, { recursive: true });
}

const dbPath = path.join(__dirname, 'database.sqlite');

async function initDatabase() {
    console.log('📁 Initializing database...');
    
    const db = await sqlite.open({
        filename: dbPath,
        driver: sqlite3.Database
    });
    
    // Cuma 2 tabel: users dan sessions
    await db.exec(`
        -- Table users: untuk login
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
        
        -- Table sessions: untuk session login
        CREATE TABLE IF NOT EXISTS sessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            token TEXT UNIQUE NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            expires_at DATETIME,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
        
        -- Index buat akses cepat
        CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);
        CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
    `);
    
    // Cek apakah user chikosr sudah ada
    const userExists = await db.get('SELECT * FROM users WHERE username = ?', 'chikosr');
    
    if (!userExists) {
        // Hash password "chikosr2010"
        const hashedPassword = await bcrypt.hash('chikosr2010', 10);
        
        await db.run(
            'INSERT INTO users (username, password_hash) VALUES (?, ?)',
            ['chikosr', hashedPassword]
        );
        
        console.log('✅ User created: chikosr');
    }
    
    console.log('✅ Database ready!');
    console.log(`📁 Location: ${dbPath}`);
    
    await db.close();
}

// Jalankan
initDatabase().catch(console.error);