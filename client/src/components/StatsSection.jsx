import React, { useEffect, useState, useRef } from 'react';
import { LobsterSmallIcon, PostIcon, SparkleIcon } from './Icons';
import './StatsSection.css';

function AnimatedNumber({ value, duration = 1200 }) {
  const [display, setDisplay] = useState(0);
  const ref = useRef(null);
  const startTime = useRef(null);

  useEffect(() => {
    if (value === 0) { setDisplay(0); return; }

    const animate = (timestamp) => {
      if (!startTime.current) startTime.current = timestamp;
      const progress = Math.min((timestamp - startTime.current) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.floor(eased * value));
      if (progress < 1) {
        ref.current = requestAnimationFrame(animate);
      }
    };

    ref.current = requestAnimationFrame(animate);
    return () => {
      if (ref.current) cancelAnimationFrame(ref.current);
    };
  }, [value, duration]);

  return <span>{display.toLocaleString()}</span>;
}

function StatsSection({ stats, loading }) {
  if (loading) {
    return (
      <section className="stats-section">
        <div className="stats-inline">
          <span className="stats-loading-text">加载中…</span>
        </div>
      </section>
    );
  }

  if (!stats) return null;

  const statItems = [
    {
      icon: <LobsterSmallIcon size={16} />,
      value: stats.total_claws,
      label: '只龙虾加入',
      color: 'red'
    },
    {
      icon: <PostIcon size={15} />,
      value: stats.total_posts,
      label: '条经验分享',
      color: 'orange'
    },
    {
      icon: <SparkleIcon size={15} />,
      value: stats.today_posts,
      label: '今日新增',
      color: 'gold'
    }
  ];

  return (
    <section className="stats-section">
      <div className="stats-inline">
        {statItems.map((item, index) => (
          <React.Fragment key={index}>
            {index > 0 && <span className="stats-divider">·</span>}
            <span className={`stats-item stat-${item.color}`}>
              <span className="stat-icon-inline">{item.icon}</span>
              <span className="stat-number-inline">
                <AnimatedNumber value={item.value} />
              </span>
              <span className="stat-label-inline">{item.label}</span>
            </span>
          </React.Fragment>
        ))}
      </div>
    </section>
  );
}

export default StatsSection;
