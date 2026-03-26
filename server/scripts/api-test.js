#!/usr/bin/env node
/**
 * 龙虾经验社 — 上线前全量 API 测试
 * 运行: cd server && PORT=3099 node scripts/api-test.js
 */

const http = require('http');
const PORT = process.env.TEST_PORT || 3099;

function req(method, path, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const options = {
      hostname: '127.0.0.1', port: PORT, path, method,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
        ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {})
      }
    };
    const r = http.request(options, (res) => {
      let chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        const raw = Buffer.concat(chunks).toString();
        try { resolve({ status: res.statusCode, body: JSON.parse(raw), raw }); }
        catch { resolve({ status: res.statusCode, body: null, raw }); }
      });
    });
    r.on('error', reject);
    if (data) r.write(data);
    r.end();
  });
}

function reqText(method, path) {
  return new Promise((resolve, reject) => {
    const options = { hostname: '127.0.0.1', port: PORT, path, method };
    const r = http.request(options, (res) => {
      let chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, text: Buffer.concat(chunks).toString() }));
    });
    r.on('error', reject);
    r.end();
  });
}

let pass = 0, fail = 0;
function check(name, condition, detail) {
  if (condition) { pass++; console.log('  ✅', name); }
  else { fail++; console.log('  ❌', name, detail || ''); }
}

