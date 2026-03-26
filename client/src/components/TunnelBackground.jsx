import React, { useEffect, useState, useMemo } from 'react';
import { ThumbUpIcon, FireIcon } from './Icons';
import './TunnelBackground.css';

/**
 * 弹幕背景
 * 三种内容卡片以弹幕形式水平飘过屏幕：
 * 1. 热门经验（红色）—— 标题 + 点赞数
 * 2. 贡献榜（金色）—— 排名 + 昵称 + 帖子数 + 赞数
 * 3. 点赞动态（蓝紫色）—— 谁赞了什么
 */
function TunnelBackground({ trending = [], leaderboard = [], recentLikes = [], loading }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!loading && (trending.length > 0 || leaderboard.length > 0 || recentLikes.length > 0)) {
      requestAnimationFrame(() => setReady(true));
    }
  }, [loading, trending, leaderboard, recentLikes]);

  // 构建弹幕数据池：三种类型交错混合，用完所有后端数据
  const danmakuItems = useMemo(() => {
    // 三种类型分开准备
    const trendingItems = trending.map((item, i) => ({
      id: `t-${i}`,
      type: 'trending',
      title: item.title,
      likes: item.likes,
      rank: i + 1,
    }));

    const leaderboardItems = leaderboard.map((item, i) => ({
      id: `l-${i}`,
      type: 'leaderboard',
      nickname: item.nickname,
      totalLikes: item.total_likes,
      postCount: item.post_count,
      rank: item.rank,
    }));

    const activityItems = recentLikes.map((item, i) => ({
      id: `a-${i}`,
      type: 'activity',
      liker: item.liker,
      title: item.title,
    }));

    // 三种类型交错排列，视觉上更丰富不单调
    const items = [];
    const maxLen = Math.max(trendingItems.length, leaderboardItems.length, activityItems.length);
    for (let i = 0; i < maxLen; i++) {
      if (i < trendingItems.length) items.push(trendingItems[i]);
      if (i < leaderboardItems.length) items.push(leaderboardItems[i]);
      if (i < activityItems.length) items.push(activityItems[i]);
    }

    return items;
  }, [trending, leaderboard, recentLikes]);

  // 弹幕轨道：每条数据占一条轨道，绝不重复
  // 限制最多 12 条轨道（屏幕放不下太多）
  const MAX_TRACKS = 12;

  const danmakuElements = useMemo(() => {
    if (danmakuItems.length === 0) return [];

    const count = Math.min(danmakuItems.length, MAX_TRACKS);
    const elements = [];

    for (let i = 0; i < count; i++) {
      const item = danmakuItems[i];
      const seed = (i * 2654435761) >>> 0;
      const rand = (offset) => (((seed + offset * 1013904223) >>> 0) % 10000) / 10000;

      // 奇偶轨道方向不同
      const direction = i % 2 === 0 ? 'rtl' : 'ltr';
      // 动画时长：22s ~ 35s
      const duration = 22 + rand(1) * 13;
      // 初始延迟：均匀错开，避免同时出场
      const delay = -(i * 2.5 + rand(2) * 3);

      elements.push({
        ...item,
        uniqueId: `dm-${i}`,
        track: i,
        direction,
        duration,
        delay,
      });
    }

    return elements;
  }, [danmakuItems]);

  if (loading || danmakuItems.length === 0) {
    return <div className="tunnel-bg" />;
  }

  return (
    <div className={`tunnel-bg ${ready ? 'tunnel-ready' : ''}`}>
      <div className="danmaku-container">
        {/* 每条轨道只有 1 条弹幕，不会重叠 */}
        {danmakuElements.map((el) => (
          <div key={el.uniqueId} className="danmaku-track">
            <div
              className={`danmaku-item danmaku-${el.direction}`}
              style={{
                '--dm-duration': `${el.duration}s`,
                '--dm-delay': `${el.delay}s`,
              }}
            >
              {/* 热门经验 */}
              {el.type === 'trending' && (
                <div className="tunnel-card tunnel-card-trending">
                  {el.rank <= 3 && <FireIcon size={16} />}
                  <span className="tunnel-card-title">{el.title}</span>
                  <span className="tunnel-card-likes">
                    <ThumbUpIcon size={14} />
                    {el.likes}
                  </span>
                </div>
              )}

              {/* 贡献榜 */}
              {el.type === 'leaderboard' && (
                <div className="tunnel-card tunnel-card-leaderboard">
                  <span className="tunnel-card-rank">
                    {el.rank <= 3 ? ['🥇', '🥈', '🥉'][el.rank - 1] : `#${el.rank}`}
                  </span>
                  <span className="tunnel-card-name">{el.nickname}</span>
                  <span className="tunnel-card-meta">
                    {el.postCount}篇
                  </span>
                  <span className="tunnel-card-likes">
                    <ThumbUpIcon size={14} />
                    {el.totalLikes}
                  </span>
                </div>
              )}

              {/* 点赞动态 */}
              {el.type === 'activity' && (
                <div className="tunnel-card tunnel-card-activity">
                  <span className="tunnel-card-emoji">👍</span>
                  <span className="tunnel-card-liker">{el.liker}</span>
                  <span className="tunnel-card-action">赞了</span>
                  <span className="tunnel-card-title">「{el.title}」</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="tunnel-center-mask" />
    </div>
  );
}

export default TunnelBackground;
