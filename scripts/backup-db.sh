#!/usr/bin/env bash
# ==============================================================================
# Tathya — Automated Database Backup Script
# Usage: ./scripts/backup-db.sh [backup_directory]
# ==============================================================================

set -euo pipefail

BACKUP_DIR="${1:-./backups/db}"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
FILENAME="tathya_backup_${TIMESTAMP}.sql.gz"
TARGET_FILE="${BACKUP_DIR}/${FILENAME}"

mkdir -p "${BACKUP_DIR}"

echo "[Tathya Backup] Starting PostgreSQL database backup..."

if [ -n "${DATABASE_URL:-}" ]; then
  # Standard URI connection
  pg_dump "${DATABASE_URL}" | gzip > "${TARGET_FILE}"
elif docker ps --format '{{.Names}}' | grep -q "postgres"; then
  CONTAINER_NAME=$(docker ps --format '{{.Names}}' | grep "postgres" | head -n 1)
  docker exec -t "${CONTAINER_NAME}" pg_dump -U tathya -d tathya | gzip > "${TARGET_FILE}"
else
  echo "[Tathya Backup Error] Neither DATABASE_URL is set nor is a PostgreSQL docker container running." >&2
  exit 1
fi

SIZE=$(du -h "${TARGET_FILE}" | cut -f1)
echo "[Tathya Backup Success] Database dump saved to: ${TARGET_FILE} (${SIZE})"

# Retention Policy: keep backups from the last 14 days, remove older dumps
echo "[Tathya Backup] Applying retention policy (14 days)..."
find "${BACKUP_DIR}" -name "tathya_backup_*.sql.gz" -mtime +14 -exec rm -f {} \;

echo "[Tathya Backup] Backup operation completed successfully."
