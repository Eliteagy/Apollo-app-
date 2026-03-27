import { Plus, Search, Folder, MessageSquare } from 'lucide-react';
import './SecondarySidebar.css';

export default function SecondarySidebar({ isVisible }: { isVisible: boolean }) {
  const chatHistory: Array<{title: string, agent: string}> = [];

  return (
    <div className={`secondary-sidebar ${!isVisible ? 'collapsed' : ''}`}>
      <div className="secondary-header">
        <button className="new-chat-btn">
          <Plus size={16} /> New Chat
        </button>
        <button className="folder-btn">
          <Folder size={16} />
        </button>
      </div>

      <div className="search-chats">
        <Search size={14} />
        <input type="text" placeholder="Search chats..." />
      </div>

      <div className="chat-list">
        {chatHistory.map((chat, i) => (
          <div key={i} className="chat-history-item">
            <MessageSquare size={14} className="chat-icon" />
            <div className="chat-info">
              <div className="chat-title">{chat.title}</div>
              <div className="chat-agent">{chat.agent}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
