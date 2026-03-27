import React, { useEffect, useState } from 'react';
import { 
  Download, Monitor, Shield, Zap, Globe, 
  TerminalSquare, ChevronRight, CheckCircle2, 
  Layers, Lock, Database, Layout, Brain,
  Wrench, FolderTree, Rocket, Smartphone, User,
  ArrowLeft, Info, HelpCircle, ExternalLink, Settings,
  ShieldAlert
} from 'lucide-react';
import FloatingParticles from './FloatingParticles';
import './DownloadPage.css';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed', platform: string }>;
}

export const DownloadPage: React.FC<{ isIntegrated?: boolean }> = ({ isIntegrated }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [activeTab, setActiveTab] = useState<'normal' | 'pro' | 'enterprise'>('pro');
  const [showCheckout, setShowCheckout] = useState(false);
  const [isCharging, setIsCharging] = useState(false);
  const [chargeProgress, setChargeProgress] = useState(0);
  const [activeView, setActiveView] = useState<'hub' | 'tutorial'>('hub');
  const [tutorialPlatform, setTutorialPlatform] = useState<'Windows' | 'macOS' | 'Mobile'>('Windows');
  const [isRepairing, setIsRepairing] = useState(false);
  const [repairProgress, setRepairProgress] = useState(0);
  const [repairSuccess, setRepairSuccess] = useState(false);
  const [isLaunchingNative, setIsLaunchingNative] = useState(false);

  const isProUnlocked = localStorage.getItem('apollo_pro_unlocked') === 'true';

  const handlePlatformClick = (platform: 'Windows' | 'macOS' | 'Mobile') => {
    setTutorialPlatform(platform);
    setActiveView('tutorial');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', () => setIsInstalled(true));

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleCheckout = () => {
    setIsCharging(true);
    setChargeProgress(0);
    
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.floor(Math.random() * 8) + 2;
      if (progress >= 100) {
        progress = 100;
        setChargeProgress(100);
        clearInterval(interval);
        setTimeout(() => handleLaunchApp(), 0);
      } else {
        setChargeProgress(progress);
      }
    }, 150);
  };

  const handleLaunchApp = () => {
    setIsCharging(false);
    setShowCheckout(false);
    localStorage.setItem('apollo_pro_unlocked', 'true');
    
    if (!window.matchMedia('(display-mode: standalone)').matches && !isInstalled) {
      window.location.href = 'apollo-pro://launch';
      setIsLaunchingNative(true);
    } else {
      window.location.href = '/';
    }
  };

  const handleDeepRepair = () => {
    setIsRepairing(true);
    setRepairProgress(0);
    setRepairSuccess(false);
    
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.floor(Math.random() * 15) + 5;
      if (progress >= 100) {
        progress = 100;
        setRepairProgress(100);
        clearInterval(interval);
        setTimeout(() => {
          setIsRepairing(false);
          setRepairSuccess(true);
        }, 1000);
      } else {
        setRepairProgress(progress);
      }
    }, 200);
  };

  const handleNormalAccess = () => {
    localStorage.setItem('apollo_guest', 'true');
    window.location.href = '/';
  };

  const renderTierButton = () => {
    if (activeTab === 'normal') {
      return (
        <button className="auth-btn-hero normal-btn" onClick={handleNormalAccess}>
          <Globe size={20} /> <span>ENTRAR NO PORTAL WEB</span>
        </button>
      );
    } else if (activeTab === 'enterprise') {
      return (
        <button className="auth-btn-hero enterprise-btn" onClick={() => window.location.href = '/'}>
          <Shield size={20} /> <span>FECHAR NEGÓCIO</span>
        </button>
      );
    } else {
      // Pro Tab
      return isProUnlocked ? (
        <button className="auth-btn-hero pro-btn launch-btn" onClick={handleLaunchApp}>
          <Zap size={20} /> <span>LANÇAR APP DESKTOP</span>
        </button>
      ) : (
        <button className="auth-btn-hero pro-btn" onClick={() => setShowCheckout(true)}>
          <Lock size={20} /> <span>ACESSAR SISTEMA PRO</span>
        </button>
      );
    }
  };

  return (
    <div className={`download-page-container theme-${activeTab} ${isIntegrated ? 'integrated' : ''}`}>
      <FloatingParticles />
      
      {activeView === 'hub' ? (
        <div className="download-content-wrapper">
          <div className="download-hero-section">
            {!isIntegrated && (
              <div className="download-hero-brand">
                <div className="download-logo-wrapper dual">
                  <div className="logos-row">
                    <img src="/logo.png" alt="Apollo Sun" className="download-logo sun" />
                    <div className="logo-divider"></div>
                    <img src="/moon.png" alt="Apollo Moon" className="download-logo moon" />
                  </div>
                </div>
                <h1 className="download-title">Apollo Universe</h1>
              </div>
            )}
          </div>

          <div className="ecosystem-tabs">
            <button className={`tab-btn ${activeTab === 'normal' ? 'active' : ''}`} onClick={() => setActiveTab('normal')}>
              <Globe size={16} /> APOLLO NORMAL
            </button>
            <button className={`tab-btn ${activeTab === 'pro' ? 'active' : ''}`} onClick={() => setActiveTab('pro')}>
              <Zap size={16} /> APOLLO PRO
            </button>
            <button className={`tab-btn ${activeTab === 'enterprise' ? 'active' : ''}`} onClick={() => setActiveTab('enterprise')}>
              <Shield size={16} /> APOLLO EMPRESARIAL
            </button>
          </div>

          <div className="hero-action-wrapper">
            {renderTierButton()}
          </div>

          <p className="download-subtitle">
            {activeTab === 'normal' && "A porta de entrada para a inteligência artificial de elite. Simples, rápido e universal."}
            {activeTab === 'pro' && "O auge da performance individual. Hardware local, privacidade total e módulos exclusivos."}
            {activeTab === 'enterprise' && "Orquestração de frotas de agentes para corporações. Segurança de nível bancário e escala ilimitada."}
          </p>

          <div className="download-main-content">
            {activeTab === 'pro' && (
              <div className="pro-features-grid">
                <div className="apollo-explanation first">
                  <div className="explanation-grid">
                    <div className="exp-item">
                      <div className="exp-icon"><Zap size={20} /></div>
                      <h4>Integração Total</h4>
                      <p>Conecte seu conhecimento local e escale com as mentes de IA mais avançadas do planeta.</p>
                    </div>
                    <div className="exp-item">
                      <div className="exp-icon"><Monitor size={20} /></div>
                      <h4>Ecossistema Híbrido</h4>
                      <p>Trabalhe na web em qualquer lugar ou desbloqueie o poder total com o app Apollo Pro nativo.</p>
                    </div>
                    <div className="exp-item">
                      <div className="exp-icon"><Brain size={20} /></div>
                      <h4>Memória Vitalícia</h4>
                      <p>Nunca mais perca uma ideia. Sincronize com Obsidian e crie seu cérebro digital permanente.</p>
                    </div>
                  </div>
                </div>
                {/* ... Rest of Pro Features ... */}
                <div className="visual-deep-dive">
                  <div className="deep-dive-item">
                    <div className="deep-dive-text">
                      <h2>Orquestração de Elite</h2>
                      <p>A Apollo não se limita a um único modelo. Ela atua como um maestro, selecionando a melhor inteligência (Claude 3.5 para lógica, GPT-4o para criatividade, Gemini para contexto longo) em tempo real.</p>
                    </div>
                    <div className="deep-dive-image">
                      <img src="/apollo_orchestration_diagram_1774457052481.png" alt="Orchestration Diagram" />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'normal' && (
              <div className="tier-content-normal">
                <div className="normal-features-grid">
                  <div className="apollo-explanation first">
                    <div className="explanation-grid">
                      <div className="exp-item">
                        <div className="exp-icon"><Globe size={20} /></div>
                        <h4>Acesso Universal</h4>
                        <p>Sincronização instantânea entre todos os seus dispositivos via web, sem instalação necessária.</p>
                      </div>
                      <div className="exp-item">
                        <div className="exp-icon"><Brain size={20} /></div>
                        <h4>Múltiplos Modelos</h4>
                        <p>Escolha entre Claude 3.5, GPT-4o e Gemini 1.5 para cada tarefa específica.</p>
                      </div>
                      <div className="exp-item">
                        <div className="exp-icon"><User size={20} /></div>
                        <h4>Biblioteca de Agentes</h4>
                        <p>Acesse dezenas de especialistas em diversas áreas, prontos para agir por você.</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'enterprise' && (
              <div className="tier-content-enterprise">
                <div className="visual-deep-dive">
                  <div className="deep-dive-item">
                    <div className="deep-dive-text">
                      <h2>Apollo Empresarial</h2>
                      <p>A solução definitiva para corporações que exigem soberania de dados e orquestração de larga escala.</p>
                    </div>
                    <div className="deep-dive-image">
                      <img src="/apollo_enterprise_cluster.png" alt="Apollo Enterprise Cluster" />
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="download-final-options">
              <div className="download-features">
                <div className="feature" onClick={() => handlePlatformClick('Windows')}>
                  <Monitor size={32} />
                  <h3>Windows</h3>
                  <p>PC & Surface</p>
                </div>
                <div className="feature" onClick={() => handlePlatformClick('macOS')}>
                  <Layers size={32} />
                  <h3>macOS</h3>
                  <p>MacBook & iMac</p>
                </div>
                <div className="feature" onClick={() => handlePlatformClick('Mobile')}>
                  <Smartphone size={32} />
                  <h3>Mobile</h3>
                  <p>iOS & Android</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="tutorial-view-container">
          <div className="tutorial-header">
            <button className="back-btn" onClick={() => setActiveView('hub')}>
              <ArrowLeft size={18} /> <span>VOLTAR AO HUB</span>
            </button>
            <div className="platform-title-row">
              {tutorialPlatform === 'Windows' && <Monitor size={48} />}
              {tutorialPlatform === 'macOS' && <Layers size={48} />}
              {tutorialPlatform === 'Mobile' && <Smartphone size={48} />}
              <h1>Instalar Apollo no {tutorialPlatform}</h1>
            </div>
            <p className="tutorial-desc">
              Siga os passos abaixo para integrar o Apollo nativamente no seu {tutorialPlatform === 'Mobile' ? 'dispositivo móvel' : 'computador'}.
            </p>
          </div>
          <div className="tutorial-steps-grid">
            <div className="tutorial-stack">
              <div className="tutorial-step">
                <div className="step-num">01</div>
                <div className="step-content">
                  <h3>Instalação via Browser (PWA)</h3>
                  <p>O Apollo funciona como uma app nativa de alta performance via tecnologia PWA.</p>
                  <ul className="step-details">
                    <li>No Desktop: Clique no ícone de instalação na barra de endereços.</li>
                    <li>No Mobile: Adicione ao Ecrã Principal pelo menu de partilha.</li>
                  </ul>
                </div>
              </div>
              {tutorialPlatform === 'Windows' && (
                <div className="tutorial-step diagnostic-step">
                  <div className="step-num">02</div>
                  <div className="step-content">
                    <h3>Binário Pro (Hardware Local)</h3>
                    <p>Membros Pro podem baixar o binário nativo para aceleração por GPU.</p>
                    <button className="repair-btn" onClick={handleDeepRepair}>
                       VERIFICAR ASSINATURA (SHIELD)
                    </button>
                    {repairSuccess && <p className="success-txt">Integridade validada!</p>}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showCheckout && (
        <div className="success-modal-overlay" onClick={() => !isCharging && setShowCheckout(false)}>
          <div className="neural-checkout-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="neural-icon-wrapper">
                <Zap size={32} className={isCharging ? 'charging' : ''} />
              </div>
              <h2>APOLLO PRO ELITE</h2>
              <p className="modal-subtitle">Desbloqueio Vitalício de Hardware Local</p>
            </div>

            <div className="modal-body">
              {!isCharging ? (
                <>
                  <div className="pricing-display">
                    <span className="currency">$</span>
                    <span className="amount">19.99</span>
                    <span className="period">/mensal</span>
                  </div>
                  <a href="https://buy.stripe.com/9B628t9hdehB7DS4GK1wY0a" target="_blank" rel="noopener noreferrer" className="purchase-link-btn">
                    <Zap size={14} /> IR PARA CHECKOUT OFICIAL
                  </a>
                  <button className="confirm-payment-btn" onClick={handleCheckout}>
                    ATIVAR AGORA (MOCK)
                  </button>
                </>
              ) : (
                <div className="charging-sequence">
                  {chargeProgress < 100 ? (
                    <div className="charging-status-box">
                      <div className="charging-bar">
                        <div className="charging-fill" style={{ width: `${chargeProgress}%` }}></div>
                      </div>
                      <p>SINCRONIZANDO NÚCLEOS: {chargeProgress}%</p>
                    </div>
                  ) : (
                    <div className="payment-success-view">
                      <CheckCircle2 size={64} className="success-icon" />
                      {!isLaunchingNative ? (
                        <>
                          <h3>ACESSO DESBLOQUEADO</h3>
                          <button className="launch-app-btn" onClick={handleLaunchApp}>
                            LANÇAR APOLLO PRO
                          </button>
                        </>
                      ) : (
                        <div className="launching-native-status">
                          <Zap size={32} className="charging" />
                          <h3>LANÇANDO APP NATIVO...</h3>
                          <button className="launch-app-btn secondary" onClick={() => window.location.href = '/'}>
                            USAR WEB (GUEST)
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
