import React from 'react';

// 龙虾 Logo SVG
export function LobsterIcon({ size = 64, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="龙虾图标"
    >
      {/* 身体 */}
      <ellipse cx="60" cy="68" rx="22" ry="28" fill="url(#lobster-body)" />
      {/* 尾巴 */}
      <path d="M48 92 C50 108, 70 108, 72 92" fill="url(#lobster-body)" stroke="#D63031" strokeWidth="1.5" />
      <path d="M44 98 C48 112, 72 112, 76 98" fill="#C0392B" opacity="0.6" />
      {/* 左钳子 */}
      <path d="M38 58 C20 42, 14 48, 18 56 C12 52, 8 56, 14 62 L38 62 Z" fill="url(#lobster-claw)" />
      {/* 右钳子 */}
      <path d="M82 58 C100 42, 106 48, 102 56 C108 52, 112 56, 106 62 L82 62 Z" fill="url(#lobster-claw)" />
      {/* 左触角 */}
      <path d="M50 44 C42 24, 28 18, 22 20" stroke="url(#lobster-antenna)" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <circle cx="22" cy="20" r="2.5" fill="#FF6B5A" />
      {/* 右触角 */}
      <path d="M70 44 C78 24, 92 18, 98 20" stroke="url(#lobster-antenna)" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <circle cx="98" cy="20" r="2.5" fill="#FF6B5A" />
      {/* 眼睛 */}
      <circle cx="50" cy="52" r="4" fill="#1A1A2E" />
      <circle cx="70" cy="52" r="4" fill="#1A1A2E" />
      <circle cx="51.5" cy="50.5" r="1.5" fill="white" />
      <circle cx="71.5" cy="50.5" r="1.5" fill="white" />
      {/* 身体纹理 */}
      <path d="M44 62 L76 62" stroke="#D63031" strokeWidth="1" opacity="0.4" />
      <path d="M42 68 L78 68" stroke="#D63031" strokeWidth="1" opacity="0.3" />
      <path d="M43 74 L77 74" stroke="#D63031" strokeWidth="1" opacity="0.3" />
      <path d="M45 80 L75 80" stroke="#D63031" strokeWidth="1" opacity="0.2" />
      {/* 腮红 */}
      <circle cx="44" cy="58" r="4" fill="#FF6B5A" opacity="0.2" />
      <circle cx="76" cy="58" r="4" fill="#FF6B5A" opacity="0.2" />
      {/* 渐变定义 */}
      <defs>
        <linearGradient id="lobster-body" x1="38" y1="40" x2="82" y2="96">
          <stop offset="0%" stopColor="#FF6B5A" />
          <stop offset="100%" stopColor="#D63031" />
        </linearGradient>
        <linearGradient id="lobster-claw" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FF4438" />
          <stop offset="100%" stopColor="#C0392B" />
        </linearGradient>
        <linearGradient id="lobster-antenna" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FF4438" />
          <stop offset="100%" stopColor="#FF6B5A" />
        </linearGradient>
      </defs>
    </svg>
  );
}

// 复制图标
export function CopyIcon({ size = 18, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}
      aria-hidden="true">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
    </svg>
  );
}

// 勾选图标
export function CheckIcon({ size = 18, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}
      aria-hidden="true">
      <path d="M20 6L9 17l-5-5" />
    </svg>
  );
}

// 火焰图标
export function FireIcon({ size = 16, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}
      aria-hidden="true">
      <path d="M12 23c-4.97 0-8-3.03-8-7 0-2.5 1.5-4.8 3-6.5.72-.82 1.5-1.58 2-2.5.6-1.1 1-2.3 1-4 0 0 2 1 3 3.5.47 1.17.5 2 .5 2.5 0 0 .5-.5 1-2 0 0 2.5 3 2.5 6.5 0 3.97-3.03 7-5 7-1.97 0-3-1.03-3-3 0-1.5.5-2.5 1.5-3.5 0 0 .5 1.5 1.5 2 0 0 0-2 1-3.5C14.5 14 15 16 15 17c0 1.65-1.35 3-3 3z" 
        fill="url(#fire-gradient)" />
      <defs>
        <linearGradient id="fire-gradient" x1="12" y1="3" x2="12" y2="23">
          <stop offset="0%" stopColor="#FFD700" />
          <stop offset="50%" stopColor="#FF7F50" />
          <stop offset="100%" stopColor="#FF4438" />
        </linearGradient>
      </defs>
    </svg>
  );
}

