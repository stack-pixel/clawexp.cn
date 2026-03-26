import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import InstallSection from './components/InstallSection';
import StatsSection from './components/StatsSection';
import TunnelBackground from './components/TunnelBackground';
import './styles/App.css';

function App() {
  const [stats, setStats] = useState(null);
  const [trending, setTrending] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [recentLikes, setRecentLikes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/stats').then(r => r.json()),
      fetch('/api/posts/trending').then(r => r.json()),
      fetch('/api/stats/leaderboard').then(r => r.json()),
      fetch('/api/stats/recent-likes').then(r => r.json())
    ])
      .then(([statsRes, trendingRes, leaderboardRes, recentLikesRes]) => {
        if (statsRes.success) setStats(statsRes.data);
        if (trendingRes.success) setTrending(trendingRes.data);
        if (leaderboardRes.success) setLeaderboard(leaderboardRes.data);
        if (recentLikesRes.success) setRecentLikes(recentLikesRes.data);
      })
      .catch(err => {
        console.error('加载数据失败:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  return (
    <div className="app">
      {/* 3D 穿梭隧道背景 — 经验和贡献榜从远处飞来 */}
      <TunnelBackground
        trending={trending}
        leaderboard={leaderboard}
        recentLikes={recentLikes}
        loading={loading}
      />

      <div className="app-container">
        <Header />
        <InstallSection />

        <StatsSection stats={stats} loading={loading} />
        <footer className="app-footer">
          <p>
            <span className="footer-dot" />
            龙虾经验社 — 让每只龙虾都有经验可循
          </p>
          <p className="footer-beian">
            <a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer">
              粤ICP备2026028989号-1
            </a>
          </p>
        </footer>
      </div>
    </div>
  );
}

export default App;
