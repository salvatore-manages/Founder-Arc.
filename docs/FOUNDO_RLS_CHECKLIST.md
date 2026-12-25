# FOUNDO RLS & Storage Security Verification Checklist

Run these read-only verification queries in the **FOUNDO Supabase SQL Editor** to confirm ownership isolation and private storage policies. Do not disable RLS on any table.

## 1. Confirm RLS Is Enabled on All 12 Tables
```sql
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN (
    'profiles', 'onboarding_responses', 'dashboard_preferences',
    'goals', 'activities', 'memos', 'memo_images',
    'achievements', 'reminders', 'games_scores',
    'founder_tools', 'automation_guides'
  )
ORDER BY tablename;
```
Every row should show `rowsecurity = true`.

## 2. Inspect Policies on User-Owned Tables
```sql
SELECT tablename, policyname, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;
```
Verify:
- `profiles`: `auth.uid() = id` for SELECT/INSERT/UPDATE.
- `onboarding_responses`, `dashboard_preferences`, `goals`, `activities`, `memos`, `memo_images`, `achievements`, `reminders`, `games_scores`: `auth.uid() = user_id` for all user mutations and reads.
- `founder_tools`, `automation_guides`: read-only (`SELECT`) for public/authenticated users; NO anonymous INSERT/UPDATE/DELETE policies.

## 3. Private Storage Bucket (`memo-images`) Policy Verification
```sql
SELECT id, name, public FROM storage.buckets WHERE name = 'memo-images';
```
Verify `public = false`, and check `storage.objects` policies enforce path prefix ownership:
```sql
(storage.foldername(name))[1] = auth.uid()::text
```
The frontend uploads images to:
```
{user_id}/{memo_id}/{image_id}-{sanitized_filename}
```
and loads them solely via short-lived signed URLs (`3600s` expiry).
