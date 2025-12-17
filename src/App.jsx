import React, { useState, useRef, useEffect } from 'react';
import { Send, Loader2, Trash2, Settings, MessageSquare, Zap } from 'lucide-react';

export default function RealtimeAIChatbot() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [apiProvider, setApiProvider] = useState('mock');
  const [showSettings, setShowSettings] = useState(false);
  const [model, setModel] = useState('mock-v1');
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMessage = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      if (apiProvider === 'mock') {
        await handleMockAI(userMessage);
      } else if (apiProvider === 'free-groq') {
        await handleGroqAPI(userMessage);
      } else if (apiProvider === 'free-huggingface') {
        await handleHuggingFaceAPI(userMessage);
      } else if (apiProvider === 'anthropic') {
        await handleAnthropicAPI(userMessage);
      } else if (apiProvider === 'openai') {
        await handleOpenAI(userMessage);
      }
    } catch (error) {
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: `Error: ${error.message}\n\nTip: Try switching to "Mock AI Mode" in settings for demo purposes.` 
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleMockAI = async (userMessage) => {
    // Simulate AI thinking time
    await new Promise(resolve => setTimeout(resolve, 800));
    
    const responses = {
      greeting: "Hello! I'm a mock AI assistant. I can help you test this chatbot interface. Try asking me anything!",
      help: "I'm running in mock mode, which means I'm simulating AI responses. For real AI conversations, you can:\n\n1. Use the free Groq API (no key needed)\n2. Use Hugging Face API (free)\n3. Add your own Anthropic or OpenAI API key\n\nWhat would you like to know?",
      code: "Here's a simple example:\n\n```python\ndef greet(name):\n    return f'Hello, {name}!'\n\nprint(greet('World'))\n```\n\nThis is a mock response. For real code help, connect a real AI API!",
      default: "That's an interesting question! In mock mode, I provide pre-programmed responses. For intelligent, context-aware answers, try using one of the free API options (Groq or Hugging Face) or add your own API key.\n\nI detected you said: \"" + userMessage.content.substring(0, 50) + (userMessage.content.length > 50 ? "..." : "") + "\""
    };

    let response = responses.default;
    const msg = userMessage.content.toLowerCase();
    
    if (msg.match(/hello|hi|hey|greetings/)) {
      response = responses.greeting;
    } else if (msg.match(/help|what can you do|how/)) {
      response = responses.help;
    } else if (msg.match(/code|program|function|script/)) {
      response = responses.code;
    } else if (msg.match(/who are you|what are you/)) {
      response = "I'm a demonstration chatbot running in mock mode. I can simulate conversations, but for real AI intelligence, you should connect to a real AI API like Groq (free, no key needed) or add your own API key.";
    } else if (msg.match(/joke|funny/)) {
      response = "Why did the AI go to therapy? Because it had too many artificial emotional intelligence issues! 😄\n\n(This is a mock response - real AIs can tell better jokes!)";
    }

    setMessages(prev => [...prev, {
      role: 'assistant',
      content: response
    }]);
  };

  const handleGroqAPI = async (userMessage) => {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey || 'gsk_demo_key'}`
      },
      body: JSON.stringify({
        model: model,
        messages: [...messages, userMessage].map(msg => ({
          role: msg.role,
          content: msg.content
        })),
        temperature: 0.7,
        max_tokens: 1024
      })
    });

    if (!response.ok) {
      throw new Error('Groq API failed. Try Mock AI mode or add a valid Groq API key.');
    }

    const data = await response.json();
    setMessages(prev => [...prev, {
      role: 'assistant',
      content: data.choices[0].message.content
    }]);
  };

  const handleHuggingFaceAPI = async (userMessage) => {
    const conversationContext = [...messages, userMessage]
      .map(msg => `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`)
      .join('\n');

    const response = await fetch(
      `https://api-inference.huggingface.co/models/${model}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': apiKey ? `Bearer ${apiKey}` : undefined
        },
        body: JSON.stringify({
          inputs: conversationContext + '\nAssistant:',
          parameters: {
            max_new_tokens: 512,
            temperature: 0.7,
            return_full_text: false
          }
        })
      }
    );

    if (!response.ok) {
      throw new Error('Hugging Face API failed. The model might be loading. Try again in a moment or switch to Mock AI mode.');
    }

    const data = await response.json();
    const text = Array.isArray(data) ? data[0].generated_text : data.generated_text || 'No response generated';
    
    setMessages(prev => [...prev, {
      role: 'assistant',
      content: text.replace(/^Assistant:\s*/i, '').trim()
    }]);
  };

  const handleAnthropicAPI = async (userMessage) => {
    if (!apiKey) {
      throw new Error('Anthropic API key required. Add your key in settings or switch to a free option.');
    }

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: model,
        max_tokens: 4096,
        messages: [...messages, userMessage].map(msg => ({
          role: msg.role,
          content: msg.content
        }))
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Anthropic API request failed');
    }

    const data = await response.json();
    setMessages(prev => [...prev, {
      role: 'assistant',
      content: data.content[0].text
    }]);
  };

  const handleOpenAI = async (userMessage) => {
    if (!apiKey) {
      throw new Error('OpenAI API key required. Add your key in settings or switch to a free option.');
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: model,
        messages: [...messages, userMessage]
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'OpenAI API request failed');
    }

    const data = await response.json();
    setMessages(prev => [...prev, {
      role: 'assistant',
      content: data.choices[0].message.content
    }]);
  };

  const clearChat = () => {
    setMessages([]);
  };

  const getProviderLabel = () => {
    switch(apiProvider) {
      case 'mock': return 'Mock AI (Demo)';
      case 'free-groq': return 'Groq (Free)';
      case 'free-huggingface': return 'Hugging Face';
      case 'anthropic': return 'Claude';
      case 'openai': return 'ChatGPT';
      default: return apiProvider;
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Header */}
      <div className="bg-slate-800/50 backdrop-blur-lg border-b border-slate-700/50 p-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <MessageSquare className="w-6 h-6 text-purple-400" />
          <h1 className="text-xl font-bold text-white">AI Chat Tester</h1>
          <span className="text-xs text-slate-400 bg-slate-700/50 px-2 py-1 rounded flex items-center gap-1">
            {apiProvider.startsWith('free-') && <Zap className="w-3 h-3 text-green-400" />}
            {getProviderLabel()}
          </span>
        </div>
        <div className="flex gap-2">
          <button
            onClick={clearChat}
            className="p-2 hover:bg-slate-700/50 rounded-lg transition-colors text-slate-300"
            title="Clear chat"
          >
            <Trash2 className="w-5 h-5" />
          </button>
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="p-2 hover:bg-slate-700/50 rounded-lg transition-colors text-slate-300"
            title="Settings"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Settings Panel */}
      {showSettings && (
        <div className="bg-slate-800/90 backdrop-blur-lg border-b border-slate-700/50 p-4 space-y-3">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              AI Provider
            </label>
            <select
              value={apiProvider}
              onChange={(e) => {
                setApiProvider(e.target.value);
                if (e.target.value === 'free-groq') {
                  setModel('llama-3.3-70b-versatile');
                } else if (e.target.value === 'free-huggingface') {
                  setModel('mistralai/Mistral-7B-Instruct-v0.2');
                } else if (e.target.value === 'anthropic') {
                  setModel('claude-sonnet-4-20250514');
                } else if (e.target.value === 'openai') {
                  setModel('gpt-4o-mini');
                } else if (e.target.value === 'mock') {
                  setModel('mock-v1');
                }
              }}
              className="w-full p-2 bg-slate-700 text-white rounded-lg border border-slate-600 focus:border-purple-500 focus:outline-none"
            >
              <option value="mock">🎭 Mock AI (No API needed - Demo Mode)</option>
              <option value="free-groq">⚡ Groq API (Free - Fast & Powerful)</option>
              <option value="free-huggingface">🤗 Hugging Face (Free)</option>
              <option value="anthropic">🧠 Anthropic Claude (API Key Required)</option>
              <option value="openai">💬 OpenAI ChatGPT (API Key Required)</option>
            </select>
            {apiProvider.startsWith('free-') && (
              <p className="text-xs text-green-400 mt-1 flex items-center gap-1">
                <Zap className="w-3 h-3" />
                Free tier available - API key optional for better limits
              </p>
            )}
            {apiProvider === 'mock' && (
              <p className="text-xs text-yellow-400 mt-1">
                Demo mode - responses are pre-programmed for testing
              </p>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Model
            </label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full p-2 bg-slate-700 text-white rounded-lg border border-slate-600 focus:border-purple-500 focus:outline-none"
            >
              {apiProvider === 'mock' && (
                <option value="mock-v1">Mock AI v1</option>
              )}
              {apiProvider === 'free-groq' && (
                <>
                  <option value="llama-3.3-70b-versatile">Llama 3.3 70B (Recommended)</option>
                  <option value="llama-3.1-8b-instant">Llama 3.1 8B (Fastest)</option>
                  <option value="mixtral-8x7b-32768">Mixtral 8x7B</option>
                </>
              )}
              {apiProvider === 'free-huggingface' && (
                <>
                  <option value="mistralai/Mistral-7B-Instruct-v0.2">Mistral 7B</option>
                  <option value="meta-llama/Llama-2-7b-chat-hf">Llama 2 7B</option>
                  <option value="google/flan-t5-xxl">FLAN-T5 XXL</option>
                </>
              )}
              {apiProvider === 'anthropic' && (
                <>
                  <option value="claude-sonnet-4-20250514">Claude Sonnet 4</option>
                  <option value="claude-3-5-sonnet-20241022">Claude 3.5 Sonnet</option>
                  <option value="claude-3-opus-20240229">Claude 3 Opus</option>
                </>
              )}
              {apiProvider === 'openai' && (
                <>
                  <option value="gpt-4o">GPT-4o</option>
                  <option value="gpt-4o-mini">GPT-4o Mini</option>
                  <option value="gpt-4-turbo">GPT-4 Turbo</option>
                </>
              )}
            </select>
          </div>

          {apiProvider !== 'mock' && (
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                API Key {!apiProvider.startsWith('free-') && <span className="text-red-400">*</span>}
                {apiProvider.startsWith('free-') && <span className="text-slate-500">(Optional)</span>}
              </label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={apiProvider.startsWith('free-') ? "Optional - for better rate limits" : "Required - Enter your API key"}
                className="w-full p-2 bg-slate-700 text-white rounded-lg border border-slate-600 focus:border-purple-500 focus:outline-none"
              />
              <p className="text-xs text-slate-400 mt-1">
                {apiProvider === 'free-groq' && "Get free API key at console.groq.com"}
                {apiProvider === 'free-huggingface' && "Get free API key at huggingface.co/settings/tokens"}
                {apiProvider === 'anthropic' && "Get API key at console.anthropic.com"}
                {apiProvider === 'openai' && "Get API key at platform.openai.com"}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-slate-400">
            <MessageSquare className="w-16 h-16 mb-4 opacity-50" />
            <p className="text-lg">Start a conversation with AI</p>
            <p className="text-sm mt-2">Currently using: {getProviderLabel()}</p>
            <p className="text-xs mt-2 text-slate-500">
              {apiProvider === 'mock' 
                ? "Demo mode - try asking anything to see how it works!" 
                : "No API key needed to start chatting!"}
            </p>
          </div>
        )}
        
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] p-4 rounded-2xl ${
                msg.role === 'user'
                  ? 'bg-purple-600 text-white'
                  : 'bg-slate-800/80 backdrop-blur-lg text-slate-100 border border-slate-700/50'
              }`}
            >
              <div className="text-xs font-semibold mb-1 opacity-70">
                {msg.role === 'user' ? 'You' : 'AI'}
              </div>
              <div className="whitespace-pre-wrap">{msg.content}</div>
            </div>
          </div>
        ))}
        
        {loading && (
          <div className="flex justify-start">
            <div className="bg-slate-800/80 backdrop-blur-lg p-4 rounded-2xl border border-slate-700/50">
              <Loader2 className="w-5 h-5 text-purple-400 animate-spin" />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="bg-slate-800/50 backdrop-blur-lg border-t border-slate-700/50 p-4 flex justify-center">
        <div className="flex gap-3 w-full max-w-4xl">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Type your message..."
            disabled={loading}
            className="flex-1 p-8 bg-slate-700/70 text-white text-base rounded-xl border border-slate-600/50 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 focus:outline-none disabled:opacity-50 placeholder-slate-400 shadow-lg"
          />
          <button
            onClick={handleSend}
            disabled={loading || !input.trim()}
            className="px-6 py-4 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 disabled:from-slate-600 disabled:to-slate-700 disabled:cursor-not-allowed text-white rounded-2xl transition-all duration-200 shadow-lg hover:shadow-purple-500/50 font-medium"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}