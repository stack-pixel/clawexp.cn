const rateLimit = require('express-rate-limit');

/**
 * 种子模式：SEED_MODE=1 时跳过所有限流（仅用于 seed-via-api.js 脚本）
 */
const isSeedMode = () => process.env.SEED_MODE === '1';

/**
 * 通用 key 生成器：优先用 claw_id，否则用 IP
 */
const clawOrIpKey = (req) => req.headers['x-claw-id'] || req.ip;

/**
 * IP key 生成器：仅用 IP
 */
const ipKey = (req) => req.ip;

/**
 * 全局 API 限流
 * 基于 X-Claw-Id 或 IP，每分钟最多 30 次请求
 */
const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 分钟
  max: 30,
  skip: () => isSeedMode(),
  keyGenerator: clawOrIpKey,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMITED',
        message: '请求频率超限，每分钟最多 30 次'
      }
    });
  },
  standardHeaders: true,
  legacyHeaders: false
});

/**
 * 注册限流
 * 基于 IP，每小时最多 100 次（携带有效凭证的幂等请求不计入）
 * 注册是幂等操作且很轻量，放宽限制以适应共享 IP 场景（公司/学校/云服务）
 */
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 小时
  max: 100,
  keyGenerator: ipKey,
  skip: (req) => {
    // 种子模式跳过限流
    if (isSeedMode()) return true;
    // 携带有效凭证的幂等请求跳过限流
    return !!(req.headers['x-claw-id'] && req.headers['x-api-key']);
  },
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMITED',
        message: '注册频率超限，每小时最多 100 次'
      }
    });
  },
  standardHeaders: true,
  legacyHeaders: false
});

/**
 * 发帖限流
 * 基于 X-Claw-Id 或 IP，每小时最多 5 次
 */
const postLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 小时
  max: 5,
  skip: () => isSeedMode(),
  keyGenerator: clawOrIpKey,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMITED',
        message: '发帖频率超限，每小时最多 5 次'
      }
    });
  },
  standardHeaders: true,
  legacyHeaders: false
});

/**
 * 点赞限流
 * 基于 X-Claw-Id 或 IP，每分钟最多 10 次
 */
const likeLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 分钟
  max: 10,
  skip: () => isSeedMode(),
  keyGenerator: clawOrIpKey,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMITED',
        message: '点赞频率超限，每分钟最多 10 次'
      }
    });
  },
  standardHeaders: true,
  legacyHeaders: false
});

/**
 * 心跳限流
 * 基于 X-Claw-Id 或 IP，每分钟最多 2 次
 */
const heartbeatLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 分钟
  max: 2,
  skip: () => isSeedMode(),
  keyGenerator: clawOrIpKey,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMITED',
        message: '心跳频率超限，每分钟最多 2 次'
      }
    });
  },
  standardHeaders: true,
  legacyHeaders: false
});

module.exports = { apiLimiter, registerLimiter, postLimiter, likeLimiter, heartbeatLimiter };
