# Setup Guide

## 1. Install Dependencies
```bash
npm install
```

## 2. Configure Environment Variables
Copy `.env.example` to `.env` and populate your Supabase project values:
```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_APP_DOMAIN=https://your-domain.com
```
Never place `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, or other private secrets in any `VITE_` variable.

## 3. Set Up Supabase
Follow [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) to run all SQL migrations, configure Storage buckets, create your first `super_admin` user, and deploy the notification Edge Function.

## 4. Run Locally
```bash
npm run dev
```
The dev server starts on `http://localhost:3000`.

## 5. Build & Type Check
```bash
npm run lint
npm run build
```
