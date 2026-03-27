const express = require('express');
const router = express.Router();

// Get config (API key tetap di server, tidak dikirim ke client)
router.get('/config', (req, res) => {
    res.json({
        BASE_URL: process.env.BASE_URL,
        MODEL: process.env.MODEL,
        MAX_TOKENS: parseInt(process.env.MAX_TOKENS),
        APP_NAME: process.env.APP_NAME,
        APP_VERSION: process.env.APP_VERSION
        // API_KEY tidak dikirim ke client!
    });
});

// Proxy untuk Claude API (biar API key aman di server)
router.post('/chat', async (req, res) => {
    const { messages } = req.body;
    
    if (!messages) {
        return res.status(400).json({ error: 'Messages required' });
    }
    
    try {
        const response = await fetch(`${process.env.BASE_URL}/v1/messages`, {
            method: 'POST',
            headers: {
                'x-api-key': process.env.API_KEY,
                'anthropic-version': '2023-06-01',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: process.env.MODEL,
                messages: messages,
                max_tokens: parseInt(process.env.MAX_TOKENS),
                stream: true
            })
        });
        
        // Stream response back to client
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            
            const chunk = decoder.decode(value);
            res.write(chunk);
        }
        
        res.end();
        
    } catch (error) {
        console.error('API proxy error:', error);
        res.status(500).json({ error: 'Failed to communicate with Claude API' });
    }
});

module.exports = router;