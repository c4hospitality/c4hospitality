# Security Guide

## Core Protections
- **No Secrets in Frontend**: Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are exposed to the browser. `SUPABASE_SERVICE_ROLE_KEY` and `RESEND_API_KEY` remain strictly inside Supabase Edge Function secrets.
- **Row Level Security (RLS)**: Enabled on every table in `public`. Anonymous visitors may only read active hotels, rooms, approved testimonials, and public settings, and insert public enquiries, partner submissions, contact messages, and agent applications.
- **Confidential B2B Rate Isolation**: `hotel_rates` supplier cost columns are restricted to authorized active staff. Approved travel agents read only `public.agent_authorized_rates`, and guest PDF booking vouchers explicitly omit `b2bTariff`.
- **Server-Verified Edge Function**: `supabase/functions/send-notification` requires a valid Supabase Auth Bearer JWT and verifies active staff membership in `public.profiles` before sending emails.
- **Storage Controls**: Public image buckets enforce image MIME types and 5 MB limits. Private document buckets require authenticated access and short-lived signed URLs (`getPrivateDocumentSignedUrl`).
- **Input Validation**: Public forms validate inputs with Zod (`src/lib/validation.ts`) alongside PostgreSQL column constraints.
