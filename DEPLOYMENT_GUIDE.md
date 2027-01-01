# Deployment Guide

## 1. Build for Production
```bash
npm run lint
npm run build
```
The compiled static SPA is written to `dist/`.

## 2. Environment Variables
Configure the following in your hosting provider (or `.env` before running `npm run build` for static hosts):
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_APP_DOMAIN` (canonical public domain, e.g., `https://c4hospitality.com`)

## 3. SPA Routing Fallback
Because routes like `/hotels/greenos-hotel`, `/b2b`, and `/admin` are handled client-side, configure your host to serve `index.html` for all non-file paths.

### Hostinger / Apache (`.htaccess` inside `public_html/`)
```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /
  RewriteRule ^index\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /index.html [L]
</IfModule>
```

### Vercel
A `vercel.json` configuration file is included with Vite build settings, SPA routing rewrites, security headers, and long-term asset caching.
1. Ensure `package-lock.json` is committed to Git so Vercel performs deterministic installs.
2. In Vercel **Project Settings → General**, keep Node.js on **22.x** (requires `>=22.12.0` per `package.json` `engines` and `.nvmrc` for Vite 8 and `@supabase/supabase-js`).
3. In **Project Settings → Environment Variables**, add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_APP_DOMAIN`
4. Redeploy from the latest commit.

## 4. Supabase Post-Deploy Checklist
- Add your production domain to **Authentication → URL Configuration → Site URL** and **Redirect URLs** in Supabase (required for password reset links).
- Confirm `ALLOWED_ORIGIN` secret on `send-notification` matches your production domain.
- Verify `/admin` login and test a reservation enquiry end-to-end.
