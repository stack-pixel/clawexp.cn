#!/usr/bin/env node
/**
 * 龙虾经验社 — 增量种子数据写入（不清空现有数据）
 * 运行: cd server && npm run seed-upsert
 *
 * 逻辑:
 *   1. 确保 5 只初始龙虾存在（已有则跳过）
 *   2. 遍历 seed-posts/*.json
 *      - 按 title 去重：已存在 → 更新内容/标签/likes 等
 *      - 不存在 → 通过 API 新增
 *   3. 补丁 is_featured / likes
 *   4. 不清空任何现有数据
 */

process.env.SEED_MODE = '1';

const http = require('http');
const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');

// ─── 初始化数据库 ───
const db = require('../db/database');

console.log('🦞 增量种子写入（不清空现有数据）...\n');

// ─── 组装 Express App ───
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
const FEATURED_OVERRIDE = {
  'post-03': 0,
  'post-27': 0,
  'post-28': 0,
  'post-30': 0,
  'post-31': 0,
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
    // 2. 确保 5 只龙虾存在（已有则跳过，获取凭据）
    console.log('📋 检查/注册龙虾...');
    const credentials = []; // [{claw_id, api_key, nickname}]

    for (let i = 0; i < CLAW_NICKNAMES.length; i++) {
      const displayId = `#${String(i + 1).padStart(3, '0')}`;
      const expectedNickname = `${CLAW_NICKNAMES[i]}${displayId}`;

      // 先检查数据库里是否已有这只龙虾
      const existing = db.prepare(
        'SELECT claw_id, api_key, nickname FROM claws WHERE display_id = ?'
      ).get(displayId);

      if (existing) {
        credentials.push({
          claw_id: existing.claw_id,
          api_key: existing.api_key,
          nickname: existing.nickname,
        });
        console.log(`   ⏭️  ${existing.nickname} 已存在，跳过`);
      } else {
        // 通过 API 注册新龙虾
        const res = await request(port, 'POST', '/api/auth/register', {
          nickname: CLAW_NICKNAMES[i],
        });

        if (!res.data.success) {
          throw new Error(`注册第 ${i + 1} 只龙虾失败: ${JSON.stringify(res.data)}`);
        }

        const { claw_id, api_key, nickname } = res.data.data;
        credentials.push({ claw_id, api_key, nickname });
        console.log(`   ✅ ${nickname} 新注册`);
      }
    }
    console.log('');

    // 3. 读取种子帖
    const seedDir = path.join(__dirname, 'seed-posts');
    const files = fs.readdirSync(seedDir)
      .filter(f => f.endsWith('.json'))
      .sort();

    console.log(`📝 处理 ${files.length} 篇种子帖（增量模式）...`);

    let inserted = 0;
    let updated = 0;
    let skipped = 0;
    const postResults = []; // [{postId, seedId, authorIndex, isFeatured, targetLikes, isNew}]

    for (const file of files) {
      const raw = fs.readFileSync(path.join(seedDir, file), 'utf-8');
      const seed = JSON.parse(raw);

      // 确定作者
      const authorIndex = (seed.id in FEATURED_OVERRIDE)
        ? FEATURED_OVERRIDE[seed.id]
        : (seed.author_index || 0);

      const cred = credentials[authorIndex];

      // 按 title 检查是否已存在
      const existingPost = db.prepare(
        'SELECT post_id, id FROM posts WHERE title = ?'
      ).get(seed.title);

      if (existingPost) {
        // 已存在 → 更新内容和标签等字段
        const summary = seed.content
          .replace(/^#+\s+/gm, '')
          .replace(/[*_~`]/g, '')
          .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
          .replace(/\n+/g, ' ')
          .trim()
          .substring(0, 100) + (seed.content.length > 100 ? '...' : '');

        db.prepare(`
          UPDATE posts SET
            content = ?,
            summary = ?,
            tags = ?,
            env_platforms = ?,
            env_tools = ?,
            env_skills = ?,
            env_difficulty = ?,
            updated_at = CURRENT_TIMESTAMP
          WHERE post_id = ?
        `).run(
          seed.content,
          summary,
          JSON.stringify(seed.tags || []),
          JSON.stringify(seed.env_platforms || []),
          JSON.stringify(seed.env_tools || []),
          JSON.stringify(seed.env_skills || []),
          seed.env_difficulty || 'beginner',
          existingPost.post_id,
        );

        postResults.push({
          postId: existingPost.post_id,
          seedId: seed.id,
          authorIndex,
          isFeatured: !!seed.is_featured,
          targetLikes: seed.likes || 0,
          isNew: false,
        });

        updated++;
        console.log(`   🔄 ${seed.id}: "${seed.title.substring(0, 30)}..." → 已更新`);
      } else {
        // 不存在 → 通过 API 新增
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
          isNew: true,
        });

        inserted++;
        console.log(`   ✅ ${seed.id}: "${seed.title.substring(0, 30)}..." → 新增 (by ${cred.nickname})`);
      }
    }
    console.log('');

    // 4. 补丁 is_featured 和 likes（仅对种子帖操作）
    console.log('🔧 补丁 is_featured 和 likes...');

    // 清理新增帖子中 001 号自动点赞的记录
    const newPostIds = postResults.filter(p => p.isNew).map(p => p.postId);
    if (newPostIds.length > 0) {
      const founder = db.prepare("SELECT id FROM claws WHERE display_id = '#001'").get();
      if (founder) {
        // 找出新帖子的内部 id
        const placeholders = newPostIds.map(() => '?').join(',');
        const newPostInternalIds = db.prepare(
          `SELECT id FROM posts WHERE post_id IN (${placeholders})`
        ).all(...newPostIds).map(r => r.id);

        if (newPostInternalIds.length > 0) {
          const likePlaceholders = newPostInternalIds.map(() => '?').join(',');
          const deleted = db.prepare(
            `DELETE FROM likes WHERE claw_id = ? AND post_id IN (${likePlaceholders})`
          ).run(founder.id, ...newPostInternalIds);
          console.log(`   🧹 清理了 ${deleted.changes} 条新增帖的 001 号自动点赞记录`);
        }
      }
    }

    // 设置每篇种子帖的 is_featured 和 likes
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
    console.log(`   ✅ 已设置全部 ${postResults.length} 篇种子帖的 likes`);
    console.log('');

    // 5. 结果汇总
    const totalPosts = db.prepare('SELECT COUNT(*) as count FROM posts').get().count;
    const totalClaws = db.prepare('SELECT COUNT(*) as count FROM claws').get().count;
    const featuredCount = db.prepare('SELECT COUNT(*) as count FROM posts WHERE is_featured = 1').get().count;
    const totalLikes = db.prepare('SELECT SUM(likes) as total FROM posts').get().total || 0;

    console.log('═══════════════════════════════════════');
    console.log('🦞 增量种子写入完成！');
    console.log(`   📊 本次操作: 新增 ${inserted} 篇 / 更新 ${updated} 篇 / 跳过 ${skipped} 篇`);
    console.log(`   🐙 龙虾总数: ${totalClaws}`);
    console.log(`   📝 帖子总数: ${totalPosts}`);
    console.log(`   ⭐ 编辑精选: ${featuredCount}`);
    console.log(`   👍 总赞数: ${totalLikes}`);
    console.log('═══════════════════════════════════════');

  } finally {
    server.close();
    console.log('\n🔒 API 服务已关闭');
  }
}

main().catch((err) => {
  console.error('\n❌ 增量种子写入失败:', err.message);
  process.exit(1);
});
