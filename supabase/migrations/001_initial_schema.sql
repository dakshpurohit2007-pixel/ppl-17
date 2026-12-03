-- ============================================================================
-- CRICKET AUCTION MANAGEMENT & REGISTRATION PLATFORM
-- Complete PostgreSQL / Supabase Schema, RLS, Storage & Atomic RPC Functions
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Sequences for human-readable unique IDs
CREATE SEQUENCE IF NOT EXISTS player_code_seq START 1001;
CREATE SEQUENCE IF NOT EXISTS registration_no_seq START 10001;
CREATE SEQUENCE IF NOT EXISTS payment_code_seq START 5001;
CREATE SEQUENCE IF NOT EXISTS team_code_seq START 101;

-- ============================================================================
-- 1. PROFILES & ADMIN HELPER
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL DEFAULT 'User',
  role TEXT NOT NULL DEFAULT 'player' CHECK (role IN ('admin', 'player')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Automatically create a profile when a user signs up in auth.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'),
    CASE
      WHEN NEW.raw_user_meta_data->>'role' = 'admin' THEN 'admin'
      ELSE 'player'
    END
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- ============================================================================
-- 2. TOURNAMENT SETTINGS (Singleton Row)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.tournament_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  tournament_name TEXT NOT NULL DEFAULT 'Premier Cricket League',
  season_title TEXT NOT NULL DEFAULT 'Season 17 Mega Auction',
  tagline TEXT NOT NULL DEFAULT 'Where Talent Meets Franchise Glory',
  logo_url TEXT DEFAULT '',
  registration_fee NUMERIC NOT NULL DEFAULT 1000 CHECK (registration_fee >= 0),
  registration_open BOOLEAN NOT NULL DEFAULT TRUE,
  upi_id TEXT NOT NULL DEFAULT 'pplauction@upi',
  qr_code_url TEXT DEFAULT '',
  auction_date TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '14 days'),
  auction_venue TEXT NOT NULL DEFAULT 'Grand Pavilion Arena, Mumbai',
  initial_team_budget NUMERIC NOT NULL DEFAULT 10000000,
  default_base_price NUMERIC NOT NULL DEFAULT 50000,
  default_bid_increment NUMERIC NOT NULL DEFAULT 25000,
  min_squad_size INTEGER NOT NULL DEFAULT 11,
  max_squad_size INTEGER NOT NULL DEFAULT 18,
  role_limits JSONB NOT NULL DEFAULT '{"Batsman": 8, "Bowler": 8, "All-rounder": 6, "Wicketkeeper": 3}'::jsonb,
  auction_timer_seconds INTEGER NOT NULL DEFAULT 30,
  contact_email TEXT NOT NULL DEFAULT 'support@pplauction.in',
  contact_phone TEXT NOT NULL DEFAULT '+91 98765 43210',
  contact_address TEXT NOT NULL DEFAULT 'Cricket Operations HQ, Stadium Road, Mumbai 400020',
  about_description TEXT NOT NULL DEFAULT 'The Premier Cricket League (PPL) brings together elite regional and franchise cricketers on a transparent, IPL-grade digital auction stage.',
  rules_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  faqs_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 3. PLAYERS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_code TEXT UNIQUE NOT NULL,
  registration_number TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  photo_url TEXT NOT NULL,
  date_of_birth DATE NOT NULL,
  mobile_number TEXT NOT NULL,
  email TEXT,
  city TEXT NOT NULL,
  playing_role TEXT NOT NULL CHECK (playing_role IN ('Batsman', 'Bowler', 'All-rounder', 'Wicketkeeper')),
  batting_style TEXT NOT NULL CHECK (batting_style IN ('Right Hand', 'Left Hand')),
  bowling_style TEXT NOT NULL CHECK (bowling_style IN ('Right-arm Fast', 'Left-arm Fast', 'Spin', 'Medium Pace', 'Does Not Bowl')),
  payment_status TEXT NOT NULL DEFAULT 'Under Verification' CHECK (
    payment_status IN ('Payment Pending', 'Under Verification', 'Payment Verified', 'Payment Rejected')
  ),
  registration_status TEXT NOT NULL DEFAULT 'Pending' CHECK (
    registration_status IN ('Pending', 'Approved', 'Rejected')
  ),
  rejection_reason TEXT,
  base_price NUMERIC,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_players_status ON public.players (payment_status, registration_status);
CREATE INDEX IF NOT EXISTS idx_players_role_city ON public.players (playing_role, city);
CREATE INDEX IF NOT EXISTS idx_players_mobile ON public.players (mobile_number);

-- ============================================================================
-- 4. PAYMENTS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_code TEXT UNIQUE NOT NULL,
  player_id UUID NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL DEFAULT 1000 CHECK (amount = 1000),
  transaction_id TEXT NOT NULL,
  screenshot_path TEXT NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'Under Verification' CHECK (
    payment_status IN ('Payment Pending', 'Under Verification', 'Payment Verified', 'Payment Rejected')
  ),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  verified_at TIMESTAMPTZ,
  verified_by UUID REFERENCES auth.users(id),
  admin_remarks TEXT
);

-- Prevent duplicate non-rejected UTRs across submissions
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_active_utr
  ON public.payments (UPPER(TRIM(transaction_id)))
  WHERE payment_status <> 'Payment Rejected';