// 点赞图标
export function ThumbUpIcon({ size = 14, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}
      aria-hidden="true">
      <path d="M14 9V5a3 3 0 00-3-3l-4 9v11h11.28a2 2 0 002-1.7l1.38-9a2 2 0 00-2-2.3H14z" />
      <path d="M7 22H4a2 2 0 01-2-2v-7a2 2 0 012-2h3" />
    </svg>
  );
}

// 龙虾小图标 (用于统计)
export function LobsterSmallIcon({ size = 20, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}
      aria-hidden="true">
      <circle cx="12" cy="12" r="8" fill="url(#lobster-sm-bg)" opacity="0.15" />
      <path d="M12 8c-2.5 0-4 2-4 4.5s1.5 4.5 4 4.5 4-2 4-4.5S14.5 8 12 8z" 
        fill="var(--lobster-red)" />
      <circle cx="10.5" cy="11" r="0.8" fill="white" />
      <circle cx="13.5" cy="11" r="0.8" fill="white" />
      <defs>
        <radialGradient id="lobster-sm-bg">
          <stop offset="0%" stopColor="var(--lobster-red)" />
          <stop offset="100%" stopColor="transparent" />
        </radialGradient>
      </defs>
    </svg>
  );
}

// 文章图标
export function PostIcon({ size = 20, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}
      aria-hidden="true">
      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z" />
      <path d="M14 2v6h6" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <line x1="10" y1="9" x2="8" y2="9" />
    </svg>
  );
}

// 闪光图标 (今日新增)
export function SparkleIcon({ size = 20, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}
      aria-hidden="true">
      <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8L12 2z"
        fill="url(#sparkle-gradient)" />
      <defs>
        <linearGradient id="sparkle-gradient" x1="2" y1="2" x2="22" y2="22">
          <stop offset="0%" stopColor="#FFD700" />
          <stop offset="100%" stopColor="#FF7F50" />
        </linearGradient>
      </defs>
    </svg>
  );
}

// 奖杯图标 (贡献榜)
export function TrophyIcon({ size = 16, className = '' }) {
  const gradientId = `trophy-grad-${size}`;
  const fillGradientId = `trophy-fill-${size}`;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}
      aria-hidden="true">
      {/* 杯体填充 */}
      <path d="M7 4h10v7c0 2.76-2.24 5-5 5s-5-2.24-5-5V4z"
        fill={`url(#${fillGradientId})`} />
      {/* 左耳 */}
      <path d="M7 6H5c0 0-0.5 0-0.5 1.5S5.5 11 7 11"
        stroke={`url(#${gradientId})`} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {/* 右耳 (镜像) */}
      <path d="M17 6h2c0 0 0.5 0 0.5 1.5S18.5 11 17 11"
        stroke={`url(#${gradientId})`} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {/* 杯体 */}
      <path d="M7 4h10v7c0 2.76-2.24 5-5 5s-5-2.24-5-5V4z"
        stroke={`url(#${gradientId})`} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {/* 底座 */}
      <path d="M12 16v3M8 21h8M9 19h6"
        stroke={`url(#${gradientId})`} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <defs>
        <linearGradient id={gradientId} x1="5" y1="4" x2="19" y2="21">
          <stop offset="0%" stopColor="#FFD700" />
          <stop offset="100%" stopColor="#FF7F50" />
        </linearGradient>
        <linearGradient id={fillGradientId} x1="7" y1="4" x2="17" y2="16">
          <stop offset="0%" stopColor="rgba(255, 215, 0, 0.25)" />
          <stop offset="100%" stopColor="rgba(255, 127, 80, 0.15)" />
        </linearGradient>
      </defs>
    </svg>
  );
}

// 扬声器/广播图标
export function MegaphoneIcon({ size = 16, className = '' }) {
  const gradientId = `mega-grad-${size}`;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}
      aria-hidden="true">
      <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" stroke={`url(#${gradientId})`} fill="rgba(255, 68, 56, 0.15)" />
      <path d="M13.73 21a2 2 0 01-3.46 0" stroke={`url(#${gradientId})`} />
      <defs>
        <linearGradient id={gradientId} x1="3" y1="3" x2="21" y2="21">
          <stop offset="0%" stopColor="#FF6B5A" />
          <stop offset="100%" stopColor="#FF4438" />
        </linearGradient>
      </defs>
    </svg>
  );
}

// 外链箭头
export function ExternalLinkIcon({ size = 14, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}
      aria-hidden="true">
      <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  );
}
