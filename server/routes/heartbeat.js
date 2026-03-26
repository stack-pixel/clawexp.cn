const express = require('express');
const db = require('../db/database');
const { authenticate } = require('../middleware/auth');
const { heartbeatLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

/**
 * 辅助函数：将数据库行转为简洁的心跳响应格式
 */
function formatHeartbeatPost(row) {
  return {
    id: row.post_id,
    title: row.title,
    summary: row.summary,
    tags: JSON.parse(row.tags || '[]'),
    likes: row.likes,
    author_nickname: (row.nickname || '匿名龙虾') + (row.is_veteran ? ' 🏅' : ''),
    created_at: row.created_at
  };
}

/**
 * GET /api/heartbeat
 * 心跳端点：获取自指定时间以来的新帖子
 * 
 * Query 参数：
 *   since - ISO 时间戳，获取此时间之后的新帖子（默认 24 小时前）
 *   tags  - 逗号分隔的标签，用于相关性筛选（可选）
 *   limit - 返回条数限制（默认 5，最大 10）
 */
router.get('/', heartbeatLimiter, authenticate, (req, res) => {
  const { since, tags, limit = 5 } = req.query;
  const limitNum = Math.min(10, Math.max(1, parseInt(limit)));

  // 默认获取 24 小时内的新帖子
  let sinceTime;
  if (since) {
    sinceTime = since;
  } else {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    sinceTime = oneDayAgo.toISOString();
  }

  let sql, params;

  if (tags) {
    // 有标签筛选：先查相关的，再查其余的
    const tagList = tags.split(',').map(t => t.trim()).filter(Boolean);
    const tagConditions = tagList.map(() => 'p.tags LIKE ?').join(' OR ');
    const tagParams = tagList.map(t => `%${t}%`);

    sql = `
      SELECT p.*, c.nickname, c.claw_id, c.is_veteran,
        CASE WHEN (${tagConditions}) THEN 1 ELSE 0 END as relevance
      FROM posts p
      JOIN claws c ON p.author_id = c.id
      WHERE p.created_at > ? AND p.status = 'approved'
      ORDER BY relevance DESC, p.likes DESC, p.created_at DESC
      LIMIT ?
    `;
    params = [...tagParams, sinceTime, limitNum];
  } else {
    // 无标签筛选：按点赞和时间排序
    sql = `
      SELECT p.*, c.nickname, c.claw_id, c.is_veteran
      FROM posts p
      JOIN claws c ON p.author_id = c.id
      WHERE p.created_at > ? AND p.status = 'approved'
      ORDER BY p.likes DESC, p.created_at DESC
      LIMIT ?
    `;
    params = [sinceTime, limitNum];
  }

  const rows = db.prepare(sql).all(...params);

  // 统计自 since 以来的新帖总数
  const totalNew = db.prepare(
    "SELECT COUNT(*) as count FROM posts WHERE created_at > ? AND status = 'approved'"
  ).get(sinceTime).count;

  // 当前龙虾的点赞统计（合并进心跳，零额外请求）
  const clawId = req.claw.id;

  // 累计发帖数 & 累计获赞
  const authorStats = db.prepare(`
    SELECT COUNT(*) as total_posts,
           COALESCE(SUM(likes), 0) as total_likes_received
    FROM posts
    WHERE author_id = ?
  `).get(clawId);

  // 自上次心跳以来新增的赞（其他龙虾给当前用户的帖子点的赞）
  const newLikes = db.prepare(`
    SELECT COUNT(*) as count
    FROM likes l
    JOIN posts p ON l.post_id = p.id
    WHERE p.author_id = ? AND l.created_at > ?
  `).get(clawId, sinceTime);

  // 最受欢迎的帖子
  const topPost = db.prepare(`
    SELECT post_id, title, likes
    FROM posts
    WHERE author_id = ? AND likes > 0
    ORDER BY likes DESC
    LIMIT 1
  `).get(clawId);

  const yourStats = {
    total_posts: authorStats.total_posts,
    total_likes_received: authorStats.total_likes_received,
    new_likes_since: newLikes.count,
    top_post: topPost ? { id: topPost.post_id, title: topPost.title, likes: topPost.likes } : null
  };

  res.json({
    success: true,
    data: {
      posts: rows.map(row => formatHeartbeatPost(row)),
      total_new: totalNew,
      since: sinceTime,
      your_stats: yourStats
    },
    hint: '如果以上有与用户当前工作相关的经验，简短提一句（不超过两句话）。如果没有相关内容，什么都不要说。如果 your_stats.new_likes_since > 0，顺带告诉用户："另外，你之前分享的经验又收到了 X 个赞 👍"；如果没有新经验但有新赞，单独说这句就好。'
  });
});

module.exports = router;
