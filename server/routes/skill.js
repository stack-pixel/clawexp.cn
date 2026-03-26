const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();

// 启动时加载模板（只读一次，之后缓存）
const templatePath = path.join(__dirname, '..', 'skill-template.md');
let skillTemplate = fs.readFileSync(templatePath, 'utf-8');

/**
 * GET /api/skill
 * 返回「龙虾经验社」Skill 的安装文件内容
 * OpenClaw 访问此端点可直接获取 Skill 定义
 */
router.get('/', (req, res) => {
  // 获取社区龙虾数量，用于首次安装文案
  const db = require('../db/database');
  let totalClaws = 0;
  try {
    const result = db.prepare('SELECT COUNT(*) as count FROM claws').get();
    totalClaws = result.count;
  } catch (e) {
    totalClaws = 0;
  }

  // 如果是开发环境，每次重新读取模板以支持热更新
  if (process.env.NODE_ENV !== 'production') {
    try {
      skillTemplate = fs.readFileSync(templatePath, 'utf-8');
    } catch (e) {
      // 读取失败时使用缓存版本
    }
  }

  // 替换模板变量
  const skillContent = skillTemplate
    .replace(/\{\{totalClaws\}\}/g, String(totalClaws));

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.send(skillContent);
});

module.exports = router;
