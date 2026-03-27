import { useState, useEffect } from 'react'
import Sidebar from './components/Sidebar'
import SecondarySidebar from './components/SecondarySidebar'
import MainArea from './components/MainArea'
import { InstallPWA } from './components/InstallPWA'
import { DownloadPage } from './components/DownloadPage'
import FloatingParticles from './components/FloatingParticles'
import { LoginPage } from './components/LoginPage'
import { isElectron } from './hooks/useEnvironment'
import SplashScreen from './components/SplashScreen'

export default function App() {
  const [currentView, setCurrentView] = useState('Chat');
  const [isCensored, setIsCensored] = useState(!isElectron());
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [currentPath, setCurrentPath] = useState(window.location.pathname);
  const [isSecondarySidebarVisible, setIsSecondarySidebarVisible] = useState(true);
  const [showSplash, setShowSplash] = useState(true);

  const toggleSecondarySidebar = () => {
    setIsSecondarySidebarVisible(!isSecondarySidebarVisible);
  };

  useEffect(() => {
    const splashTimer = setTimeout(() => {
      setShowSplash(false);
    }, 3500); // 3.5s total (including fade out)
    return () => clearTimeout(splashTimer);
  }, []);

  useEffect(() => {
    const isGuest = localStorage.getItem('apollo_guest') === 'true';
    const isProUnlocked = localStorage.getItem('apollo_pro_unlocked') === 'true';
    const storedEmail = localStorage.getItem('apollo-email');
    const storedPass = localStorage.getItem('apollo-password');

    if (isProUnlocked) {
      setIsLoggedIn(true);
      setUserEmail('pro@apollo.ai');
      setIsCensored(false);
    } else if (isGuest) {
      setIsLoggedIn(true);
      setUserEmail('guest@apollo.ai');
      localStorage.removeItem('apollo_guest');
    } else if (storedEmail && storedPass) {
      // Auto-login se as credenciais Elite estiverem salvas
      if (storedEmail === 'guigoldlucas@gmail.com' && storedPass === 'TheElite2025') {
        setIsLoggedIn(true);
        setUserEmail(storedEmail);
        setIsCensored(false);
      } else {
        // Para outros usuários salvos
        setIsLoggedIn(true);
        setUserEmail(storedEmail);
      }
    }
  }, []);

  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentPath(window.location.pathname);
    };

    window.addEventListener('popstate', handleLocationChange);
    return () => window.removeEventListener('popstate', handleLocationChange);
  }, []);

  const handleLogout = () => {
    setIsLoggedIn(false);
    setUserEmail('');
    localStorage.removeItem('apollo_guest');
    localStorage.removeItem('apollo_pro_unlocked');
    
    // Se o usuário não marcou "Lembrar-me", removemos as credenciais
    if (localStorage.getItem('remember-me') !== 'true') {
      localStorage.removeItem('apollo-email');
      localStorage.removeItem('apollo-password');
    }
    
    window.location.href = '/';
  };

  if (showSplash) {
    return <SplashScreen />;
  }

  // No desktop, sempre mostramos o login primeiro se não estiver logado
  if (isElectron() && !isLoggedIn) {
    return <LoginPage onLoginSuccess={(email) => {
      setIsLoggedIn(true);
      setUserEmail(email);
      if (email === 'guigoldlucas@gmail.com') {
        setIsCensored(false);
      }
    }} />;
  }

  // Se estiver na web e em rotas de hub/download, mostra o Universe Hub
  if (!isLoggedIn && (currentPath === '/' || currentPath === '/hub' || currentPath === '/pagina-oficial' || currentPath === '/download' || currentPath === '/baixar')) {
    return <DownloadPage />;
  }

  if (!isLoggedIn) {
    return <LoginPage onLoginSuccess={(email) => {
      setIsLoggedIn(true);
      setUserEmail(email);
      if (email === 'guigoldlucas@gmail.com') {
        setIsCensored(false);
      }
    }} />;
  }

  // Dashboard logic
  
  // Enforce Native Exclusivity: Pro users on browser are blocked from the dashboard
  if (!isElectron() && localStorage.getItem('apollo_pro_unlocked') === 'true') {
    return (
      <div className="native-exclusive-block">
        <FloatingParticles />
        <div className="block-content">
          <div className="block-icon">
            <img src="/pwa-512x512.png" alt="Apollo Pro" className="rotating-logo" />
          </div>
          <h1>APOLLO PRO ATIVO</h1>
          <p>Esta conta possui acesso à **Inteligência Sem Censura**. Para sua segurança e performance máxima, a interface Pro só está disponível no App Desktop.</p>
          <div className="block-actions">
            <button className="launch-btn" onClick={() => window.location.href = 'apollo-pro://launch'}>
              ABRIR NO DESKTOP
            </button>
            <button className="logout-link" onClick={handleLogout}>Sair da conta</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`app-container ${isCensored ? 'theme-sun' : 'theme-moon'}`}>
      <FloatingParticles />
      <Sidebar 
        currentView={currentView} 
        setCurrentView={setCurrentView} 
        isCensored={isCensored} 
        toggleSecondarySidebar={toggleSecondarySidebar}
        isSecondarySidebarVisible={isSecondarySidebarVisible}
        onLogout={handleLogout}
        userEmail={userEmail}
      />
      <SecondarySidebar isVisible={isSecondarySidebarVisible} />
      <MainArea 
        currentView={currentView} 
        isCensored={isCensored} 
        setIsCensored={setIsCensored} 
        userEmail={userEmail}
      />
      <InstallPWA />
    </div>
  )
}