CREATE INDEX IF NOT EXISTS idx_payments_player ON public.payments (player_id, submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_payments_status ON public.payments (payment_status);

-- ============================================================================
-- 5. TEAMS TABLE (Admin Managed Exclusively)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL UNIQUE,
  short_name TEXT NOT NULL,
  logo_url TEXT DEFAULT '',
  location TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  captain_name TEXT NOT NULL,
  co_owner_name TEXT,
  initial_budget NUMERIC NOT NULL CHECK (initial_budget >= 0),
  remaining_purse NUMERIC NOT NULL CHECK (remaining_purse >= 0),
  primary_color TEXT NOT NULL DEFAULT '#D4AF37',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 6. AUCTIONS, AUCTION PLAYERS, BIDS & TEAM SQUADS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.auctions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL DEFAULT 'Mega Player Auction',
  season TEXT NOT NULL DEFAULT 'Season 17',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'live', 'paused', 'completed')),
  current_auction_player_id UUID,
  current_slide INTEGER NOT NULL DEFAULT 1 CHECK (current_slide BETWEEN 1 AND 10),
  slide_team_id UUID REFERENCES public.teams(id) ON DELETE SET NULL,
  sound_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  timer_seconds INTEGER NOT NULL DEFAULT 30,
  timer_ends_at TIMESTAMPTZ,
  timer_paused_remaining INTEGER,
  bid_increment NUMERIC NOT NULL DEFAULT 25000,
  default_base_price NUMERIC NOT NULL DEFAULT 50000,
  min_squad_size INTEGER NOT NULL DEFAULT 11,
  max_squad_size INTEGER NOT NULL DEFAULT 18,
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.auction_players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auction_id UUID NOT NULL REFERENCES public.auctions(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  base_price NUMERIC NOT NULL CHECK (base_price >= 0),
  current_bid NUMERIC NOT NULL DEFAULT 0 CHECK (current_bid >= 0),
  highest_bidder_team_id UUID REFERENCES public.teams(id) ON DELETE SET NULL,
  winning_team_id UUID REFERENCES public.teams(id) ON DELETE SET NULL,
  final_price NUMERIC,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'bidding', 'paused', 'sold', 'unsold')),
  auction_order INTEGER NOT NULL DEFAULT 0,
  sold_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (auction_id, player_id)
);

ALTER TABLE public.auctions
  DROP CONSTRAINT IF EXISTS fk_auctions_current_player;
