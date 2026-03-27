// API Communication Module
let currentStreamingController = null;
let isStreaming = false;

// Send message to Claude API with streaming
async function sendMessageToAPI(messages, onChunk, onComplete, onError) {
    // Check if API key is configured
    if (!window.ENV.API_KEY || window.ENV.API_KEY === 'your_api_key_here') {
        onError('API key not configured. Please set your API key in .env file and run install script again.');
        return;
    }
    
    // Cancel any ongoing stream
    if (currentStreamingController) {
        currentStreamingController.abort();
    }
    
    currentStreamingController = new AbortController();
    isStreaming = true;
    
    // Prepare messages for API
    const apiMessages = messages.map(msg => ({
        role: msg.role,
        content: msg.content
    }));
    
    try {
        const response = await fetch(`${window.ENV.BASE_URL}/v1/messages`, {
            method: 'POST',
            headers: {
                'x-api-key': window.ENV.API_KEY,
                'anthropic-version': '2023-06-01',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: window.ENV.MODEL,
                messages: apiMessages,
                max_tokens: parseInt(window.ENV.MAX_TOKENS),
                stream: true
            }),
            signal: currentStreamingController.signal
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error?.message || `API Error: ${response.status}`);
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
                        console.error('Error parsing SSE data:', e);
                    }
                }
            }
        }
        
        onComplete(fullResponse);
        isStreaming = false;
        currentStreamingController = null;
        
    } catch (error) {
        if (error.name === 'AbortError') {
            console.log('Stream cancelled');
        } else {
            onError(error.message || 'Failed to send message. Please try again.');
        }
        isStreaming = false;
        currentStreamingController = null;
    }
}

// Cancel current stream
function cancelStream() {
    if (currentStreamingController) {
        currentStreamingController.abort();
        currentStreamingController = null;
        isStreaming = false;
    }
}

// Check if API is ready
function isAPIConfigured() {
    return window.ENV.API_KEY && window.ENV.API_KEY !== 'your_api_key_here';
}

// Show API warning if needed
function checkAPIWarning() {
    if (!isAPIConfigured()) {
        console.warn('API key not configured. Please run install script to set up your API key.');
    }
}