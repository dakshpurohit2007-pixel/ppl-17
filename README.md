# PPL Cricket Auction Management & Registration Platform

Full-stack IPL-style Cricket Auction Management Website built with **React, Vite, Tailwind CSS, Framer Motion, Lucide React**, and **Supabase** (PostgreSQL, Authentication, Private/Public Storage, Realtime, and Atomic RPC Functions).

## 1. Supabase Setup

1. Create a new project in [Supabase](https://supabase.com).
2. Open the **SQL Editor** in your Supabase Dashboard and execute the migration files in order:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_seed_defaults.sql`
3. Create your first **Admin** account:
   - Go to **Authentication -> Users -> Add user** and create an email/password user.
   - Promote that user to `admin` in the SQL Editor:
     ```sql
     UPDATE public.profiles SET role = 'admin' WHERE email = 'your-admin@example.com';
     ```

## 2. Environment Configuration

Copy `.env.example` to `.env` and fill in your Supabase project credentials:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

## 3. Run Locally

```bash
npm install
npm run dev
```

## 4. Key Routes

- **Public Website**: `/`, `/register`, `/registration-confirmation`, `/payment-status`, `/players`, `/teams`, `/live-auction`, `/results`
- **Public 16:9 Projector Screen**: `/studio/projector`
- **Admin Login & Console**: `/admin/login`, `/admin`, `/admin/payments`, `/admin/teams`, `/admin/live-auction`, `/admin/studio`
