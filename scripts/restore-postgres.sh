#!/usr/bin/env sh
set -eu

# Safely restores a compressed PostgreSQL backup into the target database.
# Usage: ./scripts/restore-postgres.sh <backup.sql.gz> [target_db]
# Reads POSTGRES_USER, POSTGRES_DB, POSTGRES_CONTAINER from ENV_FILE (default: ./.env).

if [ $# -lt 1 ]; then
  echo "Usage: $0 <backup.sql.gz> [target_db]" >&2
  exit 1
fi

ENV_FILE="${ENV_FILE:-./.env}"
if [ -f "${ENV_FILE}" ]; then
  while IFS='=' read -r key val; do
    case "${key}" in
      POSTGRES_USER|POSTGRES_DB|POSTGRES_CONTAINER)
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

BACKUP_FILE="$1"
CONTAINER_NAME="${POSTGRES_CONTAINER:-voltgear_postgres_prod}"
DB_USER="${POSTGRES_USER:-postgres}"
DB_NAME="${2:-${POSTGRES_DB:-ecommerce_db}}"

if [ ! -f "${BACKUP_FILE}" ]; then
  echo "ERROR: File not found: ${BACKUP_FILE}" >&2
  exit 1
fi

echo "Restoring ${BACKUP_FILE} into database '${DB_NAME}' inside '${CONTAINER_NAME}'..."
gunzip -c "${BACKUP_FILE}" | docker exec -i "${CONTAINER_NAME}" psql -v ON_ERROR_STOP=1 -U "${DB_USER}" -d "${DB_NAME}"
echo "Restore completed successfully."
