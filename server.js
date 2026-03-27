const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 8080;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Import routes
const authRoutes = require('./routes/auth');
const apiRoutes = require('./routes/api');

// Routes
app.use('/api/auth', authRoutes);
app.use('/api', apiRoutes);

// Serve index.html for root
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`
╔══════════════════════════════════════╗
║       ChikoChat Server v2.0          ║
╚══════════════════════════════════════╝

🚀 Server running at: http://localhost:${PORT}
📁 Serving files from: ${__dirname}/public
🔐 Authentication: Database SQLite
🤖 AI Model: ${process.env.MODEL}

Press Ctrl+C to stop
    `);
});