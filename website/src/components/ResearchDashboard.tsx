import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';

// Mock icons to avoid lucide-react bundling crashes in Vite 6
const SendIcon = () => <span>➤</span>;
const BotIcon = () => <span>🤖</span>;
const PaperclipIcon = () => <span>📎</span>;

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export default function ResearchDashboard() {
  console.log("Feynman Dashboard Hydrating...");
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: '# Feynman Research Dashboard\n\nI am live and ready to assist with deep research, URL ingestion, and file analysis.\n\nType a command below to begin.'
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeUrls, setActiveUrls] = useState<string[]>([]);
  const [activeFile, setActiveFile] = useState<string | null>(null);
  const [authSecret, setAuthSecret] = useState('feynman');
  const [showSources, setShowSources] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmedInput = input.trim();
    if (!trimmedInput && !activeFile && activeUrls.length === 0) return;

    const userMessage: Message = { id: Date.now().toString(), role: 'user', content: trimmedInput };
    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);
    setInput('');

    const formData = new FormData();
    formData.append('prompt', trimmedInput);
    if (activeUrls.length > 0) formData.append('urls', activeUrls.join(','));

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${authSecret}` },
        body: formData,
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      if (!res.body) throw new Error("No stream");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let assistantMessage: Message = { id: (Date.now() + 1).toString(), role: 'assistant', content: '' };
      setMessages(prev => [...prev, assistantMessage]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        
        // Simple line data parsing
        const lines = chunk.split('\n\n');
        for(const line of lines) {
            if (line.startsWith('data: ')) {
                const data = line.slice(6);
                try {
                    const parsed = JSON.parse(data);
                    assistantMessage.content += parsed.text || '';
                } catch {
                    assistantMessage.content += data;
                }
                setMessages(prev => [...prev.slice(0, -1), { ...assistantMessage }]);
            }
        }
      }
    } catch (err: any) {
      setMessages(prev => [...prev, { id: 'err', role: 'system', content: `Error: ${err.message}` }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="dashboard-container">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon"><BotIcon /></div>
          <div className="sidebar-label">
            <h1 style={{fontSize:'20px', fontWeight:700}}>Feynman</h1>
            <p style={{fontSize:'10px', opacity:0.6}}>RESEARCH OPS</p>
          </div>
        </div>
        
        <div className="workflow-list">
          <p style={{fontSize:'11px', opacity:0.5, marginBottom:'10px'}}>QUICK ACTIONS</p>
          <button onClick={() => setInput('/deepresearch ')} className="workflow-item">🔍 Deep Research</button>
          <button onClick={() => setInput('/lit ')} className="workflow-item">📚 Literature Review</button>
          <button onClick={() => setInput('/audit ')} className="workflow-item">🛡️ Verify Claims</button>
        </div>

        <div style={{marginTop:'auto', padding:'10px', fontSize:'12px'}}>
           <label style={{opacity:0.5}}>Secret</label>
           <input type="password" value={authSecret} onChange={e => setAuthSecret(e.target.value)} style={{width:'100%', background:'#000', border:'1px solid #333', color:'#fff', padding:'5px'}} />
        </div>
      </aside>

      <main className="main-content">
        <div className="chat-messages">
          {messages.map(m => (
            <div key={m.id} className={`bubble bubble-${m.role}`}>
              <ReactMarkdown>{m.content}</ReactMarkdown>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        <div className="input-container">
          <form onSubmit={handleSubmit} className="input-box">
             <button type="button" onClick={() => setShowSources(!showSources)} className="action-btn"><PaperclipIcon /></button>
             <textarea 
                value={input} 
                onChange={e => setInput(e.target.value)} 
                placeholder="Message Feynman..." 
                className="text-area"
                onKeyDown={e => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(); } }}
             />
             <button type="submit" disabled={isLoading} className="action-btn" style={{color: '#10b981'}}><SendIcon /></button>
          </form>
          {showSources && (
             <div style={{maxWidth:'800px', margin:'10px auto', padding:'10px', background:'#18181b', borderRadius:'10px', border:'1px solid #333'}}>
                <p style={{fontSize:'12px', marginBottom:'5px'}}>Add URL Context</p>
                <input 
                  type="text" 
                  placeholder="Paste URL and press enter..." 
                  onKeyDown={e => {
                    if(e.key === 'Enter') {
                        const val = (e.target as HTMLInputElement).value;
                        if(val) setActiveUrls(p => [...p, val]);
                        (e.target as HTMLInputElement).value = '';
                    }
                  }}
                  style={{width:'100%', background:'#000', border:'1px solid #333', color:'#fff', padding:'8px'}}
                />
                <div style={{marginTop:'5px'}}>
                   {activeUrls.map((u,i) => <span key={i} style={{fontSize:'11px', background:'#333', padding:'2px 6px', marginRight:'5px', borderRadius:'4px'}}>{u}</span>)}
                </div>
             </div>
          )}
        </div>
      </main>
    </div>
  );
}