ALTER TABLE public.auctions
  ADD CONSTRAINT fk_auctions_current_player
  FOREIGN KEY (current_auction_player_id)
  REFERENCES public.auction_players(id)
  ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS public.bids (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auction_id UUID NOT NULL REFERENCES public.auctions(id) ON DELETE CASCADE,
  auction_player_id UUID NOT NULL REFERENCES public.auction_players(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL CHECK (amount > 0),
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bids_auction_player ON public.bids (auction_player_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.team_squads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auction_id UUID NOT NULL REFERENCES public.auctions(id) ON DELETE CASCADE,
  team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  purchase_price NUMERIC NOT NULL CHECK (purchase_price >= 0),
  purchased_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (auction_id, player_id)
);

-- ============================================================================
-- 7. NOTIFICATIONS, SCHEDULE EVENTS & AUCTION UPDATES
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID REFERENCES public.players(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'error')),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.schedule_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  event_time TIMESTAMPTZ NOT NULL,
  venue TEXT DEFAULT '',
  phase TEXT NOT NULL DEFAULT 'Auction Phase',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.auction_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  tag TEXT NOT NULL DEFAULT 'Announcement',
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 8. SAFE PUBLIC VIEW (NO PII / NO PAYMENT SCREENSHOTS)
-- ============================================================================

CREATE OR REPLACE VIEW public.public_players_view AS
SELECT
  id,
  player_code,
  full_name,
  photo_url,
  date_of_birth,
  city,
  playing_role,
  batting_style,
  bowling_style,
  payment_status,
  registration_status,
  base_price,
  created_at
FROM public.players
WHERE payment_status = 'Payment Verified'
  AND registration_status = 'Approved';

GRANT SELECT ON public.public_players_view TO anon, authenticated;

-- ============================================================================
-- 9. ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournament_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auctions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auction_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bids ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_squads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedule_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auction_updates ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY "Users can view own profile or admin" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "Admin can manage profiles" ON public.profiles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Tournament settings (public read, admin write)
CREATE POLICY "Public read tournament settings" ON public.tournament_settings
  FOR SELECT USING (TRUE);
CREATE POLICY "Admin manage tournament settings" ON public.tournament_settings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Players (ONLY admin can directly read/modify PII table; public uses view & RPCs)
CREATE POLICY "Admin full access players" ON public.players
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Payments (ONLY admin can directly read/modify payments)
CREATE POLICY "Admin full access payments" ON public.payments
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Teams (public read, admin write)
CREATE POLICY "Public read teams" ON public.teams
  FOR SELECT USING (TRUE);
CREATE POLICY "Admin manage teams" ON public.teams
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Auctions (public read for live & projector, admin write)
CREATE POLICY "Public read auctions" ON public.auctions
  FOR SELECT USING (TRUE);
CREATE POLICY "Admin manage auctions" ON public.auctions
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Auction Players (public read, admin write)
CREATE POLICY "Public read auction players" ON public.auction_players
  FOR SELECT USING (TRUE);
CREATE POLICY "Admin manage auction players" ON public.auction_players
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Bids (public read for live ticker & projector, admin write)
CREATE POLICY "Public read bids" ON public.bids
  FOR SELECT USING (TRUE);
CREATE POLICY "Admin manage bids" ON public.bids
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Team Squads (public read, admin write)
CREATE POLICY "Public read team squads" ON public.team_squads
  FOR SELECT USING (TRUE);
CREATE POLICY "Admin manage team squads" ON public.team_squads
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Notifications (admin full access)
CREATE POLICY "Admin manage notifications" ON public.notifications
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Schedule Events (public read, admin write)
CREATE POLICY "Public read schedule" ON public.schedule_events
  FOR SELECT USING (TRUE);
CREATE POLICY "Admin manage schedule" ON public.schedule_events
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Auction Updates (public read published, admin write)
CREATE POLICY "Public read published updates" ON public.auction_updates
  FOR SELECT USING (is_published = TRUE OR public.is_admin());
CREATE POLICY "Admin manage updates" ON public.auction_updates
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ============================================================================
-- 10. STORAGE BUCKETS & POLICIES
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('player-photos', 'player-photos', TRUE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('team-logos', 'team-logos', TRUE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']),
  ('tournament-assets', 'tournament-assets', TRUE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']),
  ('payment-screenshots', 'payment-screenshots', FALSE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

-- player-photos: public read, anon/auth upload, admin delete
CREATE POLICY "Public read player photos" ON storage.objects
  FOR SELECT USING (bucket_id = 'player-photos');
CREATE POLICY "Anyone can upload player photos" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'player-photos');
CREATE POLICY "Admin delete player photos" ON storage.objects
  FOR DELETE USING (bucket_id = 'player-photos' AND public.is_admin());

-- team-logos & tournament-assets: public read, admin write
CREATE POLICY "Public read team logos and assets" ON storage.objects
  FOR SELECT USING (bucket_id IN ('team-logos', 'tournament-assets'));
CREATE POLICY "Admin write team logos and assets" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id IN ('team-logos', 'tournament-assets') AND public.is_admin());
CREATE POLICY "Admin update team logos and assets" ON storage.objects
  FOR UPDATE USING (bucket_id IN ('team-logos', 'tournament-assets') AND public.is_admin());
CREATE POLICY "Admin delete team logos and assets" ON storage.objects
  FOR DELETE USING (bucket_id IN ('team-logos', 'tournament-assets') AND public.is_admin());

-- payment-screenshots: PRIVATE! Anyone can upload during registration, ONLY admin can read/download/delete
CREATE POLICY "Upload payment screenshots during registration" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'payment-screenshots');
CREATE POLICY "Admin only read payment screenshots" ON storage.objects
  FOR SELECT USING (bucket_id = 'payment-screenshots' AND public.is_admin());
CREATE POLICY "Admin only delete payment screenshots" ON storage.objects
  FOR DELETE USING (bucket_id = 'payment-screenshots' AND public.is_admin());

-- ============================================================================
-- 11. PUBLIC & PLAYER RPC FUNCTIONS (SECURE, NO PII LEAK)
-- ============================================================================

-- Public aggregate counts for Home Page & Auction Summary Slide
CREATE OR REPLACE FUNCTION public.get_tournament_public_stats()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total_registered INTEGER;
  v_total_approved INTEGER;
  v_total_teams INTEGER;
  v_total_sold INTEGER;
  v_total_unsold INTEGER;
  v_total_spend NUMERIC;
BEGIN
  SELECT COUNT(*) INTO v_total_registered FROM public.players;
  SELECT COUNT(*) INTO v_total_approved FROM public.players
    WHERE payment_status = 'Payment Verified' AND registration_status = 'Approved';
  SELECT COUNT(*) INTO v_total_teams FROM public.teams;
  SELECT COUNT(*) INTO v_total_sold FROM public.auction_players WHERE status = 'sold';
  SELECT COUNT(*) INTO v_total_unsold FROM public.auction_players WHERE status = 'unsold';
  SELECT COALESCE(SUM(final_price), 0) INTO v_total_spend FROM public.auction_players WHERE status = 'sold';

  RETURN jsonb_build_object(
    'total_registered', v_total_registered,
    'total_approved', v_total_approved,
    'total_teams', v_total_teams,
    'total_sold', v_total_sold,
    'total_unsold', v_total_unsold,
    'total_spend', v_total_spend
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_tournament_public_stats() TO anon, authenticated;

-- Player Registration + Payment Submission (Atomic, Forced Initial Status)
CREATE OR REPLACE FUNCTION public.submit_player_registration(
  p_full_name TEXT,
  p_photo_url TEXT,
  p_date_of_birth DATE,
  p_mobile_number TEXT,
  p_email TEXT,
  p_city TEXT,
  p_playing_role TEXT,
  p_batting_style TEXT,
  p_bowling_style TEXT,
  p_transaction_id TEXT,
  p_screenshot_path TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_reg_open BOOLEAN;
  v_fee NUMERIC;
  v_player_code TEXT;
  v_reg_number TEXT;
  v_payment_code TEXT;
  v_player_id UUID;
  v_clean_mobile TEXT;
  v_clean_utr TEXT;
BEGIN
  SELECT registration_open, registration_fee
  INTO v_reg_open, v_fee
  FROM public.tournament_settings
  WHERE id = 1;

  IF NOT COALESCE(v_reg_open, TRUE) THEN
    RAISE EXCEPTION 'Player registrations are currently closed by tournament administration.';
  END IF;

  v_clean_mobile := REGEXP_REPLACE(TRIM(p_mobile_number), '\s+', '', 'g');
  v_clean_utr := UPPER(TRIM(p_transaction_id));

  IF LENGTH(TRIM(p_full_name)) < 2 THEN
    RAISE EXCEPTION 'Full name is mandatory.';
  END IF;
  IF COALESCE(TRIM(p_photo_url), '') = '' THEN
    RAISE EXCEPTION 'Profile photograph is mandatory.';
  END IF;
  IF p_date_of_birth IS NULL THEN
    RAISE EXCEPTION 'Date of birth is mandatory.';
  END IF;
  IF LENGTH(v_clean_mobile) < 10 THEN
    RAISE EXCEPTION 'Valid 10-digit mobile number is mandatory.';
  END IF;
  IF LENGTH(TRIM(p_city)) < 2 THEN
    RAISE EXCEPTION 'City is mandatory.';
  END IF;
  IF LENGTH(v_clean_utr) < 4 THEN
    RAISE EXCEPTION 'Valid UPI Transaction ID / UTR is mandatory.';
  END IF;
  IF COALESCE(TRIM(p_screenshot_path), '') = '' THEN
    RAISE EXCEPTION 'Payment screenshot is mandatory.';
  END IF;

  -- Prevent duplicate active UTR
  IF EXISTS (
    SELECT 1 FROM public.payments
    WHERE UPPER(TRIM(transaction_id)) = v_clean_utr
      AND payment_status <> 'Payment Rejected'
  ) THEN
    RAISE EXCEPTION 'This Transaction ID / UTR has already been submitted. Duplicate submissions are not allowed.';
  END IF;

  v_player_code := 'PPL-' || TO_CHAR(NOW(), 'YYYY') || '-' || LPAD(NEXTVAL('player_code_seq')::TEXT, 4, '0');
  v_reg_number := 'REG-' || TO_CHAR(NOW(), 'YYYY') || '-' || LPAD(NEXTVAL('registration_no_seq')::TEXT, 5, '0');
  v_payment_code := 'PAY-' || TO_CHAR(NOW(), 'YYYY') || '-' || LPAD(NEXTVAL('payment_code_seq')::TEXT, 4, '0');

  INSERT INTO public.players (
    player_code,
    registration_number,
    full_name,
    photo_url,
    date_of_birth,
    mobile_number,
    email,
    city,
    playing_role,
    batting_style,
    bowling_style,
    payment_status,
    registration_status
  )
  VALUES (
    v_player_code,
    v_reg_number,
    TRIM(p_full_name),
    TRIM(p_photo_url),
    p_date_of_birth,
    v_clean_mobile,
    NULLIF(TRIM(COALESCE(p_email, '')), ''),
    TRIM(p_city),
    p_playing_role,
    p_batting_style,
    p_bowling_style,
    'Under Verification',
    'Pending'
  )
  RETURNING id INTO v_player_id;

  INSERT INTO public.payments (
    payment_code,
    player_id,
    amount,
    transaction_id,
    screenshot_path,
    payment_status
  )
  VALUES (
    v_payment_code,
    v_player_id,
    1000,
    v_clean_utr,
    TRIM(p_screenshot_path),
    'Under Verification'
  );

  INSERT INTO public.notifications (player_id, title, message, type)
  VALUES (
    v_player_id,
    'Registration Received',
    'Registration ' || v_reg_number || ' submitted with UTR ' || v_clean_utr || '. Awaiting manual admin verification.',
    'info'
  );

  RETURN jsonb_build_object(
    'id', v_player_id,
    'player_code', v_player_code,
    'registration_number', v_reg_number,
    'payment_code', v_payment_code,
    'full_name', TRIM(p_full_name),
    'fee_amount', 1000,
    'payment_status', 'Under Verification',
    'registration_status', 'Pending',
    'created_at', NOW()
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.submit_player_registration(TEXT, TEXT, DATE, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;

-- Player checks own status with Player ID / Registration Number + Mobile Number
CREATE OR REPLACE FUNCTION public.check_player_registration_status(
  p_identifier TEXT,
  p_mobile_number TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_player public.players%ROWTYPE;
  v_latest_payment public.payments%ROWTYPE;
  v_notifications JSONB;
  v_clean_id TEXT;
  v_clean_mobile TEXT;
BEGIN
  v_clean_id := UPPER(TRIM(p_identifier));
  v_clean_mobile := REGEXP_REPLACE(TRIM(p_mobile_number), '\s+', '', 'g');

  SELECT * INTO v_player
  FROM public.players
  WHERE (UPPER(player_code) = v_clean_id OR UPPER(registration_number) = v_clean_id)
    AND REGEXP_REPLACE(mobile_number, '\s+', '', 'g') = v_clean_mobile
  LIMIT 1;

  IF v_player.id IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_latest_payment
  FROM public.payments
  WHERE player_id = v_player.id
  ORDER BY submitted_at DESC
  LIMIT 1;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'id', n.id,
      'title', n.title,
      'message', n.message,
      'type', n.type,
      'created_at', n.created_at
    ) ORDER BY n.created_at DESC
  ), '[]'::jsonb)
  INTO v_notifications
  FROM public.notifications n
  WHERE n.player_id = v_player.id;

  RETURN jsonb_build_object(
    'id', v_player.id,
    'player_code', v_player.player_code,
    'registration_number', v_player.registration_number,
    'full_name', v_player.full_name,
    'photo_url', v_player.photo_url,
    'date_of_birth', v_player.date_of_birth,
    'city', v_player.city,
    'playing_role', v_player.playing_role,
    'batting_style', v_player.batting_style,
    'bowling_style', v_player.bowling_style,
    'payment_status', v_player.payment_status,
    'registration_status', v_player.registration_status,
    'rejection_reason', v_player.rejection_reason,
    'created_at', v_player.created_at,
    'latest_payment', jsonb_build_object(
      'payment_code', v_latest_payment.payment_code,
      'amount', v_latest_payment.amount,
      'transaction_id', v_latest_payment.transaction_id,
      'payment_status', v_latest_payment.payment_status,
      'submitted_at', v_latest_payment.submitted_at,
      'verified_at', v_latest_payment.verified_at,
      'admin_remarks', v_latest_payment.admin_remarks
    ),
    'notifications', v_notifications
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.check_player_registration_status(TEXT, TEXT) TO anon, authenticated;

-- Player resubmits corrected payment ONLY when current payment_status = 'Payment Rejected'
CREATE OR REPLACE FUNCTION public.resubmit_rejected_payment(
  p_identifier TEXT,
  p_mobile_number TEXT,
  p_transaction_id TEXT,
  p_screenshot_path TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_player public.players%ROWTYPE;
  v_clean_id TEXT;
  v_clean_mobile TEXT;
  v_clean_utr TEXT;
  v_payment_code TEXT;
BEGIN
  v_clean_id := UPPER(TRIM(p_identifier));
  v_clean_mobile := REGEXP_REPLACE(TRIM(p_mobile_number), '\s+', '', 'g');
  v_clean_utr := UPPER(TRIM(p_transaction_id));

  SELECT * INTO v_player
  FROM public.players
  WHERE (UPPER(player_code) = v_clean_id OR UPPER(registration_number) = v_clean_id)
    AND REGEXP_REPLACE(mobile_number, '\s+', '', 'g') = v_clean_mobile
  LIMIT 1;

  IF v_player.id IS NULL THEN
    RAISE EXCEPTION 'No matching registration found for the provided Player ID and Mobile Number.';
  END IF;

  IF v_player.payment_status <> 'Payment Rejected' THEN
    RAISE EXCEPTION 'Payment resubmission is only permitted when your payment status is Payment Rejected.';
  END IF;

  IF LENGTH(v_clean_utr) < 4 THEN
    RAISE EXCEPTION 'Valid UPI Transaction ID / UTR is mandatory.';
  END IF;
  IF COALESCE(TRIM(p_screenshot_path), '') = '' THEN
    RAISE EXCEPTION 'Payment screenshot is mandatory.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.payments
    WHERE UPPER(TRIM(transaction_id)) = v_clean_utr
      AND payment_status <> 'Payment Rejected'
  ) THEN
    RAISE EXCEPTION 'This Transaction ID / UTR has already been used.';
  END IF;

  v_payment_code := 'PAY-' || TO_CHAR(NOW(), 'YYYY') || '-' || LPAD(NEXTVAL('payment_code_seq')::TEXT, 4, '0');

  INSERT INTO public.payments (
    payment_code,
    player_id,
    amount,
    transaction_id,
    screenshot_path,
    payment_status
  )
  VALUES (
    v_payment_code,
    v_player.id,
    1000,
    v_clean_utr,
    TRIM(p_screenshot_path),
    'Under Verification'
  );

  UPDATE public.players
  SET payment_status = 'Under Verification',
      rejection_reason = NULL,
      updated_at = NOW()
  WHERE id = v_player.id;

  INSERT INTO public.notifications (player_id, title, message, type)
  VALUES (
    v_player.id,
    'Corrected Payment Submitted',
    'New UTR ' || v_clean_utr || ' uploaded. Your payment is back under admin verification.',
    'info'
  );

  RETURN jsonb_build_object(
    'payment_code', v_payment_code,
    'payment_status', 'Under Verification',
    'transaction_id', v_clean_utr
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.resubmit_rejected_payment(TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;

-- ============================================================================
-- 12. ADMIN RPC FUNCTIONS (VERIFICATION, APPROVAL, ATOMIC AUCTION ENGINE)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.admin_verify_payment(
  p_payment_id UUID,
  p_new_status TEXT,
  p_remarks TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_payment public.payments%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Admin access required.';
  END IF;

  IF p_new_status NOT IN ('Payment Verified', 'Payment Rejected') THEN
    RAISE EXCEPTION 'Invalid payment status transition.';
  END IF;

  IF p_new_status = 'Payment Rejected' AND COALESCE(TRIM(p_remarks), '') = '' THEN
    RAISE EXCEPTION 'Rejection remarks are required when rejecting a payment.';
  END IF;

  SELECT * INTO v_payment FROM public.payments WHERE id = p_payment_id FOR UPDATE;
  IF v_payment.id IS NULL THEN
    RAISE EXCEPTION 'Payment record not found.';
  END IF;

  UPDATE public.payments
  SET payment_status = p_new_status,
      verified_at = NOW(),
      verified_by = auth.uid(),
      admin_remarks = NULLIF(TRIM(COALESCE(p_remarks, '')), '')
  WHERE id = p_payment_id;

  UPDATE public.players
  SET payment_status = p_new_status,
      rejection_reason = CASE
        WHEN p_new_status = 'Payment Rejected' THEN TRIM(p_remarks)
        ELSE NULL
      END,
      updated_at = NOW()
  WHERE id = v_payment.player_id;

  INSERT INTO public.notifications (player_id, title, message, type)
  VALUES (
    v_payment.player_id,
    CASE WHEN p_new_status = 'Payment Verified' THEN 'Payment Verified' ELSE 'Payment Rejected' END,
    CASE
      WHEN p_new_status = 'Payment Verified' THEN
        'Your ₹1,000 registration payment (' || v_payment.payment_code || ') has been verified by admin.'
      ELSE
        'Your payment (' || v_payment.payment_code || ') was rejected: ' || TRIM(p_remarks) || '. You may submit a corrected screenshot.'
    END,
    CASE WHEN p_new_status = 'Payment Verified' THEN 'success' ELSE 'error' END
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_verify_payment(UUID, TEXT, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_update_registration_status(
  p_player_id UUID,
  p_status TEXT,
  p_remarks TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_player public.players%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Admin access required.';
  END IF;

  IF p_status NOT IN ('Pending', 'Approved', 'Rejected') THEN
    RAISE EXCEPTION 'Invalid registration status.';
  END IF;

  SELECT * INTO v_player FROM public.players WHERE id = p_player_id FOR UPDATE;
  IF v_player.id IS NULL THEN
    RAISE EXCEPTION 'Player not found.';
  END IF;

  IF p_status = 'Approved' AND v_player.payment_status <> 'Payment Verified' THEN
    RAISE EXCEPTION 'Cannot approve registration until the player payment is verified by an admin.';
  END IF;

  UPDATE public.players
  SET registration_status = p_status,
      rejection_reason = CASE WHEN p_status = 'Rejected' THEN NULLIF(TRIM(COALESCE(p_remarks, '')), '') ELSE rejection_reason END,
      updated_at = NOW()
  WHERE id = p_player_id;

  INSERT INTO public.notifications (player_id, title, message, type)
  VALUES (
    p_player_id,
    'Registration ' || p_status,
    CASE
      WHEN p_status = 'Approved' THEN 'Congratulations! Your registration is approved and you are eligible for the auction.'
      WHEN p_status = 'Rejected' THEN 'Your registration was rejected: ' || COALESCE(NULLIF(TRIM(p_remarks), ''), 'Contact admin.')
      ELSE 'Your registration status was reset to Pending.'
    END,
    CASE WHEN p_status = 'Approved' THEN 'success' WHEN p_status = 'Rejected' THEN 'error' ELSE 'info' END
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_update_registration_status(UUID, TEXT, TEXT) TO authenticated;

-- Create Team (generates team_code automatically, sets remaining_purse = initial_budget)
CREATE OR REPLACE FUNCTION public.admin_create_team(
  p_name TEXT,
  p_short_name TEXT,
  p_logo_url TEXT,
  p_location TEXT,
  p_owner_name TEXT,
  p_captain_name TEXT,
  p_co_owner_name TEXT,
  p_initial_budget NUMERIC,
  p_primary_color TEXT DEFAULT '#D4AF37'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_team_id UUID;
  v_team_code TEXT;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Admin access required.';
  END IF;

  v_team_code := 'TEAM-' || LPAD(NEXTVAL('team_code_seq')::TEXT, 3, '0');

  INSERT INTO public.teams (
    team_code, name, short_name, logo_url, location,
    owner_name, captain_name, co_owner_name,
    initial_budget, remaining_purse, primary_color
  )
  VALUES (
    v_team_code,
    TRIM(p_name),
    UPPER(TRIM(p_short_name)),
    COALESCE(TRIM(p_logo_url), ''),
    TRIM(p_location),
    TRIM(p_owner_name),
    TRIM(p_captain_name),
    NULLIF(TRIM(COALESCE(p_co_owner_name, '')), ''),
    p_initial_budget,
    p_initial_budget,
    COALESCE(NULLIF(TRIM(p_primary_color), ''), '#D4AF37')
  )
  RETURNING id INTO v_team_id;

  RETURN v_team_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_create_team(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, NUMERIC, TEXT) TO authenticated;

-- Bring an eligible player onto the auction block
CREATE OR REPLACE FUNCTION public.admin_select_auction_player(
  p_auction_id UUID,
  p_player_id UUID,
  p_base_price NUMERIC DEFAULT NULL,
  p_slide INTEGER DEFAULT 4
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_player public.players%ROWTYPE;
  v_auction public.auctions%ROWTYPE;
  v_ap_id UUID;
  v_base NUMERIC;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Admin access required.';
  END IF;

  SELECT * INTO v_auction FROM public.auctions WHERE id = p_auction_id FOR UPDATE;
  IF v_auction.id IS NULL THEN
    RAISE EXCEPTION 'Auction not found.';
  END IF;

  SELECT * INTO v_player FROM public.players WHERE id = p_player_id;
  IF v_player.id IS NULL THEN
    RAISE EXCEPTION 'Player not found.';
  END IF;

  IF v_player.payment_status <> 'Payment Verified' OR v_player.registration_status <> 'Approved' THEN
    RAISE EXCEPTION 'Only payment-verified and admin-approved players can enter the auction.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.team_squads
    WHERE auction_id = p_auction_id AND player_id = p_player_id
  ) THEN
    RAISE EXCEPTION 'This player has already been sold in this auction.';
  END IF;

  v_base := COALESCE(p_base_price, v_player.base_price, v_auction.default_base_price, 50000);

  INSERT INTO public.auction_players (auction_id, player_id, base_price, current_bid, status)
  VALUES (p_auction_id, p_player_id, v_base, 0, 'bidding')
  ON CONFLICT (auction_id, player_id) DO UPDATE
    SET base_price = EXCLUDED.base_price,
        current_bid = 0,
        highest_bidder_team_id = NULL,
        winning_team_id = NULL,
        final_price = NULL,
        status = 'bidding',
        sold_at = NULL
  RETURNING id INTO v_ap_id;

  -- Clear prior un-sold bids if re-auctioning an unsold player
  DELETE FROM public.bids WHERE auction_player_id = v_ap_id;

  UPDATE public.auctions
  SET current_auction_player_id = v_ap_id,
      current_slide = p_slide,
      timer_ends_at = CASE
        WHEN status = 'live' THEN NOW() + (timer_seconds || ' seconds')::INTERVAL
        ELSE NULL
      END,
      timer_paused_remaining = CASE
        WHEN status = 'live' THEN NULL
        ELSE timer_seconds
      END
  WHERE id = p_auction_id;

  RETURN v_ap_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_select_auction_player(UUID, UUID, NUMERIC, INTEGER) TO authenticated;

-- Atomic Bid Placement with Purse & Squad Limit Validation
CREATE OR REPLACE FUNCTION public.admin_place_bid(
  p_auction_id UUID,
  p_team_id UUID,
  p_amount NUMERIC DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_auction public.auctions%ROWTYPE;
  v_ap public.auction_players%ROWTYPE;
  v_team public.teams%ROWTYPE;
  v_squad_count INTEGER;
  v_next_bid NUMERIC;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Admin access required.';
  END IF;

  SELECT * INTO v_auction FROM public.auctions WHERE id = p_auction_id FOR UPDATE;
  IF v_auction.id IS NULL THEN
    RAISE EXCEPTION 'Auction not found.';
  END IF;
  IF v_auction.status <> 'live' THEN
    RAISE EXCEPTION 'Auction must be LIVE to place bids.';
  END IF;
  IF v_auction.current_auction_player_id IS NULL THEN
    RAISE EXCEPTION 'No player is currently on the auction block.';
  END IF;

  SELECT * INTO v_ap FROM public.auction_players WHERE id = v_auction.current_auction_player_id FOR UPDATE;
  IF v_ap.status <> 'bidding' THEN
    RAISE EXCEPTION 'Bidding is not active for the current player.';
  END IF;

  IF v_ap.highest_bidder_team_id = p_team_id THEN
    RAISE EXCEPTION 'This team already holds the highest bid.';
  END IF;

  SELECT * INTO v_team FROM public.teams WHERE id = p_team_id FOR UPDATE;
  IF v_team.id IS NULL THEN
    RAISE EXCEPTION 'Team not found.';
  END IF;

  SELECT COUNT(*) INTO v_squad_count
  FROM public.team_squads
  WHERE auction_id = p_auction_id AND team_id = p_team_id;

  IF v_squad_count >= v_auction.max_squad_size THEN
    RAISE EXCEPTION 'Team % has already reached the maximum squad size (%).', v_team.name, v_auction.max_squad_size;
  END IF;

  IF v_ap.current_bid = 0 THEN
    v_next_bid := COALESCE(p_amount, v_ap.base_price);
    IF v_next_bid < v_ap.base_price THEN
      RAISE EXCEPTION 'Opening bid cannot be less than base price.';
    END IF;
  ELSE
    v_next_bid := COALESCE(p_amount, v_ap.current_bid + v_auction.bid_increment);
    IF v_next_bid <= v_ap.current_bid THEN
      RAISE EXCEPTION 'Bid amount must exceed current highest bid.';
    END IF;
  END IF;

  IF v_team.remaining_purse < v_next_bid THEN
    RAISE EXCEPTION 'Insufficient purse for %. Remaining purse: ₹%', v_team.name, v_team.remaining_purse;
  END IF;

  UPDATE public.auction_players
  SET current_bid = v_next_bid,
      highest_bidder_team_id = p_team_id
  WHERE id = v_ap.id;

  INSERT INTO public.bids (auction_id, auction_player_id, player_id, team_id, amount, created_by)
  VALUES (p_auction_id, v_ap.id, v_ap.player_id, p_team_id, v_next_bid, auth.uid());

  UPDATE public.auctions
  SET timer_ends_at = NOW() + (timer_seconds || ' seconds')::INTERVAL,
      timer_paused_remaining = NULL,
      current_slide = CASE WHEN current_slide IN (1, 2, 3, 4) THEN 5 ELSE current_slide END
  WHERE id = p_auction_id;

  RETURN jsonb_build_object(
    'current_bid', v_next_bid,
    'team_id', p_team_id,
    'team_name', v_team.name
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_place_bid(UUID, UUID, NUMERIC) TO authenticated;

-- Atomic Mark SOLD + Purse Deduction + Squad Insertion
CREATE OR REPLACE FUNCTION public.admin_mark_player_sold(p_auction_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_auction public.auctions%ROWTYPE;
  v_ap public.auction_players%ROWTYPE;
  v_team public.teams%ROWTYPE;
  v_player public.players%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Admin access required.';
  END IF;

  SELECT * INTO v_auction FROM public.auctions WHERE id = p_auction_id FOR UPDATE;
  IF v_auction.current_auction_player_id IS NULL THEN
    RAISE EXCEPTION 'No active player selected.';
  END IF;

  SELECT * INTO v_ap FROM public.auction_players WHERE id = v_auction.current_auction_player_id FOR UPDATE;
  IF v_ap.status NOT IN ('bidding', 'paused') THEN
    RAISE EXCEPTION 'Player is not in active bidding state.';
  END IF;
  IF v_ap.highest_bidder_team_id IS NULL OR v_ap.current_bid <= 0 THEN
    RAISE EXCEPTION 'Cannot mark SOLD with no bids placed. Mark UNSOLD instead.';
  END IF;

  SELECT * INTO v_team FROM public.teams WHERE id = v_ap.highest_bidder_team_id FOR UPDATE;
  IF v_team.remaining_purse < v_ap.current_bid THEN
    RAISE EXCEPTION 'Winning team does not have sufficient purse remaining.';
  END IF;

  SELECT * INTO v_player FROM public.players WHERE id = v_ap.player_id;

  -- Deduct purse atomically
  UPDATE public.teams
  SET remaining_purse = remaining_purse - v_ap.current_bid
  WHERE id = v_team.id;

  -- Record squad membership (unique constraint prevents duplicate purchase)
  INSERT INTO public.team_squads (auction_id, team_id, player_id, purchase_price)
  VALUES (p_auction_id, v_team.id, v_ap.player_id, v_ap.current_bid);

  -- Mark auction player sold
  UPDATE public.auction_players
  SET status = 'sold',
      winning_team_id = v_team.id,
      final_price = v_ap.current_bid,
      sold_at = NOW()
  WHERE id = v_ap.id;

  -- Advance presentation to Slide 6 (Player Sold)
  UPDATE public.auctions
  SET current_slide = 6,
      timer_ends_at = NULL,
      timer_paused_remaining = NULL
  WHERE id = p_auction_id;

  INSERT INTO public.auction_updates (title, content, tag)
  VALUES (
    v_player.full_name || ' SOLD to ' || v_team.name,
    v_player.full_name || ' (' || v_player.playing_role || ') has been acquired by ' || v_team.name || ' for ₹' || TO_CHAR(v_ap.current_bid, 'FM99,99,99,999') || '.',
    'SOLD'
  );

  RETURN jsonb_build_object(
    'player_name', v_player.full_name,
    'team_name', v_team.name,
    'final_price', v_ap.current_bid
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_mark_player_sold(UUID) TO authenticated;

-- Mark UNSOLD
CREATE OR REPLACE FUNCTION public.admin_mark_player_unsold(p_auction_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_auction public.auctions%ROWTYPE;
  v_ap public.auction_players%ROWTYPE;
  v_player public.players%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Admin access required.';
  END IF;

  SELECT * INTO v_auction FROM public.auctions WHERE id = p_auction_id FOR UPDATE;
  IF v_auction.current_auction_player_id IS NULL THEN
    RAISE EXCEPTION 'No active player selected.';
  END IF;

  SELECT * INTO v_ap FROM public.auction_players WHERE id = v_auction.current_auction_player_id FOR UPDATE;
  IF v_ap.status NOT IN ('bidding', 'paused') THEN
    RAISE EXCEPTION 'Current player cannot be marked unsold from status %.', v_ap.status;
  END IF;

  SELECT * INTO v_player FROM public.players WHERE id = v_ap.player_id;

  UPDATE public.auction_players
  SET status = 'unsold',
      current_bid = 0,
      highest_bidder_team_id = NULL,
      winning_team_id = NULL,
      final_price = NULL
  WHERE id = v_ap.id;

  UPDATE public.auctions
  SET current_slide = 7,
      timer_ends_at = NULL,
      timer_paused_remaining = NULL
  WHERE id = p_auction_id;

  INSERT INTO public.auction_updates (title, content, tag)
  VALUES (
    v_player.full_name || ' went UNSOLD',
    v_player.full_name || ' (' || v_player.playing_role || ') received no bids at base price ₹' || TO_CHAR(v_ap.base_price, 'FM99,99,99,999') || '.',
    'UNSOLD'
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_mark_player_unsold(UUID) TO authenticated;

-- Reset current bidding on active player
CREATE OR REPLACE FUNCTION public.admin_reset_bidding(p_auction_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_auction public.auctions%ROWTYPE;
  v_ap public.auction_players%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Admin access required.';
  END IF;

  SELECT * INTO v_auction FROM public.auctions WHERE id = p_auction_id FOR UPDATE;
  IF v_auction.current_auction_player_id IS NULL THEN
    RAISE EXCEPTION 'No active player selected.';
  END IF;

  SELECT * INTO v_ap FROM public.auction_players WHERE id = v_auction.current_auction_player_id FOR UPDATE;
  IF v_ap.status NOT IN ('bidding', 'paused') THEN
    RAISE EXCEPTION 'Cannot reset an already completed player.';
  END IF;

  DELETE FROM public.bids WHERE auction_player_id = v_ap.id;

  UPDATE public.auction_players
  SET current_bid = 0,
      highest_bidder_team_id = NULL,
      status = 'bidding'
  WHERE id = v_ap.id;

  UPDATE public.auctions
  SET timer_ends_at = CASE WHEN status = 'live' THEN NOW() + (timer_seconds || ' seconds')::INTERVAL ELSE NULL END,
      timer_paused_remaining = timer_seconds
  WHERE id = p_auction_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_reset_bidding(UUID) TO authenticated;

-- Enable Supabase Realtime on live auction & core tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.auctions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.auction_players;
ALTER PUBLICATION supabase_realtime ADD TABLE public.bids;
ALTER PUBLICATION supabase_realtime ADD TABLE public.teams;
ALTER PUBLICATION supabase_realtime ADD TABLE public.team_squads;
ALTER PUBLICATION supabase_realtime ADD TABLE public.auction_updates;
ALTER PUBLICATION supabase_realtime ADD TABLE public.tournament_settings;
