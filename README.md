# Vectoremovals — UK Removals, Storage & Google Ads Platform

Full-stack **Next.js (App Router) + TypeScript + Tailwind CSS + Prisma** website built for **Vectoremovals (Moving • Storage • Solutions)**.

---

## 1. Quick Start (Windows PowerShell)

> Note: If PowerShell blocks `npm`, use `npm.cmd` and `npx.cmd`.

```powershell
npm.cmd install
npx.cmd prisma generate
npx.cmd prisma db push
npm.cmd run dev
```

Open **http://localhost:3000** in your browser.

---

## 2. How to Add Your Real Business Details

Edit **one file**: [`src/config/brand.ts`](src/config/brand.ts)
- Replace `phoneDisplay`, `phoneHref`, `whatsappNumber`, `whatsappDisplay`, and `email`
- Add your real UK `companyNumber`, `registeredAddress`, and `googleReviewUrl`

---

## 3. Staff Leads Inbox & CSV Export (`/admin`)

- Visit **`http://localhost:3000/admin`**
- Default local password in `.env`: `vectoremovals-admin` *(change `ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET` before deploying live!)*
- View incoming quotes and callbacks, call or WhatsApp customers in one click, update lead status (`NEW` → `CONTACTED` → `QUOTED` → `BOOKED` → `LOST`), and click **Export CSV for Marketer** to download all leads including Google Ads `gclid` and UTM campaign data.

---

## 4. Connecting Google Ads & Lead Notifications (When Ready)

All marketing tracking hooks are built in quietly behind `.env` variables:

1. **Google Tag Manager / Google Analytics 4 / Google Ads**
   - Add `NEXT_PUBLIC_GTM_ID`, `NEXT_PUBLIC_GA4_ID`, `NEXT_PUBLIC_GOOGLE_ADS_ID`, `NEXT_PUBLIC_GOOGLE_ADS_QUOTE_LABEL`, and `NEXT_PUBLIC_GOOGLE_ADS_CALL_LABEL` in `.env`.
   - UK GDPR Consent Mode v2 + Cookie Banner are already wired.
   - Attribution (`gclid`, `gbraid`, `wbraid`, `utm_*`, landing page, referrer) is automatically attached to every quote and callback saved in the database.
   - Dedicated distraction-free Google Ads landing pages are ready at:
     - `/lp/house-removals`
     - `/lp/man-and-van`
     - `/lp/storage`

2. **Instant Email Alerts & CRM Webhooks**
   - **Namecheap Private Email / Custom SMTP:** Set `SMTP_HOST` (`mail.privateemail.com`), `SMTP_PORT` (`465`), `SMTP_USER` (`admin@bulblogistics.co.uk`), `SMTP_PASS`, `SMTP_FROM`, and `LEAD_NOTIFY_EMAIL` to send full quote details to your inbox and an automatic confirmation email to the customer (`SEND_CUSTOMER_CONFIRMATION="true"`).
   - **Resend Fallback:** Alternatively set `RESEND_API_KEY` + `LEAD_NOTIFY_EMAIL`.
   - **CRM Webhook:** Set `LEAD_WEBHOOK_URL` (Zapier, Make, HubSpot, GoHighLevel) to push every lead payload automatically.

---

## 5. Hostinger MySQL Database Setup

This app uses **MySQL** via Prisma (`prisma/schema.prisma`) and automatically creates its tables on first request (`ensureDatabaseReady()`):

1. In Hostinger **hPanel → Databases → Management**, create a MySQL database and user.
2. Copy the Hostinger MySQL host, database name, username, and password into your Hostinger Environment Variables as:
   ```env
   DATABASE_URL="mysql://DB_USER:DB_PASSWORD@DB_HOST:3306/DB_NAME"
   ```
   *(If your password contains `@`, `#`, `?`, or `/` characters, URL-encode them or generate an alphanumeric password so the URI parses cleanly.)*
3. For local development against a local MySQL instance, set the same `DATABASE_URL` format in `.env` and optionally run `npx.cmd prisma db push`.
