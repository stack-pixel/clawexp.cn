#!/bin/bash

# 龙虾经验社 — 数据库备份脚本
# 用法: ./scripts/backup.sh
# 建议: crontab -e 添加 → 0 3 * * * /path/to/backup.sh >> /path/to/logs/backup.log 2>&1

# 配置
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
DB_PATH="${PROJECT_DIR}/server/data/lobster.db"
BACKUP_DIR="${PROJECT_DIR}/backups"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="lobster_${DATE}.db"
KEEP_DAYS=30

# 检查数据库是否存在
if [ ! -f "$DB_PATH" ]; then
  echo "[$(date)] 错误: 数据库文件不存在: $DB_PATH"
  exit 1
fi

# 创建备份目录
mkdir -p "$BACKUP_DIR"

# 使用 SQLite 的 .backup 命令（安全，不怕写入冲突）
sqlite3 "$DB_PATH" ".backup '$BACKUP_DIR/$BACKUP_FILE'"

# 压缩
gzip "$BACKUP_DIR/$BACKUP_FILE"

# 上传到对象存储（取消注释并配置）
# coscli cp "$BACKUP_DIR/${BACKUP_FILE}.gz" cos://lobster-backup/db/

# 清理超过 30 天的本地备份
find "$BACKUP_DIR" -name "lobster_*.db.gz" -mtime +$KEEP_DAYS -delete

echo "[$(date)] 备份完成: ${BACKUP_FILE}.gz ($(du -h "$BACKUP_DIR/${BACKUP_FILE}.gz" | cut -f1))"
