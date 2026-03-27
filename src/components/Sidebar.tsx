import { 
  MessageSquare, Users, FolderTree, Code, TerminalSquare, 
  Brain, FileText, Wrench, Settings, LayoutDashboard, Calendar, Workflow, AlignLeft, Download, Lock, UserPlus, Zap
} from 'lucide-react';
import './Sidebar.css';

interface SidebarProps {
  currentView: string;
  setCurrentView: (view: string) => void;
  isCensored: boolean;
  toggleSecondarySidebar: () => void;
  isSecondarySidebarVisible: boolean;
  onLogout: () => void;
  userEmail?: string;
}

export default function Sidebar({ 
  currentView, setCurrentView, isCensored, toggleSecondarySidebar, isSecondarySidebarVisible, onLogout, userEmail 
}: SidebarProps) {
  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <img key={isCensored ? 'sun' : 'moon'} src={isCensored ? "/logo.png" : "/moon.png"} alt={isCensored ? "Apollo Sun Logo" : "Apollo Moon Logo"} className="logo-icon spin-flash" />
        <h2 className={isCensored ? '' : 'accent-red'}>{isCensored ? 'APOLLO' : 'APOLLO PRO'}</h2>
        <div className={`collapse-btn ${!isSecondarySidebarVisible ? 'collapsed' : ''}`} onClick={toggleSecondarySidebar}>
          <AlignLeft size={16} />
        </div>
      </div>
      
      <div className="search-bar">
        <input type="text" placeholder="Search commands..." />
        <span className="shortcut">Ctrl+K</span>
      </div>

      <div className="nav-menu">
        <div className={`nav-item ${currentView === 'Chat' ? 'active' : ''}`} onClick={() => setCurrentView('Chat')}>
          <MessageSquare size={18} /> Chat
        </div>
        <div className={`nav-item ${currentView === 'Agents' ? 'active' : ''}`} onClick={() => setCurrentView('Agents')}>
          <Users size={18} /> Agents
        </div>
        
        <div className="menu-separator">APOLLO PRO ECOSYSTEM</div>

        <div className={`nav-item pro-module ${isCensored ? 'locked' : ''} ${currentView === 'Workspace' ? 'active' : ''}`} onClick={() => isCensored ? (window.location.href='/') : setCurrentView('Workspace')}>
          <FolderTree size={18} /> Workspace {isCensored && <span className="pro-badge"><Lock size={10} /> PRO</span>}
        </div>

        <div className={`nav-item pro-module ${isCensored ? 'locked' : ''} ${currentView === 'Coding' ? 'active' : ''}`} onClick={() => isCensored ? (window.location.href='/') : setCurrentView('Coding')}>
          <Code size={18} /> Coding {isCensored && <span className="pro-badge"><Lock size={10} /> PRO</span>}
        </div>

        <div className={`nav-item pro-module ${isCensored ? 'locked' : ''} ${currentView === 'Terminal' ? 'active' : ''}`} onClick={() => isCensored ? (window.location.href='/') : setCurrentView('Terminal')}>
          <TerminalSquare size={18} /> Terminal {isCensored && <span className="pro-badge"><Lock size={10} /> PRO</span>}
        </div>

        <div className={`nav-item pro-module ${isCensored ? 'locked' : ''} ${currentView === 'Claude Code' ? 'active' : ''}`} onClick={() => isCensored ? (window.location.href='/') : setCurrentView('Claude Code')}>
          <Zap size={18} /> Claude Code {isCensored && <span className="pro-badge"><Lock size={10} /> PRO</span>}
        </div>

        <div className={`nav-item pro-module ${isCensored ? 'locked' : ''} ${currentView === 'Memory' ? 'active' : ''}`} onClick={() => isCensored ? (window.location.href='/') : setCurrentView('Memory')}>
          <Brain size={18} /> Memory {isCensored && <span className="pro-badge"><Lock size={10} /> PRO</span>}
        </div>

        <div className={`nav-item pro-module ${isCensored ? 'locked' : ''} ${currentView === 'Training' ? 'active' : ''}`} onClick={() => isCensored ? (window.location.href='/') : setCurrentView('Training')}>
          <Brain size={18} /> Training {isCensored && <span className="pro-badge"><Lock size={10} /> PRO</span>}
        </div>

        <div className={`nav-item pro-module ${isCensored ? 'locked' : ''} ${currentView === 'Snippets' ? 'active' : ''}`} onClick={() => isCensored ? (window.location.href='/') : setCurrentView('Snippets')}>
          <FileText size={18} /> Snippets {isCensored && <span className="pro-badge"><Lock size={10} /> PRO</span>}
        </div>

        <div className={`nav-item pro-module ${isCensored ? 'locked' : ''} ${currentView === 'Skills' ? 'active' : ''}`} onClick={() => isCensored ? (window.location.href='/') : setCurrentView('Skills')}>
          <Wrench size={18} /> Skills {isCensored && <span className="pro-badge"><Lock size={10} /> PRO</span>}
        </div>

        <div className={`nav-item pro-module ${isCensored ? 'locked' : ''} ${currentView === 'Tasks' ? 'active' : ''}`} onClick={() => isCensored ? (window.location.href='/') : setCurrentView('Tasks')}>
          <LayoutDashboard size={18} /> Tasks {isCensored && <span className="pro-badge"><Lock size={10} /> PRO</span>}
        </div>

        <div className={`nav-item pro-module ${isCensored ? 'locked' : ''} ${currentView === 'AI Queue' ? 'active' : ''}`} onClick={() => isCensored ? (window.location.href='/') : setCurrentView('AI Queue')}>
          <UserPlus size={18} /> AI Queue {isCensored && <span className="pro-badge"><Lock size={10} /> PRO</span>}
        </div>

        <div className={`nav-item pro-module ${isCensored ? 'locked' : ''} ${currentView === 'Orchestrator' ? 'active' : ''}`} onClick={() => isCensored ? (window.location.href='/') : setCurrentView('Orchestrator')}>
          <Workflow size={18} /> Orchestrator {isCensored && <span className="pro-badge"><Lock size={10} /> PRO</span>}
        </div>

        <div className={`nav-item pro-module ${isCensored ? 'locked' : ''} ${currentView === 'Scheduler' ? 'active' : ''}`} onClick={() => isCensored ? (window.location.href='/') : setCurrentView('Scheduler')}>
          <Calendar size={18} /> Scheduler {isCensored && <span className="pro-badge"><Lock size={10} /> PRO</span>}
        </div>
      </div>

      <div className="nav-footer">
        <div className={`nav-item ${currentView === 'Settings' ? 'active' : ''}`} onClick={() => setCurrentView('Settings')}><Settings size={18} /> Settings</div>
        {userEmail === 'guest@apollo.ai' ? (
          <div className="nav-item login-item" onClick={onLogout}>
            <UserPlus size={18} /> Fazer Login
          </div>
        ) : (
          <div className="nav-item logout-item" onClick={onLogout}>
            <Lock size={18} /> Finalizar Sessão
          </div>
        )}
      </div>
    </div>
  );
}
