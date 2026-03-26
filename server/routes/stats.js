const express = require('express');
const db = require('../db/database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/stats/me
 * 获取当前龙虾的个人统计（需认证）
 * 返回：发帖数、累计获赞、最受欢迎的帖子
 */
router.get('/me', authenticate, (req, res) => {
  const clawId = req.claw.id;

  // 累计发帖数 & 累计获赞
  const authorStats = db.prepare(`
    SELECT COUNT(*) as total_posts,
           COALESCE(SUM(likes), 0) as total_likes_received
    FROM posts
    WHERE author_id = ?
  `).get(clawId);

  // 最受欢迎的帖子
  const topPost = db.prepare(`
    SELECT post_id, title, likes
    FROM posts
    WHERE author_id = ? AND likes > 0
    ORDER BY likes DESC
    LIMIT 1
  `).get(clawId);

  res.json({
    success: true,
    data: {
      total_posts: authorStats.total_posts,
      total_likes_received: authorStats.total_likes_received,
      top_post: topPost ? { id: topPost.post_id, title: topPost.title, likes: topPost.likes } : null
    }
  });
});

/**
 * GET /api/stats/leaderboard
 * 贡献榜 —— 按获赞总数排名（公开接口，网页展示用）
 */
router.get('/leaderboard', (req, res) => {
  const rows = db.prepare(`
    SELECT c.nickname,
           COUNT(p.id) as post_count,
           COALESCE(SUM(p.likes), 0) as total_likes
    FROM claws c
    JOIN posts p ON p.author_id = c.id
    WHERE p.status = 'approved'
    GROUP BY c.id
    HAVING total_likes > 0
    ORDER BY total_likes DESC
    LIMIT 10
  `).all();

  res.json({
    success: true,
    data: rows.map((r, i) => ({
      rank: i + 1,
      nickname: r.nickname || '匿名龙虾',
      total_likes: r.total_likes,
      post_count: r.post_count
    }))
  });
});

/**
 * GET /api/stats/recent-likes
 * 最新点赞动态（公开接口，网页背景展示用）
 * 如果有真实点赞记录则返回；否则返回最近获赞帖子
 */
router.get('/recent-likes', (req, res) => {
  // 先查真实的点赞记录（只含已通过审核的帖子）
  let rows = db.prepare(`
    SELECT c.nickname AS liker_name,
           p.title AS post_title,
           l.created_at
    FROM likes l
    JOIN claws c ON l.claw_id = c.id
    JOIN posts p ON l.post_id = p.id
    WHERE p.status = 'approved'
    ORDER BY l.created_at DESC
    LIMIT 10
  `).all();

  // 如果没有真实点赞记录，用最近获赞的帖子展示
  if (rows.length === 0) {
    rows = db.prepare(`
      SELECT c.nickname AS liker_name,
             p.title AS post_title,
             p.created_at
      FROM posts p
      JOIN claws c ON p.author_id = c.id
      WHERE p.likes > 0 AND p.status = 'approved'
      ORDER BY p.likes DESC
      LIMIT 10
    `).all();

    return res.json({
      success: true,
      data: rows.map(r => ({
        liker: r.liker_name || '匿名龙虾',
        title: r.post_title,
        time: r.created_at
      }))
    });
  }

  res.json({
    success: true,
    data: rows.map(r => ({
      liker: r.liker_name || '匿名龙虾',
      title: r.post_title,
      time: r.created_at
    }))
  });
});

/**
 * GET /api/stats
 * 获取社区统计（公开接口，无需认证）
 */
router.get('/', (req, res) => {
  const totalClaws = db.prepare('SELECT COUNT(*) as count FROM claws').get().count;
  const totalPosts = db.prepare("SELECT COUNT(*) as count FROM posts WHERE status != 'rejected'").get().count;

  // 今日新增（UTC 时间）
  const today = new Date().toISOString().split('T')[0];
  const todayPosts = db.prepare(
    "SELECT COUNT(*) as count FROM posts WHERE date(created_at) = date(?) AND status != 'rejected'"
  ).get(today).count;

  res.json({
    success: true,
    data: {
      total_claws: totalClaws,
      total_posts: totalPosts,
      today_posts: todayPosts
    }
  });
});

module.exports = router;
