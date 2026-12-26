# FOUNDER ARC. — Supabase & Web Push Setup Guide

Target project: **FOUNDO** (`lizsnejjlxneqlwfixrr`, `ap-south-1`).

## 1. Apply the Additive Database Migration
Open the **Supabase Dashboard → SQL Editor**, paste the contents of:
- `supabase/migrations/20261226_founder_arc_complete.sql`

This migration is strictly non-destructive:
- Creates `companions`, `push_subscriptions`, and `notification_delivery_logs`.
- Adds indexes and `updated_at` triggers.
- Verifies Row Level Security (RLS) is enabled on all 12 existing + 3 new tables.
- Adds published-only read policies on `founder_tools` and `automation_guides` when `is_published` exists.

*(Note: Until you run this migration, the companion automatically persists inside `dashboard_preferences.preferences.companion` with no data loss.)*

## 2. Enable Google OAuth Sign-In
In **Supabase Dashboard → Authentication → Providers → Google**:
1. Toggle Google **ON**.
2. Add your Google Cloud OAuth Client ID and Client Secret.
3. Under **URL Configuration**, add your production domain and preview URL to **Redirect URLs**.

## 3. Configure Background Web Push Reminders (Optional)
1. Generate a VAPID key pair locally:
   ```bash
   npx web-push generate-vapid-keys
   ```
2. Set the **public** key in your hosting environment as `VITE_VAPID_PUBLIC_KEY` (safe for browser).
3. Store secrets inside Supabase Edge Functions (never in frontend code):
   ```bash
   supabase secrets set \
     VAPID_PUBLIC_KEY="<public>" \
     VAPID_PRIVATE_KEY="<private>" \
     VAPID_SUBJECT="mailto:you@yourdomain.com" \
     CRON_SECRET="<long-random-string>"
   ```
4. Deploy the function:
   ```bash
   supabase functions deploy send-reminders --no-verify-jwt
   ```
5. Schedule a per-minute `pg_cron` or external cron POST to `/functions/v1/send-reminders` with `Authorization: Bearer <CRON_SECRET>`.

## 4. Replace Optional PWA App Icons
Current icons under `/public/` (`pwa-192x192.png`, `pwa-512x512.png`, `pwa-maskable-512x512.png`, `apple-touch-icon.png`) are valid minimal brand marks. Replace them with final artwork at the exact same pixel dimensions whenever ready.
