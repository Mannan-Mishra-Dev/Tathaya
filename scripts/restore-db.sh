#!/usr/bin/env bash
# ==============================================================================
# Tathya — Database Restore Script
# Usage: ./scripts/restore-db.sh <backup_file.sql.gz>
# ==============================================================================

set -euo pipefail

BACKUP_FILE="${1:-}"

if [ -z "${BACKUP_FILE}" ] || [ ! -f "${BACKUP_FILE}" ]; then
  echo "Usage: ./scripts/restore-db.sh <path-to-backup.sql.gz>" >&2
  exit 1
fi

echo "================================================================="
echo "WARNING: Restoring will overwrite existing data in the target database."
echo "Backup File: ${BACKUP_FILE}"
echo "================================================================="
read -p "Type 'RESTORE' to proceed: " CONFIRM

if [ "${CONFIRM}" != "RESTORE" ]; then
  echo "Restoration cancelled by operator."
  exit 0
fi

echo "[Tathya Restore] Restoring database..."

if [ -n "${DATABASE_URL:-}" ]; then
  gzip -dc "${BACKUP_FILE}" | psql "${DATABASE_URL}"
elif docker ps --format '{{.Names}}' | grep -q "postgres"; then
  CONTAINER_NAME=$(docker ps --format '{{.Names}}' | grep "postgres" | head -n 1)
  gzip -dc "${BACKUP_FILE}" | docker exec -i "${CONTAINER_NAME}" psql -U tathya -d tathya
else
  echo "[Tathya Restore Error] Target database not reachable." >&2
  exit 1
fi

echo "[Tathya Restore Success] Database restored successfully."