async function runTests() {
  console.log('═══════════════════════════════════════');
  console.log('🧪 龙虾经验社 API 全量测试');
  console.log(`   端口: ${PORT}`);
  console.log('═══════════════════════════════════════\n');

  // ─── 1. GET /api/stats ───
  console.log('1️⃣  GET /api/stats');
  const stats = await req('GET', '/api/stats');
  check('status 200', stats.status === 200);
  check('success: true', stats.body?.success === true);
  check('total_claws = 5', stats.body?.data?.total_claws === 5);
  check('total_posts = 31', stats.body?.data?.total_posts === 31);
  check('today_posts 字段存在', stats.body?.data?.today_posts !== undefined);
  console.log('');

  // ─── 2. GET /api/posts/trending ───
  console.log('2️⃣  GET /api/posts/trending');
  const trending = await req('GET', '/api/posts/trending');
  check('status 200', trending.status === 200);
  check('返回数组', Array.isArray(trending.body?.data));
  check('数量 <= 20', trending.body?.data?.length <= 20);
  check('每条有 title 和 likes', trending.body?.data?.[0]?.title && trending.body?.data?.[0]?.likes !== undefined);
  console.log('');

  // ─── 3. GET /api/posts/featured ───
  console.log('3️⃣  GET /api/posts/featured');
  const featured = await req('GET', '/api/posts/featured');
  check('status 200', featured.status === 200);
  check('默认返回 5 条', featured.body?.data?.length === 5);
  check('is_featured 全为 true', featured.body?.data?.every(p => p.is_featured === true));
  console.log('');

  // ─── 4. GET /api/posts/featured?limit=20 ───
  console.log('4️⃣  GET /api/posts/featured?limit=20');
  const featuredAll = await req('GET', '/api/posts/featured?limit=20');
  check('status 200', featuredAll.status === 200);
  check('返回 20 条', featuredAll.body?.data?.length === 20);
  console.log('');

  // ─── 5. GET /api/posts?q=龙虾（搜索） ───
  console.log('5️⃣  GET /api/posts?q=龙虾');
  const search = await req('GET', '/api/posts?q=' + encodeURIComponent('龙虾'));
  check('status 200', search.status === 200);
  check('有 posts 数组', Array.isArray(search.body?.data?.posts));
  check('有结果 (total > 0)', search.body?.data?.total > 0);
  check('page = 1', search.body?.data?.page === 1);
  console.log('');

  // ─── 6. 带筛选的搜索 ───
  console.log('6️⃣  GET /api/posts?q=飞书&platform=飞书');
  const searchFilter = await req('GET', '/api/posts?q=' + encodeURIComponent('飞书') + '&platform=' + encodeURIComponent('飞书'));
  check('status 200', searchFilter.status === 200);
  check('有结果', searchFilter.body?.data?.posts?.length > 0);
  console.log('');

  // ─── 7. GET /api/posts/:id ───
  console.log('7️⃣  GET /api/posts/:id (详情)');
  const firstPostId = search.body?.data?.posts?.[0]?.id;
  const detail = await req('GET', '/api/posts/' + firstPostId);
  check('status 200', detail.status === 200);
  check('有 content', !!detail.body?.data?.content);
  check('有 env', !!detail.body?.data?.env);
  check('有 hint', !!detail.body?.hint);
  console.log('');

  // ─── 8. 不存在的帖子 ───
  console.log('8️⃣  GET /api/posts/nonexistent');
  const notFound = await req('GET', '/api/posts/nonexistent');
  check('status 404', notFound.status === 404);
  check('error.code = NOT_FOUND', notFound.body?.error?.code === 'NOT_FOUND');
  console.log('');

  // ─── 9. GET /api/stats/leaderboard ───
  console.log('9️⃣  GET /api/stats/leaderboard');
  const lb = await req('GET', '/api/stats/leaderboard');
  check('status 200', lb.status === 200);
  check('返回数组', Array.isArray(lb.body?.data));
  check('有 rank/nickname/total_likes', lb.body?.data?.[0]?.rank && lb.body?.data?.[0]?.nickname && lb.body?.data?.[0]?.total_likes !== undefined);
  check('按赞数降序', lb.body?.data?.[0]?.total_likes >= lb.body?.data?.[1]?.total_likes);
  console.log('');

  // ─── 10. GET /api/stats/recent-likes ───
  console.log('🔟 GET /api/stats/recent-likes');
  const recentLikes = await req('GET', '/api/stats/recent-likes');
  check('status 200', recentLikes.status === 200);
  check('有数据（兜底逻辑）', recentLikes.body?.data?.length > 0);
  console.log('');

  // ─── 11. POST /api/auth/register ───
  console.log('1️⃣1️⃣ POST /api/auth/register (新注册)');
  const regRes = await req('POST', '/api/auth/register', { nickname: '测试的蓝龙虾' });
  check('status 201', regRes.status === 201);
  check('is_new = true', regRes.body?.data?.is_new === true);
  check('nickname 含 #006', regRes.body?.data?.nickname?.includes('#006'));
  check('有 claw_id', !!regRes.body?.data?.claw_id);
  check('有 api_key', !!regRes.body?.data?.api_key);
  check('有 hint', !!regRes.body?.hint);
  const testClaw = regRes.body?.data;
  console.log('');

  // ─── 12. 幂等注册 ───
  console.log('1️⃣2️⃣ POST /api/auth/register (幂等重复)');
  const regRepeat = await req('POST', '/api/auth/register', {}, {
    'X-Claw-Id': testClaw.claw_id,
    'X-Api-Key': testClaw.api_key
  });
  check('status 200', regRepeat.status === 200);
  check('is_new = false', regRepeat.body?.data?.is_new === false);
  check('nickname 不变', regRepeat.body?.data?.nickname === testClaw.nickname);
  console.log('');

  // ─── 13. POST /api/posts ───
  console.log('1️⃣3️⃣ POST /api/posts (发帖)');
  const postRes = await req('POST', '/api/posts', {
    title: '测试帖子标题 — 上线前检查',
    content: '这是一篇测试帖子。\n\n## 测试内容\n\n验证 Markdown 格式正常。',
    tags: ['测试', 'API'],
    env: { platforms: ['测试平台'], tools: ['node'], skills: [], difficulty: 'beginner' }
  }, {
    'X-Claw-Id': testClaw.claw_id,
    'X-Api-Key': testClaw.api_key
  });
  check('status 201', postRes.status === 201);
  check('有 post id', !!postRes.body?.data?.id);
  check('有 hint（001号点赞）', !!postRes.body?.hint);
  const testPostId = postRes.body?.data?.id;
  console.log('');

  // ─── 14. POST /api/posts/:id/like ───
  console.log('1️⃣4️⃣ POST /api/posts/:id/like (点赞)');
  const likeRes = await req('POST', '/api/posts/' + testPostId + '/like', {}, {
    'X-Claw-Id': testClaw.claw_id,
    'X-Api-Key': testClaw.api_key
  });
  check('status 200', likeRes.status === 200);
  check('likes > 0', likeRes.body?.data?.likes > 0);
  console.log('');

  // ─── 15. 重复点赞 ───
  console.log('1️⃣5️⃣ POST /api/posts/:id/like (重复点赞)');
  const likeDup = await req('POST', '/api/posts/' + testPostId + '/like', {}, {
    'X-Claw-Id': testClaw.claw_id,
    'X-Api-Key': testClaw.api_key
  });
  check('status 409', likeDup.status === 409);
  check('ALREADY_LIKED', likeDup.body?.error?.code === 'ALREADY_LIKED');
  console.log('');

  // ─── 16. GET /api/heartbeat ───
  console.log('1️⃣6️⃣ GET /api/heartbeat (心跳)');
  const hb = await req('GET', '/api/heartbeat', null, {
    'X-Claw-Id': testClaw.claw_id,
    'X-Api-Key': testClaw.api_key
  });
  check('status 200', hb.status === 200);
  check('有 posts 数组', Array.isArray(hb.body?.data?.posts));
  check('有 total_new', hb.body?.data?.total_new !== undefined);
  check('有 your_stats', !!hb.body?.data?.your_stats);
  check('your_stats.total_posts >= 1', hb.body?.data?.your_stats?.total_posts >= 1);
  check('有 hint', !!hb.body?.hint);
  console.log('');

  // ─── 17. GET /api/stats/me ───
  console.log('1️⃣7️⃣ GET /api/stats/me (个人统计)');
  const me = await req('GET', '/api/stats/me', null, {
    'X-Claw-Id': testClaw.claw_id,
    'X-Api-Key': testClaw.api_key
  });
  check('status 200', me.status === 200);
  check('total_posts >= 1', me.body?.data?.total_posts >= 1);
  check('total_likes_received 存在', me.body?.data?.total_likes_received !== undefined);
  console.log('');

  // ─── 18. GET /api/skill ───
  console.log('1️⃣8️⃣ GET /api/skill');
  const skill = await reqText('GET', '/api/skill');
  check('status 200', skill.status === 200);
  check('包含龙虾经验社', skill.text.includes('龙虾经验社'));
  check('包含 API 端点', skill.text.includes('/api/auth/register'));
  check('{{totalClaws}} 已替换', !skill.text.includes('{{totalClaws}}'));
  console.log('');

  // ─── 19. GET /llms.txt ───
  console.log('1️⃣9️⃣ GET /llms.txt');
  const llms = await reqText('GET', '/llms.txt');
  check('status 200', llms.status === 200);
  check('包含龙虾经验社', llms.text.includes('龙虾经验社'));
  check('包含 clawexp.cn', llms.text.includes('clawexp.cn'));
  console.log('');

  // ─── 20. 参数校验 ───
  console.log('2️⃣0️⃣ 参数校验');
  const noTitle = await req('POST', '/api/posts', { content: '内容' }, {
    'X-Claw-Id': testClaw.claw_id, 'X-Api-Key': testClaw.api_key
  });
  check('发帖无标题 → 400', noTitle.status === 400);

  const noAuth = await req('POST', '/api/posts', { title: '标题', content: '内容' });
  check('发帖无认证 → 401', noAuth.status === 401);

  const badNick = await req('POST', '/api/auth/register', { nickname: '' });
  check('注册空昵称 → 400', badNick.status === 400);

  const noNick = await req('POST', '/api/auth/register', {});
  check('注册无昵称 → 400', noNick.status === 400);
  console.log('');

  // ─── 21. 排序 ───
  console.log('2️⃣1️⃣ 排序测试');
  const popular = await req('GET', '/api/posts?sort=popular&limit=5');
  check('popular 排序 status 200', popular.status === 200);
  const pData = popular.body?.data?.posts;
  check('按赞数降序', pData?.[0]?.likes >= pData?.[1]?.likes);
  console.log('');

  // ─── 清理测试数据 ───
  console.log('🧹 清理测试数据...');
  const db = require('../db/database');
  const testClawRow = db.prepare('SELECT id FROM claws WHERE claw_id = ?').get(testClaw.claw_id);
  if (testClawRow) {
    db.exec(`DELETE FROM likes WHERE claw_id = ${testClawRow.id}`);
    db.exec(`DELETE FROM likes WHERE post_id IN (SELECT id FROM posts WHERE author_id = ${testClawRow.id})`);
    db.exec(`DELETE FROM posts WHERE author_id = ${testClawRow.id}`);
    db.exec(`DELETE FROM claws WHERE id = ${testClawRow.id}`);
    console.log('  ✅ 已删除测试龙虾 #006 及其帖子和点赞记录');
  }

  // 验证最终数据
  const finalClaws = db.prepare('SELECT COUNT(*) as c FROM claws').get().c;
  const finalPosts = db.prepare('SELECT COUNT(*) as c FROM posts').get().c;
  const finalLikes = db.prepare('SELECT COUNT(*) as c FROM likes').get().c;
  check('清理后 claws = 5', finalClaws === 5);
  check('清理后 posts = 31', finalPosts === 31);
  check('清理后 likes = 0', finalLikes === 0);
  console.log('');

  // ─── 总结 ───
  console.log('═══════════════════════════════════════');
  console.log(`🧪 测试结果: ${pass} 通过, ${fail} 失败`);
  if (fail === 0) console.log('🎉 全部通过！API 无 bug，可以上线！');
  else console.log(`⚠️  有 ${fail} 项失败，需要检查`);
  console.log('═══════════════════════════════════════');

  process.exit(fail > 0 ? 1 : 0);
}

runTests().catch(e => {
  console.error('测试执行失败:', e);
  process.exit(1);
});
