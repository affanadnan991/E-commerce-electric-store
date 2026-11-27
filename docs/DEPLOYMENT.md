# Production Deployment & Backup Guide

## Pre-Deployment Checklist
1. Copy `.env.example` to `.env` on the production server and set strong values for:
   - `DATABASE_URL`
   - `APP_URL` (HTTPS URL, e.g. `https://store.yourdomain.pk`)
   - `SESSION_SECRET` (minimum 32 random bytes)
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
   - `PAYMENT_GATEWAY_PROVIDER` and `PAYMENT_WEBHOOK_SECRET` (keep `ONLINE_PAYMENT_ENABLED="false"` until merchant credentials are verified)
2. Run database migrations and initial RBAC/catalog seed:
   ```sh
   npx prisma migrate deploy
   npm run db:seed
   ```
3. Immediately change the seeded `OWNER` password after first login.

## Option A — Managed Platform (Lowest Ops)
- **App:** Vercel or Railway (`npm run build` / `npm start`)
- **Database:** Neon or Supabase PostgreSQL (enable automated daily snapshots)
- **Media:** Cloudinary CDN

## Option B — Single Docker VPS + Cloudflare (Recommended Budget Control)
- **Server:** 2 vCPU / 4 GB RAM VPS (Hetzner / DigitalOcean) behind Cloudflare SSL & WAF.
- **Launch:**
  ```sh
  docker compose -f docker-compose.prod.yml up -d --build
  docker compose -f docker-compose.prod.yml exec app npx prisma migrate deploy
  ```
- **Automated Daily Backups (cron):**
  ```cron
  0 3 * * * /path/to/app/scripts/backup-postgres.sh /var/backups/voltgear >> /var/log/vg-backup.log 2>&1
  ```
  Sync `/var/backups/voltgear` offsite to Backblaze B2 or Cloudflare R2 and test restoration quarterly with `scripts/restore-postgres.sh`.
