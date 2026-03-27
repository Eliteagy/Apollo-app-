import React, { useState } from 'react';
import { X, Save, UserPlus, Info } from 'lucide-react';
import './AgentPersonalizer.css';

interface AgentPersonalizerProps {
  onClose: () => void;
  onSave: (agent: any) => void;
}

export default function AgentPersonalizer({ onClose, onSave }: AgentPersonalizerProps) {
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [description, setDescription] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('');

  const handleSave = () => {
    if (!name || !role) return;
    
    const newAgent = {
      id: `custom-${Date.now()}`,
      name,
      role,
      description,
      systemPrompt,
      icon: UserPlus,
      color: '#ff0033',
      isCustom: true
    };
    
    onSave(newAgent);
    onClose();
  };

  return (
    <div className="personalizer-overlay">
      <div className="personalizer-modal">
        <div className="modal-header">
          <div className="header-title">
            <UserPlus size={20} className="accent-icon" />
            <h2>Personalize Agent</h2>
          </div>
          <button className="close-btn" onClick={onClose}><X size={20} /></button>
        </div>

        <div className="modal-body">
          <div className="input-group">
            <label>Agent Name</label>
            <input 
              type="text" 
              placeholder="e.g. Mentor, Ghostwriter, Auditor" 
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="input-group">
            <label>Professional Role</label>
            <input 
              type="text" 
              placeholder="e.g. Senior Smart Contract Auditor" 
              value={role}
              onChange={(e) => setRole(e.target.value)}
            />
          </div>

          <div className="input-group">
            <label>Short Description</label>
            <input 
              type="text" 
              placeholder="Brief summary of expertise" 
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="input-group">
            <label>System Instructions (Behavior)</label>
            <textarea 
              placeholder="Tell the AI how to act, its tone, and specific constraints..." 
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
            />
            <div className="input-hint">
              <Info size={12} /> Instructions are sent as the system prompt to the selected AI engine.
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button className="cancel-btn" onClick={onClose}>Cancel</button>
          <button className="save-btn" onClick={handleSend => handleSave()}>
            <Save size={16} /> Save Agent
          </button>
        </div>
      </div>
    </div>
  );
}
