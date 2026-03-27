import React from 'react';
import './SplashScreen.css';

const SplashScreen: React.FC = () => {
  return (
    <div className="splash-screen">
      <div className="splash-content">
        <div className="splash-logos-row">
          <img src="/logo.png" alt="Apollo Sun" className="splash-logo sun" />
          <img src="/golf_silhouette.png" alt="Golf Silhouette" className="splash-logo golfer" />
          <img src="/moon.png" alt="Apollo Moon" className="splash-logo moon" />
        </div>
        <div className="splash-text-stack">
          <h1 className="splash-title">Apollo Universe</h1>
          <span className="agency-text">By The Elite Agency</span>
        </div>
        <div className="splash-loader">
          <div className="loader-fill"></div>
        </div>
      </div>
    </div>
  );
};

export default SplashScreen;
