#!/usr/bin/env sh
set -eu

# Automated compressed PostgreSQL backup with retention (default 14 days).
# Usage: ./scripts/backup-postgres.sh [backup_dir]
# Reads POSTGRES_USER, POSTGRES_DB, POSTGRES_CONTAINER from ENV_FILE (default: ./.env).

ENV_FILE="${ENV_FILE:-./.env}"
if [ -f "${ENV_FILE}" ]; then
  while IFS='=' read -r key val; do
    case "${key}" in
      POSTGRES_USER|POSTGRES_DB|POSTGRES_CONTAINER|RETENTION_DAYS)
        val="${val%\"}"
        val="${val#\"}"
        val="${val%\'}"
        val="${val#\'}"
        if [ -z "$(eval echo "\${${key}:-}")" ] && [ -n "${val}" ]; then
          export "${key}=${val}"
        fi
        ;;
    esac
  done < "${ENV_FILE}"
fi

BACKUP_DIR="${1:-./backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
CONTAINER_NAME="${POSTGRES_CONTAINER:-voltgear_postgres_prod}"
DB_USER="${POSTGRES_USER:-postgres}"
DB_NAME="${POSTGRES_DB:-ecommerce_db}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
OUT_FILE="${BACKUP_DIR}/postgres_${DB_NAME}_${TIMESTAMP}.sql.gz"

mkdir -p "${BACKUP_DIR}"

echo "Verifying PostgreSQL container '${CONTAINER_NAME}' and database '${DB_NAME}'..."
docker exec "${CONTAINER_NAME}" pg_isready -U "${DB_USER}" -d "${DB_NAME}" >/dev/null

echo "Creating PostgreSQL backup from container '${CONTAINER_NAME}' (db='${DB_NAME}', user='${DB_USER}'): ${OUT_FILE}"
docker exec "${CONTAINER_NAME}" pg_dump -U "${DB_USER}" -d "${DB_NAME}" --clean --if-exists --no-owner --no-acl | gzip > "${OUT_FILE}"

if [ ! -s "${OUT_FILE}" ]; then
  echo "ERROR: Backup file is empty!" >&2
  exit 1
fi

echo "Pruning backups older than ${RETENTION_DAYS} days..."
find "${BACKUP_DIR}" -type f -name "postgres_${DB_NAME}_*.sql.gz" -mtime +"${RETENTION_DAYS}" -delete

echo "Backup complete: ${OUT_FILE}"
