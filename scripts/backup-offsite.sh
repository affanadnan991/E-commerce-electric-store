#!/usr/bin/env sh
set -eu

# Automated encrypted off-site PostgreSQL backup using GPG (AES-256) + rclone.
# Usage:
#   BACKUP_PASSPHRASE_FILE=/etc/voltgear/backup.pass \
#   OFFSITE_REMOTE=b2:voltgear-backups/postgres \
#   ./scripts/backup-offsite.sh /var/backups/voltgear
#
# Security:
# - Never pass the passphrase on the CLI or store it in scripts/logs.
# - Store the passphrase in a root-only file (`chmod 600 /etc/voltgear/backup.pass`).

BACKUP_DIR="${1:-/var/backups/voltgear}"
PASSPHRASE_FILE="${BACKUP_PASSPHRASE_FILE:-/etc/voltgear/backup.pass}"
OFFSITE_REMOTE="${OFFSITE_REMOTE:-}"

if [ -z "${OFFSITE_REMOTE}" ]; then
  echo "ERROR: OFFSITE_REMOTE is required (e.g. remote:bucket/path)." >&2
  exit 1
fi

if [ ! -f "${PASSPHRASE_FILE}" ]; then
  echo "ERROR: Passphrase file not found: ${PASSPHRASE_FILE}" >&2
  exit 1
fi

# Verify passphrase file is not group/world-readable
PERMS="$(stat -c '%a' "${PASSPHRASE_FILE}" 2>/dev/null || stat -f '%Lp' "${PASSPHRASE_FILE}")"
case "${PERMS}" in
  600|400) ;;
  *)
    echo "ERROR: Passphrase file ${PASSPHRASE_FILE} permissions (${PERMS}) are too permissive. Run: chmod 600 ${PASSPHRASE_FILE}" >&2
    exit 1
    ;;
esac

SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
"${SCRIPT_DIR}/backup-postgres.sh" "${BACKUP_DIR}"

LATEST_BACKUP="$(ls -1t "${BACKUP_DIR}"/postgres_*.sql.gz | head -n 1)"
if [ -z "${LATEST_BACKUP}" ] || [ ! -s "${LATEST_BACKUP}" ]; then
  echo "ERROR: No valid backup archive found in ${BACKUP_DIR}." >&2
  exit 1
fi

ENCRYPTED_FILE="${LATEST_BACKUP}.gpg"
echo "Encrypting ${LATEST_BACKUP} -> ${ENCRYPTED_FILE} (AES-256)..."
gpg --batch --yes --symmetric --cipher-algo AES256 \
  --passphrase-file "${PASSPHRASE_FILE}" \
  --output "${ENCRYPTED_FILE}" \
  "${LATEST_BACKUP}"

if [ ! -s "${ENCRYPTED_FILE}" ]; then
  echo "ERROR: Encrypted archive is empty!" >&2
  exit 1
fi

REMOTE_TARGET="${OFFSITE_REMOTE}/$(basename "${ENCRYPTED_FILE}")"
echo "Uploading encrypted backup to ${REMOTE_TARGET}..."
rclone copyto "${ENCRYPTED_FILE}" "${REMOTE_TARGET}"

echo "Verifying remote upload..."
LOCAL_SIZE="$(wc -c < "${ENCRYPTED_FILE}" | tr -d ' ')"
REMOTE_SIZE="$(rclone size --json "${REMOTE_TARGET}" | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.bytes ?? 0)")"
if [ "${REMOTE_SIZE}" != "${LOCAL_SIZE}" ]; then
  echo "ERROR: Remote verification failed (local=${LOCAL_SIZE} bytes, remote=${REMOTE_SIZE} bytes)." >&2
  exit 1
fi

echo "Off-site encrypted backup verified (${REMOTE_SIZE} bytes): ${REMOTE_TARGET}"
