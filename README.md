# Sakoon — Login & Registration

Next.js (App Router) + Prisma ORM + PostgreSQL (Supabase). Requires Node.js 20 or newer.

## Setup
1. `npm install` (also runs `prisma generate`)
2. Copy `.env.example` to `.env` and fill in `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, admin values.
3. `npm run db:setup` — creates tables from `prisma/schema.prisma`, enables RLS, seeds the admin.
4. Create a private Supabase Storage bucket named `work-experience-documents`.
5. `npm run dev` → http://localhost:3000

Replacement admins created from **Admin access** must set a new password the first time they sign in.
Admin transfer notifications use the sandbox SMTP server at `192.168.50.49:1025` by default. In non-production with this exact sandbox endpoint, the email includes the entered email and temporary password; production emails never include the password. Override `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_FROM`, or `APP_URL` in `.env` as needed.

New accounts must verify their email with the six-digit code sent during signup. Codes are stored as keyed hashes, expire after 10 minutes, and allow up to five attempts. The default SMTP server is the Mailpit SMTP endpoint at `192.168.50.49:1025`; view received messages at `http://192.168.50.49:8025/`.

Work experience documents accept PDF, JPG or PNG files up to 10 MB. They remain private and are not shown on public profiles.

## Changing the database
Edit `prisma/schema.prisma`, then run `npm run db:push`. `npm run db:studio` opens a table browser.

After pulling schema changes, run `npm run db:push` on an existing database and `npm run db:seed` to enable row-level security on the new table.

The admin trend chart counts completed consultations by completion date and calculates net PKR revenue from succeeded payment and refund records by processing date.
