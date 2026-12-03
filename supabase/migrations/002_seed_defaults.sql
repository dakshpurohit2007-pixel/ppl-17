-- ============================================================================
-- DEFAULT TOURNAMENT CONFIGURATION & INITIAL AUCTION RECORD
-- Note: Teams & Players are NOT hardcoded sample data; they are created via
-- the real Admin Team Management & Player Registration flows.
-- ============================================================================

INSERT INTO public.tournament_settings (
  id,
  tournament_name,
  season_title,
  tagline,
  registration_fee,
  registration_open,
  upi_id,
  auction_date,
  auction_venue,
  initial_team_budget,
  default_base_price,
  default_bid_increment,
  min_squad_size,
  max_squad_size,
  auction_timer_seconds,
  rules_json,
  faqs_json
)
VALUES (
  1,
  'Premier Cricket League',
  'Season 17 Mega Auction',
  'Elite Franchise T20 Auction & Championship',
  1000,
  TRUE,
  'pplauction@upi',
  NOW() + INTERVAL '14 days',
  'Grand Pavilion Convention Arena',
  10000000,
  50000,
  25000,
  11,
  18,
  30,
  '[
    {"title": "Player Eligibility & Verification", "description": "Every player must complete the official registration form, pay the ₹1,000 registration fee, and upload a clear payment screenshot with a valid UTR. Only players whose payment is manually verified and registration is approved by the Admin enter the auction pool."},
    {"title": "Franchise Purse & Bidding", "description": "Each franchise starts with the configured auction budget. Bids cannot exceed a team remaining purse. Once the hammer falls (SOLD), the final bid is deducted immediately from the winning team purse."},
    {"title": "Squad Composition", "description": "Teams must maintain between the configured minimum and maximum squad sizes across Batsmen, Bowlers, All-rounders, and Wicketkeepers."},
    {"title": "Unsold Players", "description": "Players who receive no bids at their base price are marked UNSOLD and may be brought back in an accelerated round at the auctioneer discretion."}
  ]'::jsonb,
  '[
    {"question": "What is the player registration fee?", "answer": "The mandatory player registration fee is ₹1,000, payable via UPI or the official tournament QR code during registration."},
    {"question": "Is my payment verified automatically after uploading a screenshot?", "answer": "No. Every payment screenshot and UTR number is manually verified by the tournament administration team before approval."},
    {"question": "What happens if my payment is rejected?", "answer": "You can check your status on the Payment Status page using your Player ID and mobile number, view the admin remarks, and upload a corrected screenshot and UTR."},
    {"question": "Can team owners register on the website?", "answer": "No. Participating franchises and teams are created and managed exclusively by the tournament administration."}
  ]'::jsonb
)
ON CONFLICT (id) DO NOTHING;

-- Ensure at least one default auction session exists
INSERT INTO public.auctions (
  title,
  season,
  status,
  current_slide,
  timer_seconds,
  bid_increment,
  default_base_price,
  min_squad_size,
  max_squad_size
)
SELECT
  'Season 17 Mega Player Auction',
  '2026',
  'draft',
  1,
  30,
  25000,
  50000,
  11,
  18
WHERE NOT EXISTS (SELECT 1 FROM public.auctions);
