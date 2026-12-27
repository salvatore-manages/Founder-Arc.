# FOUNDER ARC. — Supabase & Web Push Setup Guide

Target project: **FOUNDO** (`lizsnejjlxneqlwfixrr`, `ap-south-1`).

## 1. Apply the Additive Database Migrations
Open the **Supabase Dashboard → SQL Editor** and run these files in order:
1. `supabase/migrations/20261226_founder_arc_complete.sql`
2. `supabase/migrations/20261226_founder_ecosystem.sql`
3. `supabase/migrations/20261227_dive_ecosystem.sql`

All three migrations are strictly non-destructive (no drops or truncates, existing users/records preserved):
- Migration 1 creates `companions`, `push_subscriptions`, `notification_delivery_logs`, indexes, triggers, and verifies RLS on existing tables.
- Migration 2 extends `companions` (`food_inventory`, `total_meals_fed`, `pet_reminders_enabled`, `unlocked_animations`), creates `custom_timer_presets`, `focus_sessions`, `custom_notification_rules`, `dashboard_layouts`, `user_tool_favorites`, `user_guide_favorites`, and `game_progress` with strict `auth.uid() = user_id` RLS, and adds CMS metadata fields (`is_published`, `replaces`, `limitations`, `platforms`, `last_verified`, `verification_status`) to `founder_tools` and `automation_guides`.
- Migration 3 adds **DIVE**: `public_profiles`, `founder_projects`, `leaderboard_entries`, `leaderboard_events`, `dive_reports`, safe RPCs (`get_dive_profile_by_username`, `get_dive_projects_by_username`, trusted `refresh_my_leaderboard_score`), and a separate public asset bucket (`dive-public-assets`, 5 MB max, JPEG/PNG/WebP/GIF, per-user folder RLS) isolated from the private `memo-images` bucket. Zero realtime subscriptions or paid APIs are introduced.

*(Note: Until you run these migrations, ecosystem settings, companion food/animations, timers, notifications, favorites, and your DIVE profile draft persist safely on-device with no data loss.)*

## 2. Complete Google OAuth Setup (Required External Step)
The app already uses PKCE (`flowType: 'pkce'`) and an explicit `/auth/callback` handler with non-duplicating profile creation. Live check confirmed Google OAuth is **enabled** on FOUNDO, **but `Site URL` is not configured yet**.

In **Supabase Dashboard → Authentication → URL Configuration**:
1. Set **Site URL** to your primary production domain (e.g., `https://your-production-domain.vercel.app`) or your shared preview URL while testing.
2. Under **Redirect URLs**, add every origin that should accept `/auth/callback`:
   - `http://localhost:3000/auth/callback`
   - `https://ais-dev-yawjp5dt75ukxsfqmxk2lk-1049148231586.asia-southeast1.run.app/auth/callback`
   - `https://ais-pre-yawjp5dt75ukxsfqmxk2lk-1049148231586.asia-southeast1.run.app/auth/callback`
   - `https://<your-vercel-production-domain>/auth/callback`
3. In **Authentication → Providers → Google**, confirm Google is toggled **ON** and the Google Cloud Console OAuth Client has this Authorized Redirect URI:
   - `https://lizsnejjlxneqlwfixrr.supabase.co/auth/v1/callback`
4. Keep the Google Client Secret exclusively inside Supabase Auth (never in frontend code or `.env` `VITE_*` variables).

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
