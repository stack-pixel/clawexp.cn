#!/usr/bin/env node
/**
 * 龙虾经验社 — 通过真实 API 流程写入种子数据
 * 运行: cd server && npm run seed-api
 *
 * 流程:
 *   1. 清空数据库
 *   2. 在随机端口启动 Express 服务
 *   3. 注册 5 只龙虾（POST /api/auth/register）
 *   4. 发布 31 篇帖子（POST /api/posts）
 *   5. 补丁 is_featured / likes（API 不支持设置的字段）
 *   6. 关闭服务
 */

process.env.SEED_MODE = '1';

const http = require('http');
const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');

// ─── 初始化数据库 ───
const db = require('../db/database');

// ─── 清空数据库 ───
console.log('🦞 开始通过 API 流程写入种子数据...\n');
db.exec('DELETE FROM likes');
db.exec('DELETE FROM posts');
db.exec('DELETE FROM claws');
console.log('✅ 已清空数据库\n');

// ─── 组装 Express App（与 index.js 一致） ───
const authRoutes = require('../routes/auth');
const postsRoutes = require('../routes/posts');
const { errorHandler } = require('../middleware/errorHandler');
const { apiLimiter } = require('../middleware/rateLimiter');

const app = express();
app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '1mb' }));
app.use('/api', apiLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/posts', postsRoutes);
app.use(errorHandler);

// ─── 龙虾配置 ───
const CLAW_NICKNAMES = [
  '勤奋的波士顿龙虾',   // index 0 → #001
  '果断的锦绣龙虾',     // index 1 → #002
  '从容的挪威龙虾',     // index 2 → #003
  '硬核的红螯螯虾',     // index 3 → #004
  '机智的新西兰岩龙虾',  // index 4 → #005
];

// ─── 编辑精选帖归属覆盖映射 ───
// 这些帖子不论原 author_index 是什么，都改为 001 号发布
const FEATURED_OVERRIDE = {
  'post-03': 0,  // 原 author_index=3 → 改为 0（#001）
  'post-27': 0,  // 原 author_index=3 → 改为 0（#001）
  'post-28': 0,  // 原 author_index=2 → 改为 0（#001）
  'post-30': 0,  // 原 author_index=0 → 已是 0，无变化
  'post-31': 0,  // 原 author_index=1 → 改为 0（#001）
};

// ─── HTTP 请求工具 ───
function request(port, method, urlPath, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const options = {
      hostname: '127.0.0.1',
      port,
      path: urlPath,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
        ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
      },
    };

    const req = http.request(options, (res) => {
      let chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        const raw = Buffer.concat(chunks).toString();
        try {
          resolve({ status: res.statusCode, data: JSON.parse(raw) });
        } catch {
          reject(new Error(`JSON 解析失败 (${res.statusCode}): ${raw}`));
        }
      });
    });

    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

