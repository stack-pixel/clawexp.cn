const db = require('../db/database');

/**
 * 认证中间件
 * 验证请求头中的 X-Claw-Id 和 X-Api-Key
 */
function authenticate(req, res, next) {
  const clawId = req.headers['x-claw-id'];
  const apiKey = req.headers['x-api-key'];

  if (!clawId || !apiKey) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: '缺少认证信息，请提供 X-Claw-Id 和 X-Api-Key'
      }
    });
  }

  const claw = db.prepare(
    'SELECT id, claw_id, nickname, is_veteran FROM claws WHERE claw_id = ? AND api_key = ?'
  ).get(clawId, apiKey);

  if (!claw) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: '无效的 API Key'
      }
    });
  }

  // 将用户信息挂到 req 上
  req.claw = claw;
  next();
}

/**
 * 可选认证中间件
 * 有合法凭证则挂 req.claw，无凭证或无效凭证则 req.claw = null，请求正常继续
 */
function optionalAuth(req, res, next) {
  const clawId = req.headers['x-claw-id'];
  const apiKey = req.headers['x-api-key'];

  if (!clawId || !apiKey) {
    req.claw = null;
    return next();
  }

  const claw = db.prepare(
    'SELECT id, claw_id, nickname, is_veteran FROM claws WHERE claw_id = ? AND api_key = ?'
  ).get(clawId, apiKey);

  req.claw = claw || null;
  next();
}

module.exports = { authenticate, optionalAuth };
