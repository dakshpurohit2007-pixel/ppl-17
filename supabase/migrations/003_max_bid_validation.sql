-- ============================================================================
-- 003: Real-Time Max Bid Limit Validation in admin_place_bid
-- Max Bid = Remaining Purse - (max(0, Remaining Mandatory Slots - 1) * Min Base Price)
-- Defaults if unset: min_squad_size = 11, max_squad_size = 15, min_base_price = 2000
-- ============================================================================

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
  v_settings public.tournament_settings%ROWTYPE;
  v_ap public.auction_players%ROWTYPE;
  v_team public.teams%ROWTYPE;
  v_squad_count INTEGER;
  v_min_squad INTEGER;
  v_max_squad INTEGER;
  v_min_base NUMERIC;
  v_remaining_mandatory INTEGER;
  v_max_bid NUMERIC;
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

  SELECT * INTO v_settings FROM public.tournament_settings WHERE id = 1;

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

  v_min_squad := COALESCE(NULLIF(v_settings.min_squad_size, 0), NULLIF(v_auction.min_squad_size, 0), 11);
  v_max_squad := COALESCE(NULLIF(v_settings.max_squad_size, 0), NULLIF(v_auction.max_squad_size, 0), 15);
  v_min_base := COALESCE(NULLIF(v_settings.default_base_price, 0), NULLIF(v_auction.default_base_price, 0), 2000);

  IF v_squad_count >= v_max_squad THEN
    RAISE EXCEPTION 'Squad Full: Team % has reached the maximum squad size (%).', v_team.name, v_max_squad;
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

  v_remaining_mandatory := GREATEST(0, v_min_squad - v_squad_count);
  v_max_bid := GREATEST(0, v_team.remaining_purse - (GREATEST(0, v_remaining_mandatory - 1) * v_min_base));

  IF v_team.remaining_purse < v_next_bid THEN
    RAISE EXCEPTION 'Insufficient purse for %. Remaining purse: ₹%', v_team.name, v_team.remaining_purse;
  END IF;

  IF v_next_bid > v_max_bid THEN
    RAISE EXCEPTION 'Exceeds Max Bid for % (Max Bid: ₹%, Remaining Purse: ₹%).', v_team.name, v_max_bid, v_team.remaining_purse;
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
    'team_name', v_team.name,
    'max_bid', v_max_bid
  );
END;
$$;
