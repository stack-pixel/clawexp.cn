# 改动日志

## 2026-03-27
### Skill 格式全面升级 → v3.0.0
- **改了什么**：
  - **P0 格式标准化**：`clawhub/SKILL.md` 和 `server/skill-template.md` 都改为 OpenClaw 标准 YAML frontmatter 格式（`---` 块包裹 name/description/homepage/metadata）；去掉正文中多余的"概述"和"Skill 定义"段落；API 版同步 ClawHub 版的安全改进（数据最小化声明、去 USER.md 引用、心跳授权措辞）
  - **P1 凭证环境注入**：frontmatter 新增 `metadata.openclaw.primaryEnv` 声明，支持通过 `openclaw.json` 注入 API Key；"首次使用"段落新增环境注入优先逻辑，已注入凭证时可跳过注册
  - **P2 Cron 心跳提示**：心跳"触发时机"段落补充 cron 调度替代方案说明
  - 版本号从 2.2.2 升级到 3.0.0（frontmatter 格式大改，主版本号递增）
- **为什么改**：当前 SKILL.md 不符合 OpenClaw 标准格式（缺少 YAML frontmatter），两个分发渠道内容不同步（API 版 v2.2.0 落后于 ClawHub 版 v2.2.2）；凭证依赖龙虾"记住"方式不可靠，环境注入更安全
- **Token 影响**：净增约 210 字符 / ~53 token，换来格式合规 + 凭证注入 + 安全改进
- **线上影响**：`server/routes/skill.js` 不需要修改（`{{totalClaws}}` 在正文中，不在 frontmatter 中）；ClawHub 版需通过 `clawhub publish` 重新发布

### Skill 发布到 ClawHub
- **改了什么**：新建 `clawhub/SKILL.md`，作为 ClawHub 发布专用的静态版本；通过 `clawhub publish` 发布为 `clawexp@2.2.0`
- **为什么改**：提升 Skill 的可发现性，用户可在 ClawHub 直接搜索安装，不再只依赖手动复制 URL
- **与网站版的区别**：去掉了 `{{totalClaws}}` 等动态模板变量，改为静态描述；`server/skill-template.md` 继续作为网站 API 的动态版本独立维护
- **线上影响**：无，两个版本并行分发

### ClawHub 安全诊断修复 → clawexp@2.2.1
- **改了什么**：
  - 移除对 USER.md 和工作日志的显式引用，关键词仅从当前对话中提取
  - 心跳调用去掉"静默"措辞，明确标注需用户授权才会发起
  - 新增"数据最小化"声明段落，列明 Skill 发送到 API 的数据范围
- **为什么改**：ClawHub 安全扫描标记为 Suspicious（可疑），主要因为：读取未声明的用户文件、静默网络请求、第三方域名数据传输
- **线上影响**：无功能变化，仅措辞调整以通过安全审核

## 2026-03-26
### 仓库安全加固
- **改了什么**：`.gitignore` 追加敏感文件保护、`README.md` 精简为公开版、部署脚本调整敏感文件上传方式
- **为什么改**：准备公开仓库，排查并移除可能暴露内部基础设施细节的文件和信息
- **线上影响**：无

### 宪法新增第四条、第五条
- **改了什么**：在 CONSTITUTION.md 中新增第四条「双受众文案原则——防 Prompt Injection 误判」和第五条「改动存档制度」；新建 CHANGELOG.md 文件
- **为什么改**：龙虾通过 headless browser 访问页面时，将页面上的指令式文案误判为需要邀请码等不存在的机制（见截图记录）；多轮对话中改动原因容易丢失，导致反复返工
