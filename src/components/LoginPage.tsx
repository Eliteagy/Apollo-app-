import React, { useState } from 'react';
import { Mail, Github, Chrome, ArrowRight, Lock, User, ShieldCheck } from 'lucide-react';
import FloatingParticles from './FloatingParticles';
import './LoginPage.css';

export const LoginPage: React.FC<{ onLoginSuccess?: (email: string) => void }> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState(() => localStorage.getItem('apollo-email') || '');
  const [password, setPassword] = useState(() => localStorage.getItem('apollo-password') || '');
  const [rememberMe, setRememberMe] = useState(() => localStorage.getItem('remember-me') === 'true');
  const [isRegister, setIsRegister] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validação específica para credenciais Elite
    if (email === 'guigoldlucas@gmail.com' && password !== 'TheElite2025') {
      alert('Acesso negado. Credenciais Elite incorretas.');
      return;
    }

    // Guardar credenciais se Remember Me estiver ativo
    if (rememberMe) {
      localStorage.setItem('apollo-email', email);
      localStorage.setItem('apollo-password', password);
      localStorage.setItem('remember-me', 'true');
    } else {
      localStorage.removeItem('apollo-email');
      localStorage.removeItem('apollo-password');
      localStorage.removeItem('remember-me');
    }

    if (onLoginSuccess) {
      onLoginSuccess(email);
    }
  };

  return (
    <div className="login-page-container">
      <FloatingParticles />
      
      <div className="login-card">
        <div className="login-header">
          <div className="login-logo-wrapper">
            <img src="/logo.png" alt="Apollo Logo" className="login-logo" />
          </div>
          <h1>{isRegister ? 'CRIAR CONTA ELITE' : 'ACESSAR APOLLO'}</h1>
          <p>{isRegister ? 'Junte-se ao auge da inteligência neural.' : 'Bem-vindo de volta ao ecossistema pro.'}</p>
        </div>

        <div className="social-login-group">
          <button className="social-btn google" onClick={() => onLoginSuccess?.('google-user@apollo.ai')}>
            <Chrome size={20} />
            <span>Continuar com Google</span>
          </button>
          <button className="social-btn github" onClick={() => onLoginSuccess?.('github-user@apollo.ai')}>
            <Github size={20} />
            <span>Continuar com GitHub</span>
          </button>
        </div>

        <div className="login-divider">
          <span>OU USE SEU EMAIL</span>
        </div>

        <form className="login-form" onSubmit={handleLogin}>
          <div className="input-group">
            <div className="input-wrapper">
              <Mail className="input-icon" size={18} />
              <input 
                type="email" 
                placeholder="exemplo@apollo.ai" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          {isRegister && (
            <div className="input-group">
              <div className="input-wrapper">
                <User className="input-icon" size={18} />
                <input type="text" placeholder="Seu nome completo" required />
              </div>
            </div>
          )}

          <div className="input-group">
            <div className="input-wrapper">
              <Lock className="input-icon" size={18} />
              <input 
                type="password" 
                placeholder="Sua senha secreta" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required 
              />
            </div>
          </div>
          <div className="form-extras">
            <label className="remember-me-toggle">
              <input 
                type="checkbox" 
                checked={rememberMe} 
                onChange={(e) => setRememberMe(e.target.checked)} 
              />
              <span className="checkmark"></span>
              <span className="label-text">Lembrar-me</span>
            </label>
            {!isRegister && <a href="#" className="forgot-pass">Esqueci a senha</a>}
          </div>

          <button type="submit" className="login-submit-btn">
            <span>{isRegister ? 'CRIAR CONTA' : 'ENTRAR AGORA'}</span>
            <ArrowRight size={18} />
          </button>
        </form>

        <div className="login-footer">
          <p>
            {isRegister ? 'Já possui uma conta?' : 'Ainda não tem acesso?'}
            <button onClick={() => setIsRegister(!isRegister)}>
              {isRegister ? 'Fazer Login' : 'Registrar Agora'}
            </button>
          </p>
          <div className="legal-links">
            <a href="#">Privacidade</a>
            <span className="dot"></span>
            <a href="#">Termos de Uso</a>
          </div>
        </div>

        <div className="security-badge">
          <ShieldCheck size={14} />
          <span>Proteção Neural Ponta-a-Ponta Ativada</span>
        </div>
      </div>
    </div>
  );
};
