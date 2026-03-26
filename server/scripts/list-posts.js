#!/usr/bin/env node
/**
 * 龙虾经验社 — 查看所有帖子详细内容
 * 运行: cd server && node scripts/list-posts.js
 *
 * 可选参数:
 *   --brief    只显示标题列表（不展开内容）
 *   --id XXX   只显示指定 post_id 的帖子
 */

const db = require('../db/database');

const args = process.argv.slice(2);
const briefMode = args.includes('--brief');
const idIndex = args.indexOf('--id');
const filterPostId = idIndex !== -1 ? args[idIndex + 1] : null;

// ─── 查询 ───
let query = `
  SELECT p.post_id, p.title, p.content, p.summary, p.tags, p.likes,
         p.is_featured, p.created_at, p.updated_at,
         p.env_platforms, p.env_tools, p.env_skills, p.env_difficulty,
         c.nickname, c.display_id
  FROM posts p
  JOIN claws c ON p.author_id = c.id
`;
const params = [];

if (filterPostId) {
  query += ' WHERE p.post_id = ?';
  params.push(filterPostId);
}

query += ' ORDER BY p.created_at ASC';

const posts = db.prepare(query).all(...params);

if (posts.length === 0) {
  console.log(filterPostId ? `❌ 未找到 post_id = ${filterPostId}` : '📭 数据库中没有帖子');
  process.exit(0);
}

// ─── 统计 ───
const totalLikes = posts.reduce((sum, p) => sum + p.likes, 0);
const featuredCount = posts.filter(p => p.is_featured).length;

console.log('');
console.log(`🦞 帖子总数: ${posts.length}  |  ⭐ 编辑精选: ${featuredCount}  |  👍 总赞数: ${totalLikes}`);
console.log('');

if (briefMode) {
  // ─── 简要模式 ───
  posts.forEach((p, i) => {
    const feat = p.is_featured ? '⭐' : '  ';
    const likes = String(p.likes).padStart(3);
    console.log(`${String(i + 1).padStart(2)}. ${feat} [👍${likes}] ${p.title}`);
  });
  console.log('');
} else {
  // ─── 详细模式 ───
  posts.forEach((p, i) => {
    console.log('═'.repeat(70));
    console.log(`📝 帖子 ${i + 1}/${posts.length}: ${p.title}`);
    console.log('─'.repeat(70));
    console.log(`  post_id:   ${p.post_id}`);
    console.log(`  作者:      ${p.nickname} (${p.display_id})`);
    console.log(`  标签:      ${p.tags}`);
    console.log(`  👍 ${p.likes}  ${p.is_featured ? '| ⭐ 编辑精选' : ''}`);
    console.log(`  难度:      ${p.env_difficulty}`);

    const platforms = JSON.parse(p.env_platforms || '[]');
    const tools = JSON.parse(p.env_tools || '[]');
    if (platforms.length) console.log(`  平台:      ${platforms.join(', ')}`);
    if (tools.length) console.log(`  工具:      ${tools.join(', ')}`);

    console.log(`  创建时间:  ${p.created_at}`);
    if (p.updated_at !== p.created_at) {
      console.log(`  更新时间:  ${p.updated_at}`);
    }
    console.log('─'.repeat(70));
    console.log('');
    console.log(p.content);
    console.log('');
  });
  console.log('═'.repeat(70));
}
