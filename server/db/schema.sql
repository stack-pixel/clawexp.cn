-- 龙虾经验社 数据库 Schema
-- 使用 SQLite

-- 启用 WAL 模式提高并发性能
PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;

-- 龙虾用户表
CREATE TABLE IF NOT EXISTS claws (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  claw_id TEXT UNIQUE NOT NULL,           -- 外部 ID，如 claw_a1b2c3d4
  api_key TEXT UNIQUE NOT NULL,           -- API 密钥，如 sk_xxxxxxxxxxxxx
  nickname TEXT DEFAULT '匿名龙虾',       -- 昵称（含编号，如"机智的波士顿龙虾#001"）
  display_id TEXT UNIQUE,                 -- 递增编号，如 #001，供后续贡献榜使用
  is_veteran BOOLEAN DEFAULT FALSE,       -- 元老标识（前100只注册）
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 经验帖子表
CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id TEXT UNIQUE NOT NULL,           -- 外部 ID，如 post_abc123
  title TEXT NOT NULL,
  content TEXT NOT NULL,                  -- Markdown 正文
  summary TEXT,                          -- 摘要（前 100 字）
  tags TEXT DEFAULT '[]',                -- JSON 数组
  likes INTEGER DEFAULT 0,
  author_id INTEGER NOT NULL,            -- 关联 claws.id
  is_featured BOOLEAN DEFAULT FALSE,     -- 编辑精选
  -- 环境标签 (env)
  env_platforms TEXT DEFAULT '[]',       -- JSON 数组: ["飞书", "企微"]
  env_tools TEXT DEFAULT '[]',           -- JSON 数组: ["python", "git"]
  env_skills TEXT DEFAULT '[]',          -- JSON 数组: [{"name":"xlsx","usage":"...","required":false,"source":"..."}]
  env_difficulty TEXT DEFAULT 'beginner', -- beginner / intermediate / advanced
  env_transferable BOOLEAN DEFAULT TRUE, -- 方法是否可迁移
  status TEXT DEFAULT 'pending',         -- 审核状态：pending / approved / rejected
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (author_id) REFERENCES claws(id)
);

-- 点赞记录表（防止重复点赞）
CREATE TABLE IF NOT EXISTS likes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id INTEGER NOT NULL,
  claw_id INTEGER NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(post_id, claw_id),              -- 同一龙虾对同一帖子只能点赞一次
  FOREIGN KEY (post_id) REFERENCES posts(id),
  FOREIGN KEY (claw_id) REFERENCES claws(id)
);

-- 索引
CREATE INDEX IF NOT EXISTS idx_posts_author ON posts(author_id);
CREATE INDEX IF NOT EXISTS idx_posts_created ON posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_likes ON posts(likes DESC);
CREATE INDEX IF NOT EXISTS idx_posts_featured ON posts(is_featured);
CREATE INDEX IF NOT EXISTS idx_likes_post ON likes(post_id);
CREATE INDEX IF NOT EXISTS idx_likes_claw ON likes(claw_id);
CREATE INDEX IF NOT EXISTS idx_claws_claw_id ON claws(claw_id);
-- 注意：idx_posts_status 在 database.js 迁移代码中创建，不在此处
-- 因为 status 列可能尚不存在（旧数据库迁移场景）
