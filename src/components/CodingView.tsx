import { useState } from 'react';
import { 
  Folder, FileCode, ChevronRight, ChevronDown, 
  Bot, Sparkles, Send, Play, Save, Search, 
  Settings, X, Terminal, Cpu
} from 'lucide-react';
import './CodingView.css';

export default function CodingView() {
  const [activeTab, setActiveTab] = useState('App.tsx');
  const [chatInput, setChatInput] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  return (
    <div className="coding-view">
      {/* Top Header / Breadcrumbs */}
      <div className="ide-header">
        <div className="ide-title-section">
          <FileCode size={16} className="accent-red" />
          <span className="ide-title">IDE</span>
          <span className="ide-version">v1.6</span>
        </div>
        <div className="breadcrumb-bar">
          <div className="breadcrumb-path">
            <span>C:\Users\</span>
            <input type="text" placeholder="Abre um arquivo ou pasta..." className="path-input" />
          </div>
          <div className="ide-actions">
            <button className="action-pill">Run <Play size={10} /></button>
            <button className="action-icon"><Search size={14} /></button>
            <button className="action-icon"><Save size={14} /></button>
          </div>
        </div>
      </div>

      <div className="ide-body">
        {/* Left Sidebar - File Explorer */}
        <aside className={`file-explorer ${isSidebarOpen ? '' : 'collapsed'}`}>
          <div className="explorer-header" onClick={() => setIsSidebarOpen(!isSidebarOpen)}>
            <span className="label">EXPLORER</span>
            <ChevronDown size={14} className={isSidebarOpen ? '' : 'rotated'} />
          </div>
          {isSidebarOpen && (
            <div className="tree-container empty-state">
              <Folder size={20} className="muted-icon" />
              <span className="tiny-muted">Nenhuma pasta aberta</span>
            </div>
          )}
        </aside>

        {/* Main Editor Area */}
        <main className="editor-area">
          <div className="editor-placeholder">
            <div className="placeholder-content">
              <FileCode size={64} className="placeholder-icon" />
              <h2>Seleciona um ficheiro para editar</h2>
              <p>O AI pode editar directamente quando o ficheiro está aberto</p>
              <button className="open-btn">
                <Folder size={16} /> Abre qualquer ficheiro e pede ao AI no chat
              </button>
            </div>
          </div>
          
          <div className="editor-footer">
            <div className="footer-status">
              <Terminal size={14} /> <span>A aguardar tarefas da AI...</span>
            </div>
          </div>
        </main>

        {/* Right Sidebar - AI Assistant */}
        <aside className="ai-assistant-pane">
          <div className="pane-header">
            <div className="header-left">
              <Bot size={16} className="accent-red" />
              <span>AI Assistant</span>
            </div>
            <Settings size={14} className="muted-icon" />
          </div>

          <div className="assistant-content">
            <div className="model-selector">
              <span className="label">Coder (ov-r5)</span>
              <ChevronDown size={14} />
            </div>

            <div className="notice-box">
              <Sparkles size={14} />
              <span>Abre um ficheiro para o editar</span>
              <X size={12} className="close-notice" />
            </div>

            <div className="chat-history">
              {/* Messages would go here */}
            </div>

            <div className="chat-input-box">
              <textarea 
                placeholder="faz um site com js, css e index html de uma agencia de..." 
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
              />
              <div className="input-actions">
                <Cpu size={14} className="engine-icon" />
                <button className="send-btn"><Send size={14} /></button>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
