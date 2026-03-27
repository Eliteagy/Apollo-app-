import React, { useState } from 'react';
import { 
  Code, PenTool, TrendingUp, Paintbrush, Briefcase, 
  Search, Server, Shield, Globe, Languages, 
  DollarSign, Scale, Users, Phone, MessageSquare, 
  CheckCircle, Play, Calendar, Video, FileText,
  Filter, Sparkles, Brain, Cpu, Terminal, Database, Zap, BarChart, HardDrive, 
  Layers, Plus
} from 'lucide-react';
import './AgentsView.css';

interface Agent {
  id: string;
  name: string;
  role: string;
  description: string;
  icon: React.ElementType;
  color: string;
  preferredEngine?: string;
}

const baseAgents: Agent[] = [
  { id: 'elite-0', name: 'NVIDIA Qwen Elite', role: 'Qwen 3.5 397b', description: 'Massive-scale reasoning with integrated thinking.', icon: Zap, color: '#76b900', preferredEngine: 'NVIDIA Qwen' },
  { id: 'elite-gemma', name: 'Gemma 3 Elite', role: 'Gemma 3 27b IT', description: 'Ultra-fast instructions and creative high-fidelity responses.', icon: Globe, color: '#4285F4', preferredEngine: 'NVIDIA Gemma' },
  { id: 'elite-1', name: 'Deep Researcher', role: 'Gemini 2.0 Pro', description: 'Deep iterative reasoning and academic search.', icon: Brain, color: '#ff0033' },
  { id: 'elite-2', name: 'Media Alchemist', role: 'Sora / Flux 1.1', description: 'Next-gen video and ultra-realistic image gen.', icon: Sparkles, color: '#ff0033' },
  { id: 'elite-3', name: 'Elite Coder', role: 'Claude 3.7 Sonnet', description: 'The absolute pinnacle of software engineering.', icon: Code, color: '#ff0033' },
  { id: '1', name: 'Architect', role: 'Systems Designer', description: 'Scalable infrastructure & database modeling.', icon: Server, color: '#ff0033' },
  { id: '3', name: 'Copywriter', role: 'Gemini 2.0 Flash', description: 'Instant, creative high-conversion copy.', icon: PenTool, color: '#ff0033' },
  { id: '4', name: 'Analyst', role: 'Data Insights', description: 'BI, metrics analysis and growth forecasting.', icon: TrendingUp, color: '#ff0033' },
  { id: '5', name: 'Designer', role: 'UI/UX Expert', description: 'Visual identity and user experience.', icon: Paintbrush, color: '#ff0033' },
  { id: '8', name: 'DevOps', role: 'Cloud Infrastructure', description: 'CI/CD pipelines, Docker & AWS.', icon: Play, color: '#ff0033' },
  { id: '9', name: 'Security', role: 'Cybersecurity', description: 'Vulnerability scanning & compliance.', icon: Shield, color: '#ff0033' },
  { id: '12', name: 'Finance', role: 'Oracle-01', description: 'Predictive budgeting & investment strategy.', icon: DollarSign, color: '#ff0033' },
];

const PRO_ROLES = [
  'Claude 3.5 Sonnet', 'Claude 3 Opus', 'Claude 3 Haiku',
  'Gemini 1.5 Pro', 'Gemini 1.5 Flash', 'Gemini 1.0 Pro',
  'GPT-4o (Omni)', 'GPT-4o-mini (Extreme Speed)', 'GPT-4 Turbo', 'GPT-3.5 Turbo',
  'Sora Video Alchemist', 'Flux 1.1 Artist', 'Quant-01 Trader', 'Bio-Neural Hacker', 
  'Smart Contract Auditor', 'Growth Lead', 'Blockchain Architect', 'OSINT Investigator', 
  'Cryptographer', 'Game Theorist'
];

const ICONS = [Code, Server, PenTool, TrendingUp, Paintbrush, Briefcase, Search, Play, Shield, Globe, Languages, DollarSign, Scale, Users, Phone, MessageSquare, Video, CheckCircle, FileText, Calendar];

const proAgents: Agent[] = PRO_ROLES.map((role, idx) => ({
  id: `pro-${idx}`,
  name: role.split(' ')[0],
  role: role,
  description: `Advanced expert specialized in ${role.toLowerCase()} operations and high-stakes strategy.`,
  icon: ICONS[idx % ICONS.length],
  color: '#ff0033'
}));

const allAgents = [...baseAgents, ...proAgents];

interface AgentsViewProps {
  isCensored: boolean;
  onCreateClick?: () => void;
  onConnect?: (agent: string, engine: string) => void;
}

export default function AgentsView({ isCensored, onCreateClick, onConnect }: AgentsViewProps) {
  const [customAgents] = useState<Agent[]>(() => {
    const saved = localStorage.getItem('apollo-custom-agents');
    return saved ? JSON.parse(saved) : [];
  });

  const displayedAgents = isCensored ? allAgents.slice(0, 20) : [...customAgents, ...allAgents];

  // Generate an array of 15 particles for the background loop effect
  const particles = Array.from({ length: 15 });

  return (
    <div className={`agents-view ${!isCensored ? 'uncensored-mode' : ''}`}>
      {/* Floating background particles */}
      <div className="floating-particles">
        {particles.map((_, i) => (
          <div key={i} className="particle" style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 5}s`,
            animationDuration: `${10 + Math.random() * 20}s`
          }}></div>
        ))}
      </div>

      <div className="agents-header">
        <h1>Intelligence Hub</h1>
        <p>Select a specialized agent to assist you.</p>
      </div>
      
      <div className="agents-grid">
        {!isCensored && (
          <div className="agent-card create-card" onClick={onCreateClick}>
            <div className="agent-icon-wrapper">
              <Plus size={24} className="accent-red" />
            </div>
            <div className="agent-info">
              <h3>Create New</h3>
              <p className="agent-role">Custom Agent</p>
              <p className="agent-desc">Define name, role and behavior</p>
            </div>
          </div>
        )}
        {displayedAgents.map((agent) => {
          const [engine, setEngine] = useState(agent.preferredEngine || 'Claude 3.5');
          const engines = ['Claude 3.5', 'GPT-4o', 'Gemini 1.5', 'Ollama', 'NVIDIA Qwen', 'NVIDIA Gemma'];
          
          const cycleEngine = (e: React.MouseEvent) => {
            e.stopPropagation();
            const nextIdx = (engines.indexOf(engine) + 1) % engines.length;
            const newEngine = engines[nextIdx];
            setEngine(newEngine);
            if (onConnect) onConnect(agent.name, newEngine);
          };

          const handleCardClick = () => {
             if (onConnect) onConnect(agent.name, engine);
          };

          return (
            <div key={agent.id} className="agent-card" onClick={handleCardClick}>
              <div className="agent-icon-wrapper" style={{ backgroundColor: `${agent.color}20`, color: agent.color, borderColor: `${agent.color}40` }}>
                <agent.icon size={24} />
              </div>
              <div className="agent-info">
                <h3>{agent.name}</h3>
                <span className="agent-role">{agent.role}</span>
                <p>{agent.description}</p>
              </div>
              <button className="agent-connect-btn" onClick={cycleEngine}>
                {engine}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