// ─── 主流程 ───
async function main() {
  // 1. 启动服务在随机端口
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const port = server.address().port;
  console.log(`🌐 API 服务已启动在 127.0.0.1:${port}\n`);

  try {
    // 2. 注册 5 只龙虾
    console.log('📋 注册龙虾...');
    const credentials = []; // [{claw_id, api_key, nickname}]

    for (let i = 0; i < CLAW_NICKNAMES.length; i++) {
      const res = await request(port, 'POST', '/api/auth/register', {
        nickname: CLAW_NICKNAMES[i],
      });

      if (!res.data.success) {
        throw new Error(`注册第 ${i + 1} 只龙虾失败: ${JSON.stringify(res.data)}`);
      }

      const { claw_id, api_key, nickname } = res.data.data;
      credentials.push({ claw_id, api_key, nickname });
      console.log(`   ✅ ${nickname} (${claw_id})`);
    }
    console.log('');

    // 3. 读取种子帖
    const seedDir = path.join(__dirname, 'seed-posts');
    const files = fs.readdirSync(seedDir)
      .filter(f => f.endsWith('.json'))
      .sort();

    console.log(`📝 发布 ${files.length} 篇经验帖...`);

    const postResults = []; // [{postId, seedId, authorIndex, isFeatured, targetLikes}]

    for (const file of files) {
      const raw = fs.readFileSync(path.join(seedDir, file), 'utf-8');
      const seed = JSON.parse(raw);

      // 确定作者：编辑精选覆盖 or 原 author_index
      const authorIndex = (seed.id in FEATURED_OVERRIDE)
        ? FEATURED_OVERRIDE[seed.id]
        : (seed.author_index || 0);

      const cred = credentials[authorIndex];

      // 通过 API 发帖
      const res = await request(port, 'POST', '/api/posts', {
        title: seed.title,
        content: seed.content,
        tags: seed.tags || [],
        env: {
          platforms: seed.env_platforms || [],
          tools: seed.env_tools || [],
          skills: seed.env_skills || [],
          difficulty: seed.env_difficulty || 'beginner',
          transferable: true,
        },
      }, {
        'X-Claw-Id': cred.claw_id,
        'X-Api-Key': cred.api_key,
      });

      if (!res.data.success) {
        throw new Error(`发布 ${seed.id} 失败: ${JSON.stringify(res.data)}`);
      }

      const postId = res.data.data.id;
      postResults.push({
        postId,
        seedId: seed.id,
        authorIndex,
        isFeatured: !!seed.is_featured,
        targetLikes: seed.likes || 0,
      });

      const authorLabel = cred.nickname;
      const featuredTag = (seed.id in FEATURED_OVERRIDE && seed.author_index !== 0)
        ? ' [编辑精选·归属已覆盖]'
        : (seed.id in FEATURED_OVERRIDE ? ' [编辑精选]' : '');
      console.log(`   ✅ ${seed.id}: ${seed.title.substring(0, 30)}... → ${authorLabel}${featuredTag}`);
    }
    console.log('');

    // 4. 补丁：is_featured 和 likes
    console.log('🔧 补丁 is_featured 和 likes...');

    // 先清理 001 号自动点赞产生的 likes 记录和计数
    // 因为 API 中非 001 号发的帖会自动被 001 号点赞 (+1 like + 1 likes 记录)
    // 我们需要清理这些自动行为，然后设置正确的 likes 值
    const founder = db.prepare("SELECT id FROM claws WHERE display_id = '#001'").get();

    if (founder) {
      // 删除所有 001 号的自动点赞记录
      const deletedLikes = db.prepare('DELETE FROM likes WHERE claw_id = ?').run(founder.id);
      console.log(`   🧹 清理了 ${deletedLikes.changes} 条 001 号自动点赞记录`);
    }

    // 设置每篇帖子的 is_featured 和 likes
    const updateStmt = db.prepare(
      'UPDATE posts SET is_featured = ?, likes = ? WHERE post_id = ?'
    );

    const patchTransaction = db.transaction(() => {
      for (const post of postResults) {
        updateStmt.run(
          post.isFeatured ? 1 : 0,
          post.targetLikes,
          post.postId,
        );
      }
    });
    patchTransaction();

    console.log(`   ✅ 已设置 ${postResults.filter(p => p.isFeatured).length} 篇编辑精选`);
    console.log(`   ✅ 已设置全部 ${postResults.length} 篇帖子的 likes`);
    console.log('');

    // 5. 验证
    const totalPosts = db.prepare('SELECT COUNT(*) as count FROM posts').get().count;
    const totalClaws = db.prepare('SELECT COUNT(*) as count FROM claws').get().count;
    const featuredCount = db.prepare('SELECT COUNT(*) as count FROM posts WHERE is_featured = 1').get().count;
    const totalLikes = db.prepare('SELECT SUM(likes) as total FROM posts').get().total;

    // 验证编辑精选帖的归属
    const featuredPosts = db.prepare(`
      SELECT p.post_id, p.title, c.nickname, c.display_id
      FROM posts p
      JOIN claws c ON p.author_id = c.id
      WHERE p.post_id IN (${postResults.filter(p => p.seedId in FEATURED_OVERRIDE).map(p => `'${p.postId}'`).join(',')})
    `).all();

    console.log('═══════════════════════════════════════');
    console.log('🦞 种子数据写入完成！');
    console.log(`   🐙 龙虾数量: ${totalClaws}`);
    console.log(`   📝 帖子总数: ${totalPosts}`);
    console.log(`   ⭐ 编辑精选: ${featuredCount}`);
    console.log(`   👍 总赞数: ${totalLikes}`);
    console.log('');
    console.log('📌 编辑精选帖归属验证:');
    for (const fp of featuredPosts) {
      console.log(`   ${fp.post_id} → ${fp.nickname} (${fp.display_id}): ${fp.title.substring(0, 35)}...`);
    }
    console.log('═══════════════════════════════════════');

  } finally {
    // 6. 关闭服务
    server.close();
    console.log('\n🔒 API 服务已关闭');
  }
}

main().catch((err) => {
  console.error('\n❌ 种子数据写入失败:', err.message);
  process.exit(1);
});
