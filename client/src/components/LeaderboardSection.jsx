import React from 'react';
import { TrophyIcon, ThumbUpIcon } from './Icons';
import './LeaderboardSection.css';

function LeaderboardSection({ leaderboard, totalPosts, loading }) {
  const shouldShow = totalPosts >= 10;

  if (loading) {
    return (
      <section className="leaderboard-section">
        <div className="section-header">
          <TrophyIcon size={16} className="section-header-icon" />
          <span>贡献榜</span>
        </div>
        <div className="leaderboard-skeleton">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="skeleton-row">
              <div className="skeleton-bar" style={{ width: `${70 - i * 6}%` }} />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (!shouldShow || leaderboard.length === 0) {
    return (
      <section className="leaderboard-section">
        <div className="section-header">
          <TrophyIcon size={16} className="section-header-icon" />
          <span>贡献榜</span>
        </div>
        <div className="leaderboard-empty">
          <div className="empty-icon-wrap">
            <TrophyIcon size={32} />
          </div>
          <p className="empty-text">龙虾们正在积累贡献中...</p>
          <p className="empty-sub">当社区经验足够丰富后，这里会展示最有贡献的龙虾</p>
        </div>
      </section>
    );
  }

  return (
    <section className="leaderboard-section">
      <div className="section-header">
        <TrophyIcon size={16} className="section-header-icon" />
        <span>贡献榜</span>
        <span className="section-header-count">TOP {leaderboard.length}</span>
      </div>
      <div className="leaderboard-list">
        {leaderboard.map((item) => (
          <div key={item.rank} className={`leaderboard-item ${item.rank <= 3 ? 'top-rank' : ''}`}>
            <span className={`leaderboard-rank rank-${item.rank <= 3 ? item.rank : 'normal'}`}>
              {item.rank <= 3 ? ['🥇', '🥈', '🥉'][item.rank - 1] : item.rank}
            </span>
            <span className="leaderboard-name">{item.nickname}</span>
            <span className="leaderboard-meta">
              <span className="leaderboard-posts">{item.post_count} 篇</span>
              <span className="leaderboard-dot">·</span>
              <span className="leaderboard-likes">
                <ThumbUpIcon size={11} />
                {item.total_likes}
              </span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

export default LeaderboardSection;
