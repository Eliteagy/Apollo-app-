import React, { useState } from 'react';
import { 
  Database, Search, Filter, Plus, BookOpen, 
  Clock, Hash, ChevronRight, HardDrive, Shield
} from 'lucide-react';
import './MemoryView.css';

export default function MemoryView() {
  const [vaultPath, setVaultPath] = useState('Documents/Personal/Vault-Exo');
  const [isConnected, setIsConnected] = useState(true);

  const recentNotes = [
    { title: 'Project Crimson Strategy', date: '2 hours ago', tags: ['#strategy', '#apollo'], size: '12kb' },
    { title: 'Revenue Optimization Model', date: '5 hours ago', tags: ['#finance', '#logic'], size: '45kb' },
    { title: 'Obsidian Integration Specs', date: 'Yesterday', tags: ['#dev', '#apollo'], size: '8kb' },
    { title: 'Quantum Computing Notes', date: '2 days ago', tags: ['#research'], size: '120kb' },
  ];

  return (
    <div className="memory-view">
      <div className="memory-header">
        <div className="header-info">
          <h1>Neural Memory Hub</h1>
          <p>Connected to your Obsidian Knowledge Graph</p>
        </div>
        <div className="vault-status">
          <div className={`status-badge ${isConnected ? 'online' : 'offline'}`}>
            <Shield size={14} /> {isConnected ? 'SECURE VAULT ACTIVE' : 'VAULT DISCONNECTED'}
          </div>
        </div>
      </div>

      <div className="memory-grid">
        <div className="memory-card main-vault">
          <div className="card-header">
            <HardDrive size={20} className="accent-red" />
            <h3>Active Vault</h3>
            <button className="edit-btn">Change</button>
          </div>
          <div className="vault-path">
            <code>{vaultPath}</code>
          </div>
          <div className="vault-stats">
            <div className="stat-item">
              <span className="stat-value">2,481</span>
              <span className="stat-label">Notes</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">512</span>
              <span className="stat-label">Labels</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">4.2 GB</span>
              <span className="stat-label">Storage</span>
            </div>
          </div>
        </div>

        <div className="memory-card quick-search">
          <div className="search-bar">
            <Search size={18} className="search-icon" />
            <input type="text" placeholder="Search across your entire second brain..." />
            <Filter size={18} className="filter-icon" />
          </div>
          <div className="quick-tags">
            <span className="tag">#apollo</span>
            <span className="tag">#strategy</span>
            <span className="tag">#personal</span>
            <span className="tag">#finance</span>
            <span className="tag">+ Add filter</span>
          </div>
        </div>
      </div>

      <div className="recent-section">
        <div className="section-header">
          <div className="title-group">
            <Clock size={16} className="accent-red" />
            <h2>Recent Entrances</h2>
          </div>
          <button className="view-all">View All <ChevronRight size={14} /></button>
        </div>

        <div className="notes-list">
          {recentNotes.map((note, i) => (
            <div key={i} className="note-item">
              <div className="note-icon">
                <BookOpen size={16} />
              </div>
              <div className="note-info">
                <h4>{note.title}</h4>
                <div className="note-meta">
                  <span className="note-date">{note.date}</span>
                  <span className="note-size">{note.size}</span>
                  <div className="note-tags">
                    {note.tags.map(t => <span key={t} className="mini-tag">{t}</span>)}
                  </div>
                </div>
              </div>
              <ChevronRight size={16} className="arrow" />
            </div>
          ))}
        </div>
      </div>

      <div className="integration-footer">
        <div className="sync-info">
          <Database size={16} />
          <span>Real-time sync active · Apollo is indexing your graph...</span>
        </div>
        <button className="sync-btn">Force Sync</button>
      </div>
    </div>
  );
}
