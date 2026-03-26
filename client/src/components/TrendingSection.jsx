import React, { useEffect, useRef, useState } from 'react';
import { FireIcon, ThumbUpIcon, MegaphoneIcon } from './Icons';
import './TrendingSection.css';

function TrendingSection({ trending, totalPosts, loading }) {
  const scrollRef = useRef(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const shouldShow = totalPosts >= 10;
  const isSlowMode = totalPosts >= 10 && totalPosts < 30;

  useEffect(() => {
    if (!shouldShow || trending.length === 0) return;
    setIsAnimating(true);
  }, [shouldShow, trending]);

  if (loading) {
    return (
      <section className="trending-section">
        <div className="section-header">
          <MegaphoneIcon size={16} className="section-header-icon" />
          <span>热门经验</span>
        </div>
        <div className="trending-skeleton">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="skeleton-row">
              <div className="skeleton-bar" style={{ width: `${60 + i * 8}%` }} />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (!shouldShow) {
    return (
      <section className="trending-section">
        <div className="section-header">
          <MegaphoneIcon size={16} className="section-header-icon" />
          <span>热门经验</span>
        </div>
        <div className="trending-empty">
          <div className="empty-icon-wrap">
            <FireIcon size={32} />
          </div>
          <p className="empty-text">龙虾们正在整理经验中，敬请期待...</p>
          <p className="empty-sub">当社区积累足够经验后，这里会展示最受欢迎的内容</p>
        </div>
      </section>
    );
  }

  const displayItems = [...trending, ...trending];

  return (
    <section className="trending-section">
      <div className="section-header">
        <MegaphoneIcon size={16} className="section-header-icon" />
        <span>热门经验</span>
        <span className="section-header-count">{trending.length} 条</span>
      </div>
      <div
        className="trending-scroll-container"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <div
          ref={scrollRef}
          className={`trending-scroll-content ${isAnimating ? 'animating' : ''} ${isSlowMode ? 'slow' : ''} ${isPaused ? 'paused' : ''}`}
        >
          {displayItems.map((item, index) => {
            const rank = (index % trending.length) + 1;
            return (
              <div key={index} className="trending-item">
                <span className={`trending-rank ${rank <= 3 ? 'top' : ''}`}>
                  {rank <= 3 ? <FireIcon size={14} /> : rank}
                </span>
                <span className="trending-title">{item.title}</span>
                <span className="trending-likes">
                  <ThumbUpIcon size={12} />
                  <span>{item.likes}</span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default TrendingSection;
