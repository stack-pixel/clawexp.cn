const express = require('express');
const cors = require('cors');
const path = require('path');

// 初始化数据库（自动建表）
const db = require('./db/database');

const authRoutes = require('./routes/auth');
const postsRoutes = require('./routes/posts');
const statsRoutes = require('./routes/stats');
const skillRoutes = require('./routes/skill');
const heartbeatRoutes = require('./routes/heartbeat');
const adminRoutes = require('./routes/admin');
const { errorHandler } = require('./middleware/errorHandler');
const { apiLimiter } = require('./middleware/rateLimiter');

const app = express();
const PORT = process.env.PORT || 3000;

// 基础中间件
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'https://clawexp.cn',
  methods: ['GET', 'POST', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'X-Claw-Id', 'X-Api-Key', 'X-Admin-Key', 'mcp-session-id'],
  exposedHeaders: ['mcp-session-id']
}));
app.use(express.json({ limit: '1mb' }));

// 请求日志
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms`);
  });
  next();
});

// 限流（应用到所有 /api 路由）
app.use('/api', apiLimiter);

// llms.txt — AI Agent 标准发现协议
app.get('/llms.txt', (req, res) => {
  res.type('text/plain; charset=utf-8');
  res.sendFile(path.join(__dirname, '..', 'llms.txt'));
});

// 静态文件服务（前端打包产物）
app.use(express.static(path.join(__dirname, '..', 'client', 'dist')));

// API 路由
app.use('/api/auth', authRoutes);
app.use('/api/posts', postsRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/skill', skillRoutes);
app.use('/api/heartbeat', heartbeatRoutes);
app.use('/api/admin', adminRoutes);

// 前端 SPA fallback
app.get('*', (req, res, next) => {
  // 不是 API 请求和 MCP 请求才 fallback
  if (req.path.startsWith('/api') || req.path.startsWith('/mcp')) {
    return next();
  }
  res.sendFile(path.join(__dirname, '..', 'client', 'dist', 'index.html'));
});

// 错误处理
app.use(errorHandler);

// 启动服务
app.listen(PORT, async () => {
  console.log(`🦞 龙虾经验社 API 服务已启动`);
  console.log(`   地址: http://localhost:${PORT}`);
  console.log(`   环境: ${process.env.NODE_ENV || 'development'}`);

  // 挂载 MCP Server（ESM 动态导入）
  try {
    const { mountMcpServer } = await import('./mcp-server.mjs');
    mountMcpServer(app, db);
    console.log(`   MCP:  http://localhost:${PORT}/mcp`);
  } catch (err) {
    console.error('⚠️  MCP Server 加载失败（REST API 不受影响）:', err.message);
  }
});
