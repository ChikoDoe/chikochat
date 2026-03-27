// api.js - Use server proxy for API calls
let currentStreamingController = null;
let isStreaming = false;
let apiConfig = null;

// Load config from server (without API key)
async function loadConfig() {
    if (apiConfig) return apiConfig;
    
    try {
        const response = await fetch('/api/config');
        apiConfig = await response.json();
        return apiConfig;
    } catch (error) {
        console.error('Failed to load config:', error);
        return {
            BASE_URL: 'https://api.anthropic.com',
            MODEL: 'claude-3-5-sonnet-20241022',
            MAX_TOKENS: 2048
        };
    }
}

// Send message via server proxy
async function sendMessageToAPI(messages, onChunk, onComplete, onError) {
    if (currentStreamingController) {
        currentStreamingController.abort();
    }
    
    currentStreamingController = new AbortController();
    isStreaming = true;
    
    try {
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messages }),
            signal: currentStreamingController.signal
        });
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let fullResponse = '';
        
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';
            
            for (const line of lines) {
                if (line.startsWith('data: ')) {
                    const data = line.slice(6);
                    if (data === '[DONE]') {
                        onComplete(fullResponse);
                        isStreaming = false;
                        currentStreamingController = null;
                        return;
                    }
                    
                    try {
                        const parsed = JSON.parse(data);
                        if (parsed.type === 'content_block_delta') {
                            const chunk = parsed.delta.text || '';
                            fullResponse += chunk;
                            onChunk(chunk);
                        }
                    } catch (e) {
                        // Ignore parse errors
                    }
                }
            }
        }
        
        onComplete(fullResponse);
        isStreaming = false;
        currentStreamingController = null;
        
    } catch (error) {
        if (error.name !== 'AbortError') {
            onError(error.message || 'Failed to send message');
        }
        isStreaming = false;
        currentStreamingController = null;
    }
}

function cancelStream() {
    if (currentStreamingController) {
        currentStreamingController.abort();
        currentStreamingController = null;
        isStreaming = false;
    }
}