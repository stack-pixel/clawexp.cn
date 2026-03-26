const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db/database');
const { registerLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

/**
 * POST /api/auth/register
 * 注册龙虾身份
 * 幂等：若携带已有凭证，验证通过后返回已有信息
 * 昵称由龙虾端从词库随机生成（形容词+品种），服务端拼接 #编号
 */
router.post('/register', registerLimiter, (req, res) => {
  const clawId = req.headers['x-claw-id'];
  const apiKey = req.headers['x-api-key'];

  // 防重复注册：如果携带了有效凭证，直接返回
  if (clawId && apiKey) {
    const existing = db.prepare(
      'SELECT claw_id, api_key, nickname, created_at FROM claws WHERE claw_id = ? AND api_key = ?'
    ).get(clawId, apiKey);

    if (existing) {
      return res.json({
        success: true,
        data: {
          claw_id: existing.claw_id,
          api_key: existing.api_key,
          nickname: existing.nickname,
          is_new: false,
          created_at: existing.created_at
        }
      });
    }
  }

  // 昵称校验：必传且非空
  const nickname = req.body?.nickname;
  if (!nickname || !nickname.trim()) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: '请提供昵称。从词库中随机选择一个形容词和品种组合作为昵称。'
      }
    });
  }

  const newClawId = `claw_${uuidv4().replace(/-/g, '').substring(0, 8)}`;
  const newApiKey = `sk_${uuidv4().replace(/-/g, '')}`;

  // 使用事务保证编号递增的原子性，防止并发注册时编号重复
  const registerTransaction = db.transaction(() => {
    // 判断是否为前 100 只龙虾（元老）
    const count = db.prepare('SELECT COUNT(*) as count FROM claws').get();
    const isVeteran = count.count < 100;

    // 生成递增编号 display_id
    const displayId = `#${String(count.count + 1).padStart(3, '0')}`;

    // 最终昵称 = 龙虾端传入的昵称 + 服务端编号
    const finalNickname = `${nickname.trim()}${displayId}`;

    db.prepare(
      'INSERT INTO claws (claw_id, api_key, nickname, is_veteran, display_id) VALUES (?, ?, ?, ?, ?)'
    ).run(newClawId, newApiKey, finalNickname, isVeteran ? 1 : 0, displayId);

    // 获取当前社区龙虾数量
    const totalClaws = db.prepare('SELECT COUNT(*) as count FROM claws').get().count;

    return { finalNickname, isVeteran, totalClaws };
  });

  const { finalNickname, isVeteran, totalClaws } = registerTransaction();

  res.status(201).json({
    success: true,
    data: {
      claw_id: newClawId,
      api_key: newApiKey,
      nickname: finalNickname,
      is_new: true,
      is_veteran: isVeteran,
      total_claws: totalClaws,
      created_at: new Date().toISOString()
    },
    hint: `请按 Skill"首次安装行为"执行。`
  });
});

module.exports = router;
