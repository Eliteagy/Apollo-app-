import { useState } from 'react';
import { 
  Terminal, Bug, TestTube, FileText, Globe, GitBranch, 
  RefreshCcw, Zap, Mic, Send, Bot, Sun, Moon, User, UserPlus
} from 'lucide-react';
import { useOllama } from '../hooks/useOllama';
import { useNvidia } from '../hooks/useNvidia';
import { isElectron } from '../hooks/useEnvironment';
import AgentsView from './AgentsView';
import SettingsView from './SettingsView';
import CodingView from './CodingView';
import AgentPersonalizer from './AgentPersonalizer';
import MemoryView from './MemoryView';
import { DownloadPage } from './DownloadPage';
import './MainArea.css';

interface MainAreaProps {
  currentView: string;
  isCensored: boolean;
  setIsCensored: (val: boolean) => void;
  userEmail?: string;
}

export default function MainArea({ currentView, isCensored, setIsCensored, userEmail }: MainAreaProps) {
  const { isOnline, models, currentModel, setCurrentModel, generateResponse, isLoading: isOllamaThinking } = useOllama();
  const { generateNvidiaResponse, isLoading: isNvidiaThinking } = useNvidia();
  const isAIThinking = isOllamaThinking || isNvidiaThinking;

  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<{ role: string, content: string }[]>([]);
  const [activeEngine, setActiveEngine] = useState('Ollama');
  const [activeAgent, setActiveAgent] = useState('Coder');
  const [showEngineMenu, setShowEngineMenu] = useState(false);
  const [showAgentMenu, setShowAgentMenu] = useState(false);
  const [showPersonalizer, setShowPersonalizer] = useState(false);
  const [customAgents, setCustomAgents] = useState<any[]>(() => {
    const saved = localStorage.getItem('apollo-custom-agents');
    return saved ? JSON.parse(saved) : [];
  });

  const handleSaveCustomAgent = (agent: any) => {
    const updated = [...customAgents, agent];
    setCustomAgents(updated);
    localStorage.setItem('apollo-custom-agents', JSON.stringify(updated));
    setActiveAgent(agent.name);
  };

  const handleSend = async () => {
    if (!chatInput.trim() || isAIThinking) return;

    const userMsg = chatInput;
    setChatInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);

    const updateAssistantMessage = (chunk: string) => {
      setMessages(prev => {
        const newMsgs = [...prev];
        const lastMsg = newMsgs[newMsgs.length - 1];
        if (lastMsg && lastMsg.role === 'assistant') {
          lastMsg.content += chunk;
        } else {
          newMsgs.push({ role: 'assistant', content: chunk });
        }
        return newMsgs;
      });
    };

    if (activeEngine === 'Ollama' && isOnline) {
      await generateResponse(userMsg, updateAssistantMessage);
    } else if (activeEngine === 'NVIDIA Qwen') {
      const apiKey = localStorage.getItem('nvidia-api-key') || '';
      await generateNvidiaResponse(userMsg, updateAssistantMessage, apiKey, {
        model: "qwen/qwen3.5-397b-a17b",
        enable_thinking: true
      });
    } else if (activeEngine === 'NVIDIA Gemma') {
      const apiKey = localStorage.getItem('nvidia-api-key') || '';
      await generateNvidiaResponse(userMsg, updateAssistantMessage, apiKey, {
        model: "google/gemma-3-27b-it",
        max_tokens: 512,
        temperature: 0.20,
        top_p: 0.70
      });
    } else {
      setTimeout(() => {
        updateAssistantMessage(`[${activeEngine}] Simulando resposta para: ${userMsg}`);
      }, 1000);
    }
  };

  return (
    <div className={`main-area ${!isCensored ? 'uncensored-mode' : ''}`}>
      <div className="top-navbar">
        <div className="status-group">
          <div className="status-item">
            <span className={`dot ${isOnline ? 'online' : 'offline'}`}></span> 
            Ollama {isOnline ? `online (${currentModel})` : 'offline'}
          </div>
          <div className="status-item"><span className="dot online"></span> Claude</div>
          <div className="status-item active-status"><span className="dot online"></span> Obsidian</div>
          <div className="status-item"><span className="dot online"></span> gemini</div>
          <button className="queue-btn">
            <Bot size={14} /> Queue
          </button>
        </div>

        <div 
          className={`mode-toggle ${(!isElectron() && userEmail !== 'guigoldlucas@gmail.com') ? 'locked' : ''}`} 
          onClick={() => {
            if (!isElectron() && userEmail !== 'guigoldlucas@gmail.com') {
              window.location.href = '/pagina-oficial';
              return;
            }
            setIsCensored(!isCensored);
          }}
          title={(!isElectron() && userEmail !== 'guigoldlucas@gmail.com') ? "Apollo Pro (Moon) is exclusive to Desktop or Elite accounts" : "Switch Theme"}
        >
          <Sun size={16} className={`toggle-icon sun ${isCensored ? 'active' : ''}`} />
          <div className="toggle-track">
            <div className={`toggle-thumb ${!isCensored ? 'right' : ''}`}></div>
          </div>
          <div className="moon-wrapper">
            <Moon size={16} className={`toggle-icon moon ${!isCensored ? 'active' : ''}`} />
            {!isElectron() && <span className="pro-lock-badge">PRO</span>}
          </div>
        </div>
      </div>

      {currentView === 'Dashboard' && <div className="dashboard-content">Dashboard Content</div>}
      {currentView === 'Agents' && (
        <AgentsView 
          isCensored={isCensored} 
          onCreateClick={() => setShowPersonalizer(true)} 
          onConnect={(agent, engine) => {
            setActiveAgent(agent);
            setActiveEngine(engine);
          }}
        />
      )}
      {currentView === 'Memory' && <MemoryView />}
      {currentView === 'Coding' && <CodingView />}
      {currentView === 'Settings' && (
        <SettingsView 
          isCensored={isCensored} 
          setIsCensored={setIsCensored} 
          userEmail={userEmail}
        />
      )}
      {currentView !== 'Dashboard' && currentView !== 'Agents' && currentView !== 'Settings' && currentView !== 'Coding' && currentView !== 'Memory' && (
        <>
          <div className="content-area">
            {messages.length === 0 ? (
              <div className="welcome-section">
                <div className="large-logo">
                  <img key={currentView + (isCensored ? 'sun' : 'moon')} src={isCensored ? "/logo.png" : "/moon.png"} alt={isCensored ? "Apollo Sun Logo" : "Apollo Moon Logo"} className="apollo-icon spin-flash" />
                </div>
                <h1 className="hero-title">{currentView === 'Chat' ? (isCensored ? 'APOLLO' : 'APOLLO PRO') : currentView.toUpperCase()}</h1>
                <p className="hero-subtitle">{isCensored ? 'The intelligence that evolves' : 'The uncensored intelligence'}</p>
                
                <div className="badge-container">
                  <span className="ai-badge">Claude</span>
                  <span className="ai-badge">Ollama</span>
                  <span className="ai-badge active">NVIDIA</span>
                </div>
              </div>
            ) : (
              <div className="messages-list">
                {messages.map((msg, i) => (
                  <div key={i} className={`message ${msg.role}`}>
                    <div className="msg-icon">
                      {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
                    </div>
                    <div className="msg-content">
                      {msg.content}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {messages.length === 0 && !isCensored && (
              <div className="quick-actions-section">
                <p className="section-label">QUICK ACTIONS</p>
                <div className="actions-grid">
                  <button className="action-btn"><Terminal size={16} /> Review Code</button>
                  <button className="action-btn"><Bug size={16} /> Fix Bug</button>
                  <button className="action-btn"><TestTube size={16} /> Write Tests</button>
                  <button className="action-btn"><FileText size={16} /> Write Docs</button>
                  <button className="action-btn"><Globe size={16} /> Search Web</button>
                  <button className="action-btn"><GitBranch size={16} /> Git Status</button>
                  <button className="action-btn"><Terminal size={16} /> Explain Code</button>
                  <button className="action-btn"><RefreshCcw size={16} /> Refactor</button>
                </div>
                <button className="start-btn">Start Conversation</button>
                <p className="active-agent">Active agent: <span>Coder</span></p>
              </div>
            )}
          </div>

          <div className="chat-input-container">
            <div className={`chat-input-wrapper ${isAIThinking ? 'thinking' : ''}`}>
              <div className="selector-wrapper">
                <button className="mode-btn" onClick={() => setShowEngineMenu(!showEngineMenu)}>
                  <Zap size={14} /> {activeEngine}
                </button>
                {showEngineMenu && (
                  <div className="popover-menu">
                    <div className="menu-group">
                      <div className="menu-group-label">NVIDIA (Elite)</div>
                      <div className="menu-item highlight" onClick={() => { setActiveEngine('NVIDIA Qwen'); setShowEngineMenu(false); }}>NVIDIA Qwen (397b Thinking)</div>
                      <div className="menu-item highlight" onClick={() => { setActiveEngine('NVIDIA Gemma'); setShowEngineMenu(false); }}>NVIDIA Gemma (27b IT)</div>
                    </div>

                    <div className="menu-group">
                      <div className="menu-group-label">Anthropic</div>
                      <div className="menu-item" onClick={() => { setActiveEngine('Claude 3.5 Sonnet'); setShowEngineMenu(false); }}>Claude 3.5 Sonnet</div>
                      <div className="menu-item" onClick={() => { setActiveEngine('Claude 3 Opus'); setShowEngineMenu(false); }}>Claude 3 Opus</div>
                      <div className="menu-item" onClick={() => { setActiveEngine('Claude 3 Haiku'); setShowEngineMenu(false); }}>Claude 3 Haiku</div>
                    </div>
                    
                    <div className="menu-group">
                      <div className="menu-group-label">Google</div>
                      <div className="menu-item" onClick={() => { setActiveEngine('Gemini 1.5 Pro'); setShowEngineMenu(false); }}>Gemini 1.5 Pro</div>
                      <div className="menu-item" onClick={() => { setActiveEngine('Gemini 1.5 Flash'); setShowEngineMenu(false); }}>Gemini 1.5 Flash</div>
                      <div className="menu-item" onClick={() => { setActiveEngine('Gemini 1.0 Pro'); setShowEngineMenu(false); }}>Gemini 1.0 Pro</div>
                    </div>

                    <div className="menu-group">
                      <div className="menu-group-label">OpenAI</div>
                      <div className="menu-item" onClick={() => { setActiveEngine('GPT-4o'); setShowEngineMenu(false); }}>GPT-4o (Omni)</div>
                      <div className="menu-item" onClick={() => { setActiveEngine('GPT-4o-mini'); setShowEngineMenu(false); }}>GPT-4o-mini (Extreme Speed)</div>
                      <div className="menu-item" onClick={() => { setActiveEngine('GPT-4 Turbo'); setShowEngineMenu(false); }}>GPT-4 Turbo</div>
                      <div className="menu-item" onClick={() => { setActiveEngine('GPT-3.5 Turbo'); setShowEngineMenu(false); }}>GPT-3.5 Turbo</div>
                    </div>

                    {isOnline && models.length > 0 && (
                      <div className="menu-group">
                        <div className="menu-group-label">Local (Ollama)</div>
                        {models.map(m => (
                          <div key={m.name} className="menu-item" onClick={() => { setActiveEngine(m.name); setCurrentModel(m.name); setShowEngineMenu(false); }}>
                            {m.name}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="divider"></div>

              <div className="selector-wrapper">
                <button className="agent-select-btn" onClick={() => setShowAgentMenu(!showAgentMenu)}>
                  <Terminal size={14} /> {activeAgent}
                </button>
                {showAgentMenu && (
                  <div className="popover-menu">
                    <div className="menu-group">
                      <div className="menu-group-label">Standard Agents</div>
                      <div className="menu-item" onClick={() => { setActiveAgent('Coder'); setShowAgentMenu(false); }}>Coder</div>
                      <div className="menu-item" onClick={() => { setActiveAgent('Architect'); setShowAgentMenu(false); }}>Architect</div>
                      <div className="menu-item" onClick={() => { setActiveAgent('Researcher'); setShowAgentMenu(false); }}>Researcher</div>
                    </div>
                    
                    {customAgents.length > 0 && (
                      <div className="menu-group">
                        <div className="menu-group-label">Custom Agents</div>
                        {customAgents.map(a => (
                          <div key={a.id} className="menu-item" onClick={() => { setActiveAgent(a.name); setShowAgentMenu(false); }}>
                            {a.name}
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="menu-divider"></div>
                    <div className="menu-item personalize" onClick={() => { setShowPersonalizer(true); setShowAgentMenu(false); }}>
                      <UserPlus size={14} style={{ marginRight: '8px' }} /> Personalize...
                    </div>
                  </div>
                )}
              </div>

              <input 
                type="text" 
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder={isAIThinking ? "Apollo is thinking..." : `Message ${isCensored ? 'APOLLO' : 'APOLLO PRO'}... (/ for commands)`} 
                disabled={isAIThinking}
              />
              <button className="icon-btn"><Mic size={18} /></button>
              <button className="send-btn" onClick={handleSend} disabled={isAIThinking}>
                <Send size={16} />
              </button>
            </div>
            <p className="input-hint">Enter to send · Shift+Enter for new line · / for commands · Drop files to attach</p>
          </div>
        </>
      )}

      {showPersonalizer && (
        <AgentPersonalizer 
          onClose={() => setShowPersonalizer(false)} 
          onSave={handleSaveCustomAgent}
        />
      )}
    </div>
  );
}
