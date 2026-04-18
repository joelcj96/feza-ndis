# FEZA Disability Services

Modern marketing website for FEZA Disability Services, an NDIS provider based in Melbourne.

## Stack

- Next.js 16 with App Router
- React 19
- Tailwind CSS 4
- Framer Motion

## Pages

- Home
- About
- Services
- Contact
- Referral Form

## Features

- Clean white visual system with soft blue and light green accents
- Sticky responsive navigation and polished footer
- Framer Motion animation with layered floating background elements
- Local support photography with soft overlays and Next.js image optimization
- Accessible forms for contact and participant referrals
- Secure client portal with login, role-based access, bookings, staff, progress notes, and PDF reports
- Semantic page structure with page metadata, sitemap, and robots configuration
- Service sections supported by real caregiving photography and soft visual overlays

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Production Build

```bash
npm run build
```

## Deploy To GitHub And Vercel

This project deploys to Vercel as a single Next.js application.

- the frontend pages deploy to Vercel normally
- the backend API routes under `src/app/api/**` deploy as Vercel serverless functions
- portal users, admin accounts, requests, reports, bookings, and other live data stay in MongoDB and are not stored in the GitHub repository

That means your deployed app will keep the same admin and portal data as long as Vercel uses the same MongoDB database and auth secret.

### GitHub

1. Initialize git locally if the folder is not already a repository.
2. Make sure `.env.local` is not committed. This repo already ignores `.env*` in `.gitignore`.
3. Commit the code and push it to your GitHub repository.

### Vercel

1. Import the GitHub repository into Vercel.
2. Let Vercel detect it as a Next.js project.
3. Add the environment variables below in Vercel before the first production deployment.
4. Deploy.

### Required Vercel Environment Variables

```bash
MONGODB_URI=your-mongodb-connection-string
MONGODB_DB_NAME=fezaWebsite
PORTAL_AUTH_SECRET=use-a-long-random-secret-with-at-least-32-characters
NEXT_PUBLIC_SITE_URL=https://your-vercel-domain.vercel.app
```

### Optional But Recommended Vercel Environment Variables

```bash
PORTAL_SESSION_MAX_AGE_DAYS=7
FORM_DATA_RETENTION_DAYS=365
FORM_RATE_LIMIT_MAX_REQUESTS=5
FORM_RATE_LIMIT_WINDOW_MINUTES=30
```

### Required For Email Notifications

```bash
ADMIN_NOTIFICATION_EMAIL=notifications@example.com
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=notifications@example.com
SMTP_PASSWORD=your-app-password
SMTP_FROM=FEZA Disability Services <notifications@example.com>
```

### Admin Account Notes

- if your admin user already exists in MongoDB, the deployed app will use that same admin account automatically
- if you need to create or update the admin account before launch, run `npm run seed:portal-admin` locally with the correct `.env.local` values first
- if you rotate the MongoDB password, update it in both your local `.env.local` and Vercel project settings

### MongoDB Access Notes

- if you use MongoDB Atlas, make sure the deployed Vercel app is allowed to connect
- if Atlas network rules block Vercel, the site will build but server-side features like login, forms, inbox, and admin actions will fail at runtime

## Form Backend Setup

1. Copy `.env.example` to `.env.local`.
2. Set `MONGODB_URI` and `MONGODB_DB_NAME` for your MongoDB deployment.
3. Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, and `ADMIN_NOTIFICATION_EMAIL` for FEZA admin notifications.
4. Keep `PORTAL_ADMIN_EMAIL` for the admin login and set `ADMIN_NOTIFICATION_EMAIL` to the mailbox that should actually receive requests.
5. Set `PORTAL_AUTH_SECRET` to a long random secret with at least 32 characters.
6. Keep all secrets server-side only and use an app password or transactional SMTP credential instead of a personal mailbox password.

The form backend now:

- validates all contact and referral inputs on the server
- stores submissions in MongoDB with indexed status tracking
- applies automatic retention using `FORM_DATA_RETENTION_DAYS`
- rate limits repeated submissions using MongoDB-backed counters
- silently discards spam caught by the hidden honeypot field
- sends admin notification emails for each stored submission
- returns `202 Accepted` if data is stored but email delivery fails, so submissions are not lost

## Client Portal

The client portal adds:

- secure login using hashed passwords and an HTTP-only signed session cookie
- protected `/portal` dashboard access for client users only
- protected `/portal/staff` access for staff users with offline-friendly shift actions
- protected `/portal/admin` access for admin users
- admin dashboard tools for creating client and staff portal logins directly from the browser
- admin dashboard tools for editing existing client and staff logins and setting temporary replacement passwords
- authenticated account settings so portal users can update their sign-in email or password after login
- dedicated portal access, password help, and email recovery requests that go straight to FEZA admin
- secure in-portal support messages from staff and clients to the FEZA admin inbox
- client-specific API routes for dashboard data and PDF report downloads
- role-based access enforcement so a client can only access their own records
- downloadable PDF reports generated on demand from MongoDB data
- staff workflow tools for shift acceptance, clock in/out, timestamped progress notes, and quick incident reporting

To seed demo client and staff accounts locally:

```bash
npm run seed:portal-demo
```

The seed script reads `.env.local`, creates demo client and staff users, and upserts sample client dashboard and staff shift data into MongoDB. Change the demo credentials before using the portal anywhere outside development.

To create or update an admin account locally:

```bash
npm run seed:portal-admin
```

Set these values in `.env.local` first:

- `PORTAL_ADMIN_EMAIL`
- `PORTAL_ADMIN_PASSWORD`
- `PORTAL_ADMIN_FULL_NAME`

The admin seed script hashes the password before saving it in MongoDB and grants the `admin` role to that portal account.

Notification delivery:

- website contact and referral submissions are emailed to `ADMIN_NOTIFICATION_EMAIL` when it is set, otherwise the system falls back to admin portal logins
- portal access requests, password help requests, email recovery requests, and secure portal support messages are stored in MongoDB and emailed to `ADMIN_NOTIFICATION_EMAIL` when it is set
- if email delivery fails, the request still stays saved in MongoDB so the admin can review it later

Gmail SMTP setup:

1. Sign in to the Google account that will send FEZA notifications.
2. Turn on 2-Step Verification for that Google account.
3. Open Google Account settings, create an App Password for Mail, and copy the 16-character password.
4. Put these values in `.env.local`:

```bash
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your-gmail-address@gmail.com
SMTP_PASSWORD=your-16-character-app-password
SMTP_FROM=FEZA Disability Services <your-gmail-address@gmail.com>
ADMIN_NOTIFICATION_EMAIL=the-inbox-that-should-receive-requests@gmail.com
```

If you prefer not to use Gmail, use any provider that gives you SMTP host, port, username, password, and from-address support.

## Notes

- Contact and referral forms are handled by Next.js API routes backed by MongoDB and SMTP configuration.
- Spam protection is built into both forms through a hidden honeypot field and per-connection rate limiting.
- Portal routes are intentionally excluded from search indexing through page metadata and are not listed in the sitemap.
- Admin users are redirected to `/portal/admin`, staff users to `/portal/staff`, and clients continue to use `/portal`.
- Support photography is stored locally in `public/images/photos` and served directly by the app.
- The testimonials section uses representative conversion-focused copy and should be replaced with approved FEZA client testimonials before launch.
- For production SEO, set `NEXT_PUBLIC_SITE_URL` to the final public domain.
