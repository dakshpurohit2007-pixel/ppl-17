import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Gavel,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Ban,
  AlertCircle,
  UserPlus,
  Clock,
} from 'lucide-react';
import AdminLayout from '../../components/layout/AdminLayout';
import LoadingScreen from '../../components/common/LoadingScreen';
import StatusBadge from '../../components/common/StatusBadge';
import { useLiveAuctionData } from '../../hooks/useLiveAuctionData';
import { useTournament } from '../../context/TournamentContext';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { calculateTeamBidMetrics, formatINR, calculateAge } from '../../lib/formatters';
import { playBidSound, playSoldHammerSound, playUnsoldSound } from '../../lib/sound';

export default function AdminLiveAuctionPage() {
  const { settings } = useTournament();
  const {
    auction,
    currentAuctionPlayer,
    teams,
    bids,
    auctionPlayers,
    teamSquads,
    secondsLeft,
    loading,
    refresh,
  } = useLiveAuctionData();

  const [eligiblePlayers, setEligiblePlayers] = useState([]);
  const [selectedPlayerId, setSelectedPlayerId] = useState('');
  const [basePriceOverride, setBasePriceOverride] = useState('');
  const [customBidAmount, setCustomBidAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const loadEligible = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    const { data } = await supabase
      .from('players')
      .select('id, player_code, full_name, playing_role, city, base_price')
      .eq('payment_status', 'Payment Verified')
      .eq('registration_status', 'Approved')
      .order('player_code');
    setEligiblePlayers(data || []);
  }, []);

  useEffect(() => {
    loadEligible();
  }, [loadEligible]);

  const availablePool = useMemo(() => {
    const soldIds = new Set(
      auctionPlayers.filter((a) => a.status === 'sold').map((a) => a.player_id)
    );
    return eligiblePlayers.filter((p) => !soldIds.has(p.id));
  }, [eligiblePlayers, auctionPlayers]);

  async function handleSelectPlayer(e) {
    e.preventDefault();
    if (!selectedPlayerId || !auction) return;
    setError('');
    setBusy(true);
    try {
      const { error: rpcErr } = await supabase.rpc('admin_select_auction_player', {
        p_auction_id: auction.id,
        p_player_id: selectedPlayerId,
        p_base_price: basePriceOverride ? Number(basePriceOverride) : null,
        p_slide: 4,
      });
      if (rpcErr) throw rpcErr;
      setBasePriceOverride('');
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleAuctionLive(nextStatus) {
    if (!auction) return;
    setError('');
    const payload = { status: nextStatus };
    if (nextStatus === 'paused') {
      payload.timer_paused_remaining = secondsLeft;
      payload.timer_ends_at = null;
    } else if (nextStatus === 'live') {
      const rem = auction.timer_paused_remaining || auction.timer_seconds || 30;
      payload.timer_ends_at = new Date(Date.now() + rem * 1000).toISOString();
      payload.timer_paused_remaining = null;
      if (!auction.started_at) payload.started_at = new Date().toISOString();
    }
    const { error: upErr } = await supabase.from('auctions').update(payload).eq('id', auction.id);
    if (upErr) setError(upErr.message);
    else refresh();
  }

  const minSquadSize =
    Number(settings.min_squad_size) > 0
      ? Number(settings.min_squad_size)
      : Number(auction?.min_squad_size) || 11;
  const maxSquadSize =
    Number(settings.max_squad_size) > 0
      ? Number(settings.max_squad_size)
      : Number(auction?.max_squad_size) || 15;
  const minBasePrice =
    Number(settings.default_base_price) > 0
      ? Number(settings.default_base_price)
      : Number(auction?.default_base_price) || 2000;

  async function handlePlaceBid(teamId, amountOverride = null) {
    if (!auction) return;
    const team = teams.find((t) => t.id === teamId);
    const targetBid = amountOverride ? Number(amountOverride) : nextBidAmount;
    if (team) {
      const count = teamSquads.filter((s) => s.team_id === team.id).length;
      const metrics = calculateTeamBidMetrics({
        remainingPurse: team.remaining_purse,
        squadCount: count,
        minSquadSize,
        maxSquadSize,
        minBasePrice,
      });
      if (metrics.isSquadFull) {
        setError(`${team.name} has reached Maximum Squad Size (${maxSquadSize}) — Squad Full.`);
        return;
      }
      if (targetBid > metrics.maxBid) {
        setError(
          `Blocked: Bid (${formatINR(targetBid)}) exceeds ${team.name}'s Max Bid (${formatINR(metrics.maxBid)}).`
        );
        return;
      }
    }
    setError('');
    setBusy(true);
    try {
      const { error: rpcErr } = await supabase.rpc('admin_place_bid', {
        p_auction_id: auction.id,
        p_team_id: teamId,
        p_amount: amountOverride ? Number(amountOverride) : null,
      });
      if (rpcErr) throw rpcErr;
      playBidSound(!auction.sound_enabled);
      setCustomBidAmount('');
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleSold() {
    if (!auction) return;
    setError('');
    setBusy(true);
    try {
      const { error: rpcErr } = await supabase.rpc('admin_mark_player_sold', {
        p_auction_id: auction.id,
      });
      if (rpcErr) throw rpcErr;
      playSoldHammerSound(!auction.sound_enabled);
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleUnsold() {
    if (!auction) return;
    setError('');
    setBusy(true);
    try {
      const { error: rpcErr } = await supabase.rpc('admin_mark_player_unsold', {
        p_auction_id: auction.id,
      });
      if (rpcErr) throw rpcErr;
      playUnsoldSound(!auction.sound_enabled);
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleResetBidding() {
    if (!auction || !window.confirm('Reset all bids for the current player?')) return;
    setError('');
    const { error: rpcErr } = await supabase.rpc('admin_reset_bidding', {
      p_auction_id: auction.id,
    });
    if (rpcErr) setError(rpcErr.message);
    else refresh();
  }

  const player = currentAuctionPlayer?.player;
  const nextBidAmount =
    currentAuctionPlayer && currentAuctionPlayer.current_bid > 0
      ? Number(currentAuctionPlayer.current_bid) + Number(auction?.bid_increment || 0)
      : Number(currentAuctionPlayer?.base_price || 0);

  return (
    <AdminLayout
      title="Live Auction Console"
      subtitle="Conduct live player bidding with atomic purse validation and real-time projector sync"
    >
      {loading ? (
        <LoadingScreen label="Loading live auction console..." />
      ) : (
        <div className="space-y-6">
          {error && (
            <div className="p-4 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-sm flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Top Bar: Select Next Player + Auction Controls */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <form
              onSubmit={handleSelectPlayer}
              className="lg:col-span-8 rounded-2xl bg-[#111827] border border-white/10 p-4 flex flex-col sm:flex-row gap-3 items-end"
            >
              <div className="flex-1 w-full">
                <label className="block text-xs text-gray-400 mb-1">
                  Eligible Approved Pool ({availablePool.length} remaining)
                </label>
                <select
                  value={selectedPlayerId}
                  onChange={(e) => setSelectedPlayerId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
                >
                  <option value="">-- Select Next Player --</option>
                  {availablePool.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.player_code} • {p.full_name} ({p.playing_role} - {p.city})
                    </option>
                  ))}
                </select>
              </div>
              <div className="w-full sm:w-40">
                <label className="block text-xs text-gray-400 mb-1">Base Price (₹)</label>
                <input
                  type="number"
                  value={basePriceOverride}
                  onChange={(e) => setBasePriceOverride(e.target.value)}
                  placeholder={String(auction?.default_base_price || 50000)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
                />
              </div>
              <button
                type="submit"
                disabled={!selectedPlayerId || busy}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#D4AF37] text-[#080B14] font-bold text-xs uppercase tracking-wider disabled:opacity-40"
              >
                <UserPlus className="h-4 w-4" /> Put On Block
              </button>
            </form>

            <div className="lg:col-span-4 rounded-2xl bg-[#111827] border border-white/10 p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs text-gray-400 mb-1">Auction State</div>
                <StatusBadge status={auction?.status || 'draft'} />
              </div>
              <div className="flex gap-2">
                {auction?.status !== 'live' ? (
                  <button
                    type="button"
                    onClick={() => handleToggleAuctionLive('live')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#22C55E] text-[#080B14] font-bold text-xs uppercase"
                  >
                    <Play className="h-4 w-4" /> Start / Resume
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleToggleAuctionLive('paused')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold text-xs uppercase"
                  >
                    <Pause className="h-4 w-4" /> Pause
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Current Block + Team Bid Pad */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Active Player Spotlight & Hammer Actions */}
            <div className="lg:col-span-5 rounded-2xl bg-[#111827] border border-[#D4AF37]/30 p-6 space-y-5">
              {!currentAuctionPlayer || !player ? (
                <div className="py-16 text-center text-gray-400 text-sm">
                  Select an approved player above to begin bidding.
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-4">
                    <img
                      src={player.photo_url}
                      alt={player.full_name}
                      className="h-24 w-24 rounded-2xl object-cover border border-[#D4AF37]/50"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-[#F3D778]">{player.player_code}</span>
                        <StatusBadge status={currentAuctionPlayer.status} />
                      </div>
                      <h2 className="font-display text-3xl font-bold uppercase text-white mt-1">
                        {player.full_name}
                      </h2>
                      <p className="text-xs text-gray-400">
                        {player.playing_role} • {player.city} • {calculateAge(player.date_of_birth)} yrs
                      </p>
                      <p className="text-xs text-gray-400">
                        {player.batting_style} / {player.bowling_style}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#080B14] border border-white/10 p-4 flex items-center justify-between">
                    <div>
                      <div className="text-xs text-gray-400">
                        {currentAuctionPlayer.current_bid > 0 ? 'Current Highest Bid' : 'Base Price'}
                      </div>
                      <div className="font-display text-4xl font-bold text-[#22C55E]">
                        {formatINR(
                          currentAuctionPlayer.current_bid > 0
                            ? currentAuctionPlayer.current_bid
                            : currentAuctionPlayer.base_price
                        )}
                      </div>
                      <div className="text-xs text-[#F3D778] mt-0.5">
                        {currentAuctionPlayer.highest_team
                          ? `Leading: ${currentAuctionPlayer.highest_team.name}`
                          : 'No bids placed yet'}
                      </div>
                    </div>

                    <div className="text-center px-4 py-2 rounded-xl bg-[#111827] border border-white/10">
                      <Clock className="h-4 w-4 text-[#D4AF37] mx-auto" />
                      <div className="font-display text-3xl font-bold text-white">{secondsLeft}s</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      disabled={
                        busy ||
                        currentAuctionPlayer.status === 'sold' ||
                        !currentAuctionPlayer.highest_bidder_team_id
                      }
                      onClick={handleSold}
                      className="py-3 rounded-xl bg-[#22C55E] text-[#080B14] font-heading font-bold uppercase text-xs flex items-center justify-center gap-1.5 disabled:opacity-40"
                    >
                      <CheckCircle2 className="h-4 w-4" /> Mark SOLD
                    </button>
                    <button
                      type="button"
                      disabled={busy || currentAuctionPlayer.status === 'sold'}
                      onClick={handleUnsold}
                      className="py-3 rounded-xl bg-red-500/20 text-red-300 border border-red-500/30 font-heading font-bold uppercase text-xs flex items-center justify-center gap-1.5 disabled:opacity-40"
                    >
                      <Ban className="h-4 w-4" /> Unsold
                    </button>
                    <button
                      type="button"
                      disabled={busy || currentAuctionPlayer.status === 'sold'}
                      onClick={handleResetBidding}
                      className="py-3 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 font-heading font-bold uppercase text-xs flex items-center justify-center gap-1.5 disabled:opacity-40"
                    >
                      <RotateCcw className="h-4 w-4" /> Reset
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Team Bidding Buttons */}
            <div className="lg:col-span-7 rounded-2xl bg-[#111827] border border-white/10 p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-heading text-xl font-bold text-white flex items-center gap-2">
                    <Gavel className="h-5 w-5 text-[#D4AF37]" /> Place Team Bid
                  </h3>
                  <p className="text-xs text-gray-400">
                    Next automatic bid: <span className="text-[#22C55E] font-bold">{formatINR(nextBidAmount)}</span>{' '}
                    (Increment: {formatINR(auction?.bid_increment)})
                  </p>
                </div>
                <input
                  type="number"
                  value={customBidAmount}
                  onChange={(e) => setCustomBidAmount(e.target.value)}
                  placeholder="Optional custom bid ₹"
                  className="px-3.5 py-2 rounded-xl bg-[#080B14] border border-white/15 text-xs text-white w-48"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {teams.map((t) => {
                  const targetBid = customBidAmount ? Number(customBidAmount) : nextBidAmount;
                  const isLeading = currentAuctionPlayer?.highest_bidder_team_id === t.id;
                  const count = teamSquads.filter((s) => s.team_id === t.id).length;
                  const metrics = calculateTeamBidMetrics({
                    remainingPurse: t.remaining_purse,
                    squadCount: count,
                    minSquadSize,
                    maxSquadSize,
                    minBasePrice,
                  });
                  const exceedsMaxBid =
                    Boolean(currentAuctionPlayer) &&
                    currentAuctionPlayer.status === 'bidding' &&
                    targetBid > metrics.maxBid;
                  const disabled =
                    busy ||
                    auction?.status !== 'live' ||
                    currentAuctionPlayer?.status !== 'bidding' ||
                    isLeading ||
                    metrics.isSquadFull ||
                    exceedsMaxBid;

                  return (
                    <button
                      key={t.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => handlePlaceBid(t.id, customBidAmount || null)}
                      className={`text-left p-4 rounded-xl border transition flex items-center justify-between gap-3 ${
                        isLeading
                          ? 'bg-[#22C55E]/15 border-[#22C55E] text-white'
                          : metrics.isSquadFull || exceedsMaxBid
                          ? 'bg-[#080B14]/60 border-red-500/30 text-gray-400 opacity-70 cursor-not-allowed'
                          : disabled
                          ? 'bg-[#080B14]/60 border-white/5 text-gray-500 opacity-50 cursor-not-allowed'
                          : 'bg-[#080B14] border-white/15 hover:border-[#D4AF37] text-white'
                      }`}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="font-heading font-bold text-base truncate">
                          {t.short_name} • {t.name}
                        </div>
                        <div className="text-[11px] text-gray-400">
                          Purse: {formatINR(t.remaining_purse, true)} • Slots Left: {metrics.slotsLeft} ({count}/{maxSquadSize})
                        </div>
                        <div className="text-[11px]">
                          Max Bid:{' '}
                          <span className={metrics.isSquadFull ? 'text-red-400 font-bold' : 'text-[#F3D778] font-bold'}>
                            {formatINR(metrics.maxBid, true)}
                          </span>
                        </div>
                      </div>
                      {isLeading ? (
                        <span className="px-3 py-1.5 rounded-lg bg-[#22C55E] text-[#080B14] font-bold text-xs shrink-0">
                          LEADING
                        </span>
                      ) : metrics.isSquadFull ? (
                        <span className="px-2.5 py-1.5 rounded-lg bg-red-500/20 border border-red-500/40 text-red-300 font-bold text-[11px] uppercase shrink-0">
                          Squad Full
                        </span>
                      ) : exceedsMaxBid ? (
                        <span className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold text-[11px] uppercase shrink-0">
                          Exceeds Max Bid
                        </span>
                      ) : (
                        <span className="px-3 py-1.5 rounded-lg bg-[#D4AF37] text-[#080B14] font-bold text-xs shrink-0">
                          Bid {formatINR(targetBid, true)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {bids.length > 0 && (
                <div className="pt-3 border-t border-white/10">
                  <div className="text-xs uppercase text-gray-400 mb-2">Recent Bids</div>
                  <div className="flex flex-wrap gap-2">
                    {bids.slice(0, 6).map((b) => (
                      <span
                        key={b.id}
                        className="px-2.5 py-1 rounded-lg bg-[#080B14] border border-white/10 text-xs text-gray-300"
                      >
                        <strong className="text-[#F3D778]">{b.team?.short_name}</strong>{' '}
                        {formatINR(b.amount, true)}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
