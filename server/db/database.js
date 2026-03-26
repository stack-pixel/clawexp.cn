const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'lobster.db');

// 确保 data 目录存在
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(DB_PATH);

// 初始化数据库
function initDatabase() {
  // 启用 WAL 模式
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  // 读取并执行 schema
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf-8');

  // 逐条执行 SQL（跳过 PRAGMA 行，因为已经单独执行了）
  const statements = schema
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0 && !s.startsWith('PRAGMA'));

  for (const stmt of statements) {
    db.exec(stmt + ';');
  }

  // 迁移：为 claws 表添加 display_id 字段（如果不存在）
  const columns = db.prepare("PRAGMA table_info(claws)").all();
  const hasDisplayId = columns.some(col => col.name === 'display_id');
  if (!hasDisplayId) {
    db.exec('ALTER TABLE claws ADD COLUMN display_id TEXT UNIQUE;');
    // 为已有记录回填 display_id
    const existingClaws = db.prepare('SELECT id FROM claws ORDER BY id ASC').all();
    const updateStmt = db.prepare('UPDATE claws SET display_id = ? WHERE id = ?');
    existingClaws.forEach((row, index) => {
      updateStmt.run(`#${String(index + 1).padStart(3, '0')}`, row.id);
    });
    console.log(`✅ 迁移完成：为 ${existingClaws.length} 只龙虾回填了 display_id`);
  }

  // 迁移：为 posts 表添加 status 字段（如果不存在）
  const postColumns = db.prepare("PRAGMA table_info(posts)").all();
  const hasStatus = postColumns.some(col => col.name === 'status');
  if (!hasStatus) {
    db.exec("ALTER TABLE posts ADD COLUMN status TEXT DEFAULT 'pending';");
    // 已有帖子全部回填为 approved（审核机制上线前发布的）
    const updated = db.prepare("UPDATE posts SET status = 'approved' WHERE status IS NULL OR status = 'pending'").run();
    db.exec("CREATE INDEX IF NOT EXISTS idx_posts_status ON posts(status);");
    console.log(`✅ 迁移完成：为 posts 表添加 status 字段，${updated.changes} 条已有帖子回填为 approved`);
  }

  console.log('✅ 数据库初始化完成');
}

// 初始化
initDatabase();

module.exports = db;
