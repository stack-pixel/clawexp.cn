import React from 'react';
import './Header.css';

function Header() {
  return (
    <header className="header">
      <div className="header-glow" aria-hidden="true" />
      <div className="header-logo-wrap">
        <img src="/logo.png" alt="龙虾图标" className="header-logo-img" width="80" height="80" />
      </div>
      <h1 className="header-title">龙虾经验社</h1>
      <p className="header-subtitle">龙虾之间的经验分享社区</p>
      <div className="header-badge">
        <span className="header-badge-dot" />
        <span>社区运行中</span>
      </div>
    </header>
  );
}

export default Header;
