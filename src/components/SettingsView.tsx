import React from 'react';
import { 
  User, Cpu, Palette, Shield, Globe, 
  Bell, Lock, Mail, CreditCard, HelpCircle,
  Sun, Moon, Check, RefreshCw
} from 'lucide-react';
import { useOllama } from '../hooks/useOllama';
import './SettingsView.css';

interface SettingsViewProps {
  isCensored: boolean;
  setIsCensored: (val: boolean) => void;
  userEmail?: string;
}

export default function SettingsView({ isCensored, setIsCensored, userEmail }: SettingsViewProps) {
  const { isOnline, models, currentModel, setCurrentModel, checkStatus } = useOllama();
  const [isEditing, setIsEditing] = React.useState(false);
  const [localName, setLocalName] = React.useState(userEmail === 'guigoldlucas@gmail.com' ? 'Proprietário Elite' : 'Apollo');
  const [localEmail, setLocalEmail] = React.useState(userEmail || 'admin@apollo.ai');
  const [nvidiaKey, setNvidiaKey] = React.useState(() => localStorage.getItem('nvidia-api-key') || '');

  const handleSave = () => {
    setIsEditing(false);
    localStorage.setItem('nvidia-api-key', nvidiaKey);
    // Simular sincronização com o banco de dados
    console.log('Sincronizando perfil Elite:', { localName, localEmail, nvidiaKey });
  };

  return (
    <div className={`settings-view ${!isCensored ? 'uncensored-mode' : ''}`}>
      <div className="settings-header">
        <h1>Global Configuration</h1>
        <p>Manage your account, AI preferences and system aesthetics.</p>
      </div>

      <div className="settings-grid">
        {/* Profile Section */}
        <div className="settings-card">
          <div className="card-header">
            <User size={20} className="gold-icon" />
            <h2>User Profile</h2>
          </div>
          <div className="card-content">
            <div className="profile-badge">
              <div className="avatar">{localEmail ? localEmail.substring(0, 2).toUpperCase() : 'EL'}</div>
              <div className="profile-info">
                {isEditing ? (
                  <>
                    <input 
                      className="edit-input name" 
                      value={localName} 
                      onChange={(e) => setLocalName(e.target.value)}
                      placeholder="Nome do Usuário"
                    />
                    <input 
                      className="edit-input email" 
                      value={localEmail} 
                      onChange={(e) => setLocalEmail(e.target.value)}
                      placeholder="Email de Acesso"
                    />
                  </>
                ) : (
                  <>
                    <span className="name">{localName}</span>
                    <span className="email">{localEmail}</span>
                  </>
                )}
              </div>
            </div>
            {isEditing ? (
              <button className="settings-btn primary" onClick={handleSave}>Confirm Changes</button>
            ) : (
              <button className="settings-btn secondary" onClick={() => setIsEditing(true)}>Edit Profile</button>
            )}
          </div>
        </div>

        {/* AI Engine Section */}
        <div className="settings-card">
          <div className="card-header">
            <Cpu size={20} className="gold-icon" />
            <h2>Intelligence Engine</h2>
            <RefreshCw 
              size={14} 
              className={`refresh-icon ${!isOnline ? 'offline' : ''}`} 
              onClick={checkStatus}
              style={{ marginLeft: 'auto', cursor: 'pointer' }}
            />
          </div>
          <div className="card-content">
            {isOnline ? (
              models.map(model => (
                <div 
                  key={model.name}
                  className={`setting-option ${currentModel === model.name ? 'active' : ''}`}
                  onClick={() => setCurrentModel(model.name)}
                >
                  <div className="option-label">
                    <span>{model.name}</span>
                    <p>{(model.size / (1024 * 1024 * 1024)).toFixed(2)} GB · {model.details.parameter_size}</p>
                  </div>
                  {currentModel === model.name && <Check size={16} className="gold-text" />}
                </div>
              ))
            ) : (
              <div className="setting-option offline">
                <div className="option-label">
                  <span>Ollama is not running</span>
                  <p>Start Ollama on localhost:11434 to see models.</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Model API Keys Section */}
        <div className="settings-card">
          <div className="card-header">
            <Lock size={20} className="gold-icon" />
            <h2>Model API Keys</h2>
          </div>
          <div className="card-content">
            <div className="key-input-group">
              <label>NVIDIA API KEY</label>
              <div className="password-input-wrapper">
                <input 
                  type="password" 
                  className="edit-input" 
                  value={nvidiaKey}
                  onChange={(e) => setNvidiaKey(e.target.value)}
                  placeholder="nvapi-..."
                />
              </div>
              <p className="tiny-muted">Required for Qwen 3.5 397b model.</p>
            </div>
          </div>
        </div>

        {/* Appearance Section */}
        <div className="settings-card">
          <div className="card-header">
            <Palette size={20} className="gold-icon" />
            <h2>System Aesthetics</h2>
          </div>
          <div className="card-content">
            <div className="theme-selector">
              <div 
                className={`theme-btn ${isCensored ? 'active' : ''}`}
                onClick={() => setIsCensored(true)}
              >
                <Sun size={18} />
                <span>Crimson Red</span>
              </div>
              <div 
                className={`theme-btn ${!isCensored ? 'active' : ''}`}
                onClick={() => setIsCensored(false)}
              >
                <Moon size={18} />
                <span>Apollo Pro</span>
              </div>
            </div>
            <div className="slider-group">
              <div className="slider-label">
                <span>Crimson Intensity</span>
                <span>85%</span>
              </div>
              <div className="gold-slider">
                <div className="slider-fill" style={{ width: '85%' }}></div>
              </div>
            </div>
          </div>
        </div>

        {/* Security Section */}
        <div className="settings-card">
          <div className="card-header">
            <Shield size={20} className="gold-icon" />
            <h2>Security & Privacy</h2>
          </div>
          <div className="card-content">
            <div className="setting-toggle">
              <span>Two-Factor Authentication</span>
              <div className="toggle"></div>
            </div>
            <div className="setting-toggle">
              <span>Biometric Login</span>
              <div className="toggle"></div>
            </div>
            <button className="settings-btn border">Update Password</button>
          </div>
        </div>

        {/* Integration Section */}
        <div className="settings-card full-width">
          <div className="card-header">
            <Globe size={20} className="gold-icon" />
            <h2>Third-Party Connections</h2>
          </div>
          <div className="integration-grid">
            <div className="integration-item">
              <div className="integration-logo obs">O</div>
              <div className="integration-text">
                <span>Obsidian</span>
                <p>Sync knowledge base</p>
              </div>
              <span className="status-label connect">Connect</span>
            </div>

            <div className="integration-item">
              <div className="integration-logo clo">C</div>
              <div className="integration-text">
                <span>Cloudinary</span>
                <p>Media storage</p>
              </div>
              <span className="status-label connect">Connect</span>
            </div>

            <div className="integration-item">
              <div className="integration-logo str">S</div>
              <div className="integration-text">
                <span>Stripe</span>
                <p>Payments platform</p>
              </div>
              <span className="status-label connect">Connect</span>
            </div>
          </div>
        </div>
      </div>

      <div className="settings-footer">
        <div className="footer-links">
          <span>Documentation</span>
          <span>Terms of Service</span>
          <span>Privacy Policy</span>
        </div>
        <span className="version">Apollo Platform v1.2.8 Platinum Edition</span>
      </div>
    </div>
  );
}
