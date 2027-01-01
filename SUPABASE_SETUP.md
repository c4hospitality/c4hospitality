# Supabase Setup Guide

## 1. Create Project
1. Sign in to [Supabase](https://supabase.com/dashboard) and create a new project in your preferred region (e.g., `ap-south-1` Mumbai or `ap-southeast-1` Singapore).
2. Under **Project Settings → API**, copy:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon public key** → `VITE_SUPABASE_ANON_KEY`

## 2. Run SQL Migrations
Open the **SQL Editor** in Supabase and run the five files in `supabase/migrations/` in exact order:
1. `20270101000001_initial_schema.sql` — Creates all tables, constraints, indexes, and `updated_at` triggers.
2. `20270101000002_rls_and_functions.sql` — Enables Row Level Security on every table, creates safe views (`public_company_settings`, `agent_authorized_rates`), and defines initial helpers.
3. `20270101000003_storage_buckets.sql` — Creates public media buckets (`hotel-images`, `room-images`, `website-media`) and private document buckets (`booking-documents`, `customer-documents`, `company-documents`) with MIME/size limits and access policies.
4. `20270101000004_seed_initial_data.sql` — Seeds RBAC roles, meal plans, default settings, page copy, and the 3 initial portfolio hotels (without fabricated ratings or amenities).
5. `20270101000005_atomic_workflows_and_security.sql` — Drops legacy `confirm_booking_atomic` overload, adds hardened atomic booking/payment/cancellation RPCs with advisory ref locks, rate-history audit trigger, notification triggers, explicit privilege revocations, and tightened RLS policies.

## 3. Create Your First Super Admin User
1. Go to **Authentication → Users → Add User** and create an email/password account (e.g., `c4reservation@gmail.com`).
2. Copy the user's UUID from the table and run in SQL Editor:
```sql
INSERT INTO public.profiles (id, email, display_name, role_code, is_active)
VALUES ('<USER-UUID>', 'c4reservation@gmail.com', 'C4 Administrator', 'super_admin', true)
ON CONFLICT (id) DO UPDATE
SET role_code = 'super_admin', is_active = true;
```
3. Sign in at `/admin`.

## 4. Deploy the Notification Edge Function (Optional)
Using the Supabase CLI:
```bash
supabase secrets set RESEND_API_KEY=your_resend_key
supabase secrets set NOTIFICATION_FROM_EMAIL=reservations@your-domain.com
supabase secrets set ALLOWED_ORIGIN=https://your-domain.com
supabase functions deploy send-notification
```
The Edge Function requires a verified Supabase staff JWT and logs every sent email in `public.email_logs`.
