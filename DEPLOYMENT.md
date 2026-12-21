# TurfCraft Power Equipment — GitHub CI/CD & Hostinger Deployment Guide

This project is a full-stack **Next.js 15 (App Router)** + **TypeScript** + **Supabase** e-commerce application. Because it uses Server-Side Rendering (SSR), Server Actions, API routes (`/api/health`, `/api/feeds/google-merchant.xml`), and future payment webhooks, it must run as a **Node.js Web App** (not PHP-only static hosting).

---

## 1. Automated CI Pipeline (GitHub Actions)

A ready-to-enable GitHub Actions CI workflow is saved at [`docs/github-actions-ci.yml`](docs/github-actions-ci.yml). Once enabled at `.github/workflows/ci.yml` (via GitHub's Actions tab or after running `gh auth refresh -s workflow`), every `git push` or Pull Request to `main` automatically runs:
1. `npm ci`
2. `npm run typecheck` (`tsc --noEmit`)
3. `npm run lint` (`next lint`)
4. `npm run build` (`next build`)

---

## 2. Connecting Hostinger for Automatic Deployments (CD)

### Option A — Hostinger Managed Node.js Web Apps (hPanel — Recommended)
*(Requires a Hostinger Business / Cloud Web Hosting plan with Node.js Web Apps enabled.)*

1. Log in to **Hostinger hPanel** → **Websites** → **Add Website** → **Node.js Web App**.
2. Click **Import Git Repository** and authorize GitHub (`Legend281`).
3. Select the private repository: **`Legend281/turfcraft-power-equipment`** and branch **`main`**.
4. Configure build settings:
   - **Framework Preset:** `Next.js`
   - **Node.js Version:** `22.x` (minimum `20.9+`)
   - **Root Directory:** `./`
   - **Build Command:** `npm run build`
   - **Start Command:** `npm run start`
5. Add **Environment Variables** in Hostinger hPanel (start with these now, add Supabase/MoonPay/Resend keys in Phases 4–6):
   ```env
   NEXT_PUBLIC_SITE_URL=https://your-real-domain.com
   NEXT_PUBLIC_APP_ENV=production
   PAYMENT_PROVIDER_MODE=sandbox
   ```
6. Click **Deploy**.
7. Enable **Auto-Deploy on Git Push** for `main`. From this point forward, every push we make to `main` automatically rebuilds and deploys your live site!

### Option B — Hostinger VPS (Ubuntu / Coolify / Dokploy)
If you are using a **Hostinger VPS**:
1. Use **Coolify** (available as a 1-click template in Hostinger VPS) or **PM2 + Nginx**.
2. Connect GitHub private repo `Legend281/turfcraft-power-equipment` (`main` branch).
3. Set Build Pack to **Nixpacks** (Node 22), Build Command `npm run build`, Start Command `npm run start`, Port `3000`.
4. Add the environment variables above and enable GitHub webhook auto-deploy.

---

## 3. Post-Deploy Health Verification

Once Hostinger finishes deploying, verify these live URLs:
- `https://your-domain.com/` — Storefront homepage
- `https://your-domain.com/api/health` — Returns `{ "ok": true }`
- `https://your-domain.com/sitemap.xml` — Dynamic XML sitemap for Google Search Console
- `https://your-domain.com/robots.txt` — Search engine crawl rules
- `https://your-domain.com/api/feeds/google-merchant.xml` — Google Shopping XML feed
