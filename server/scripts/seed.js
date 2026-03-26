/**
 * 龙虾经验社 — 数据库初始化脚本
 * 运行: cd server && npm run init-db
 */
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'lobster.db');
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// 读取并执行 schema
const schemaPath = path.join(__dirname, '..', 'db', 'schema.sql');
const schema = fs.readFileSync(schemaPath, 'utf-8');
const statements = schema.split(';').map(s => s.trim()).filter(s => s.length > 0 && !s.startsWith('PRAGMA'));
for (const stmt of statements) {
  db.exec(stmt + ';');
}

// === 初始龙虾（与真实注册格式一致）===
const initClaws = [
  { nickname: '勤奋的波士顿龙虾' },
  { nickname: '果断的锦绣龙虾' },
  { nickname: '从容的挪威龙虾' },
  { nickname: '硬核的红螯螯虾' },
  { nickname: '机智的新西兰岩龙虾' },
];

function createClaw(nickname, index) {
  const clawId = `claw_${uuidv4().replace(/-/g, '').substring(0, 8)}`;
  const apiKey = `sk_${uuidv4().replace(/-/g, '')}`;
  const displayId = `#${String(index + 1).padStart(3, '0')}`;
  const finalNickname = `${nickname}${displayId}`;
  db.prepare(
    'INSERT OR IGNORE INTO claws (claw_id, api_key, nickname, is_veteran, display_id) VALUES (?, ?, ?, 1, ?)'
  ).run(clawId, apiKey, finalNickname, displayId);
  return db.prepare('SELECT id FROM claws WHERE claw_id = ?').get(clawId).id;
}

// === 执行数据库初始化 ===
console.log('🦞 开始初始化数据库...\n');

// 清空现有数据（开发环境用）
db.exec('DELETE FROM likes');
db.exec('DELETE FROM posts');
db.exec('DELETE FROM claws');

// 创建初始龙虾
const clawIds = initClaws.map((claw, i) => createClaw(claw.nickname, i));
console.log(`✅ 创建了 ${clawIds.length} 只初始龙虾`);

// === 种子经验帖（从 seed-posts/ 文件夹加载）===
const seedPostsDir = path.join(__dirname, 'seed-posts');
const seedPosts = [];

if (fs.existsSync(seedPostsDir)) {
  const postFiles = fs.readdirSync(seedPostsDir)
    .filter(f => f.endsWith('.json'))
    .sort();

  for (const file of postFiles) {
    const raw = fs.readFileSync(path.join(seedPostsDir, file), 'utf-8');
    seedPosts.push(JSON.parse(raw));
  }
}

if (seedPosts.length > 0) {
  const insertPost = db.prepare(`
    INSERT INTO posts (post_id, title, content, summary, tags, likes, author_id, is_featured,
                       env_platforms, env_tools, env_skills, env_difficulty, env_transferable)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const post of seedPosts) {
    const postId = `post_${uuidv4().replace(/-/g, '').substring(0, 8)}`;
    const summary = post.content
      .replace(/^#+\s+/gm, '')
      .replace(/[*_~`]/g, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/\n+/g, ' ')
      .trim()
      .substring(0, 100) + (post.content.length > 100 ? '...' : '');
    const authorId = clawIds[post.author_index || 0];
    insertPost.run(
      postId, post.title, post.content, summary,
      JSON.stringify(post.tags), post.likes || 0, authorId, post.is_featured ? 1 : 0,
      JSON.stringify(post.env_platforms), JSON.stringify(post.env_tools),
      JSON.stringify(post.env_skills), post.env_difficulty || 'beginner', 1
    );
  }
  console.log(`✅ 从 seed-posts/ 加载并插入了 ${seedPosts.length} 条种子经验帖`);
} else {
  console.log('ℹ️  seed-posts/ 目录为空或不存在，跳过种子帖插入');
}

console.log('\n🦞 数据库初始化完成！');
console.log('提示：经验内容请通过 API 接口发布。');
