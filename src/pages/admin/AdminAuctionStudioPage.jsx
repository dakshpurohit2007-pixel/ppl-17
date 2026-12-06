import { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  MonitorPlay,
  Volume2,
  VolumeX,
  Play,
  Pause,
  CheckCircle2,
  Ban,
  Gavel,
  ExternalLink,
} from 'lucide-react';
import AdminLayout from '../../components/layout/AdminLayout';
import SlideRenderer from '../../components/auction/SlideRenderer';
import LoadingScreen from '../../components/common/LoadingScreen';
import { useTournament } from '../../context/TournamentContext';
import { useLiveAuctionData } from '../../hooks/useLiveAuctionData';
import { AUCTION_SLIDES } from '../../lib/constants';
import { supabase } from '../../lib/supabase';
import { calculateTeamBidMetrics, formatINR } from '../../lib/formatters';
import { playBidSound, playSoldHammerSound, playUnsoldSound } from '../../lib/sound';

export default function AdminAuctionStudioPage() {
  const { settings, stats } = useTournament();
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
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase
      .from('players')
      .select('id, player_code, full_name, playing_role, city')
      .eq('payment_status', 'Payment Verified')
      .eq('registration_status', 'Approved')
      .order('player_code')
      .then(({ data }) => setEligiblePlayers(data || []));
  }, []);

  const setSlide = useCallback(
    async (slideNum) => {
      if (!auction) return;
      const clamped = Math.max(1, Math.min(10, slideNum));
      await supabase.from('auctions').update({ current_slide: clamped }).eq('id', auction.id);
      refresh();
    },
    [auction, refresh]
  );

  const setSlideTeam = async (teamId) => {
    if (!auction) return;
    await supabase.from('auctions').update({ slide_team_id: teamId || null }).eq('id', auction.id);
    refresh();
  };

  const toggleSound = async () => {
    if (!auction) return;
    await supabase
      .from('auctions')
      .update({ sound_enabled: !auction.sound_enabled })
      .eq('id', auction.id);
    refresh();
  };

  // Keyboard shortcuts for fast presentation control
  useEffect(() => {
    function onKey(e) {
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      if (e.key === 'ArrowRight' && auction) setSlide(auction.current_slide + 1);
      if (e.key === 'ArrowLeft' && auction) setSlide(auction.current_slide - 1);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [auction, setSlide]);

  async function selectPlayerOnBlock(playerId) {
    if (!auction || !playerId) return;
    setError('');
    setBusy(true);
    try {
      const { error: rpcErr } = await supabase.rpc('admin_select_auction_player', {
        p_auction_id: auction.id,
        p_player_id: playerId,
        p_base_price: null,
        p_slide: 4,
      });
      if (rpcErr) throw rpcErr;
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function toggleBiddingStatus() {
    if (!auction) return;
    const next = auction.status === 'live' ? 'paused' : 'live';
    const payload = { status: next };
    if (next === 'paused') {
      payload.timer_paused_remaining = secondsLeft;
      payload.timer_ends_at = null;
    } else {
      const rem = auction.timer_paused_remaining || auction.timer_seconds || 30;
      payload.timer_ends_at = new Date(Date.now() + rem * 1000).toISOString();
      payload.timer_paused_remaining = null;
    }
    await supabase.from('auctions').update(payload).eq('id', auction.id);
    refresh();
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

  const nextBidAmount =
    currentAuctionPlayer && currentAuctionPlayer.current_bid > 0
      ? Number(currentAuctionPlayer.current_bid) + Number(auction?.bid_increment || 0)
      : Number(currentAuctionPlayer?.base_price || 0);

  async function handleQuickBid(teamId) {
    if (!auction) return;
    const team = teams.find((t) => t.id === teamId);
    if (team) {
      const count = teamSquads.filter((s) => s.team_id === tIdOrTeam(team.id)).length;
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
      if (nextBidAmount > metrics.maxBid) {
        setError(
          `Blocked: Next bid (${formatINR(nextBidAmount)}) exceeds ${team.name}'s Max Bid (${formatINR(metrics.maxBid)}).`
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
        p_amount: null,
      });
      if (rpcErr) throw rpcErr;
      playBidSound(!auction.sound_enabled);
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function tIdOrTeam(id) {
    return id;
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

  const soldIds = new Set(auctionPlayers.filter((a) => a.status === 'sold').map((a) => a.player_id));
  const pool = eligiblePlayers.filter((p) => !soldIds.has(p.id));

  return (
    <AdminLayout
      title="Auction Studio — Control Screen"
      subtitle="Control projector slides (1–10), live bidding, and widescreen LED synchronization"
    >
      {loading ? (
        <LoadingScreen label="Initializing Auction Studio..." />
      ) : (
        <div className="space-y-6">
          {/* Top Studio Action Bar */}
          <div className="rounded-2xl bg-[#111827] border border-[#D4AF37]/30 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSlide((auction?.current_slide || 1) - 1)}
                disabled={(auction?.current_slide || 1) <= 1}
                className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold flex items-center gap-1 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" /> Prev Slide
              </button>
              <button
                type="button"
                onClick={() => setSlide((auction?.current_slide || 1) + 1)}
                disabled={(auction?.current_slide || 1) >= 10}
                className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold flex items-center gap-1 disabled:opacity-40"
              >
                Next Slide <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={toggleSound}
                className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold flex items-center gap-1.5"
              >
                {auction?.sound_enabled ? (
                  <>
                    <Volume2 className="h-4 w-4 text-[#22C55E]" /> Sound On
                  </>
                ) : (
                  <>
                    <VolumeX className="h-4 w-4 text-red-400" /> Muted
                  </>
                )}
              </button>
            </div>

            <a
              href="/studio/projector"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B8901E] text-[#080B14] font-heading font-bold text-xs uppercase tracking-wider shadow-gold"
            >
              <MonitorPlay className="h-4 w-4" /> Launch Public Projector Screen
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs">
              {error}
            </div>
          )}

          {/* Slide Selector Grid (1 to 10) */}
          <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2">
            {AUCTION_SLIDES.map((s) => {
              const active = auction?.current_slide === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSlide(s.id)}
                  className={`p-2.5 rounded-xl border text-left transition ${
                    active
                      ? 'bg-[#D4AF37] text-[#080B14] border-[#D4AF37] font-bold'
                      : 'bg-[#111827] text-gray-300 border-white/10 hover:border-[#D4AF37]/40'
                  }`}
                >
                  <div className="text-[10px] font-mono opacity-80">SLIDE {s.id}</div>
                  <div className="text-xs truncate">{s.short}</div>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            {/* Live Projector Preview */}
            <div className="xl:col-span-8 space-y-2">
              <div className="text-xs uppercase tracking-wider text-gray-400 flex justify-between">
                <span>Live 16:9 Projector Output Preview (Arrow Left / Right shortcuts supported)</span>
                <span className="text-[#22C55E]">Realtime Synced</span>
              </div>
              <div className="rounded-2xl overflow-hidden shadow-2xl">
                <SlideRenderer
                  slideNumber={auction?.current_slide || 1}
                  settings={settings}
                  stats={stats}
                  auction={auction}
                  currentAuctionPlayer={currentAuctionPlayer}
                  teams={teams}
                  teamSquads={teamSquads}
                  auctionPlayers={auctionPlayers}
                  bids={bids}
                  secondsLeft={secondsLeft}
                />
              </div>
            </div>

            {/* Side Control Deck */}
            <div className="xl:col-span-4 space-y-4">
              {/* Player & Team Spotlight Selectors */}
              <div className="rounded-2xl bg-[#111827] border border-white/10 p-4 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-[#D4AF37]">
                  Stage Controls
                </div>
                <div className="flex gap-2">
                  <select
                    value={selectedPlayerId}
                    onChange={(e) => setSelectedPlayerId(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl bg-[#080B14] border border-white/15 text-xs text-white"
                  >
                    <option value="">Select Next Player...</option>
                    {pool.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.player_code} • {p.full_name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!selectedPlayerId || busy}
                    onClick={() => selectPlayerOnBlock(selectedPlayerId)}
                    className="px-3 py-2 rounded-xl bg-[#D4AF37] text-[#080B14] font-bold text-xs uppercase disabled:opacity-40"
                  >
                    Load
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] text-gray-400 mb-1">
                    Team Spotlight (for Slides 3, 8, 9)
                  </label>
                  <select
                    value={auction?.slide_team_id || ''}
                    onChange={(e) => setSlideTeam(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#080B14] border border-white/15 text-xs text-white"
                  >
                    <option value="">Default (First Team)</option>
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={toggleBiddingStatus}
                    className={`py-2.5 rounded-xl font-bold text-xs uppercase flex items-center justify-center gap-1 ${
                      auction?.status === 'live'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : 'bg-[#22C55E] text-[#080B14]'
                    }`}
                  >
                    {auction?.status === 'live' ? (
                      <>
                        <Pause className="h-3.5 w-3.5" /> Pause
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" /> Start
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={busy || !currentAuctionPlayer?.highest_bidder_team_id}
                    onClick={handleSold}
                    className="py-2.5 rounded-xl bg-[#22C55E]/20 text-[#22C55E] border border-[#22C55E]/40 font-bold text-xs uppercase flex items-center justify-center gap-1 disabled:opacity-40"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> SOLD
                  </button>
                  <button
                    type="button"
                    disabled={busy || !currentAuctionPlayer}
                    onClick={handleUnsold}
                    className="py-2.5 rounded-xl bg-red-500/20 text-red-300 border border-red-500/30 font-bold text-xs uppercase flex items-center justify-center gap-1 disabled:opacity-40"
                  >
                    <Ban className="h-3.5 w-3.5" /> UNSOLD
                  </button>
                </div>
              </div>

              {/* Quick Team Bid Pad */}
              <div className="rounded-2xl bg-[#111827] border border-white/10 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-gray-300 flex items-center gap-1.5">
                    <Gavel className="h-3.5 w-3.5 text-[#D4AF37]" /> Quick Bid Console
                  </div>
                  {currentAuctionPlayer && (
                    <span className="text-[11px] font-mono text-[#22C55E]">
                      Next: {formatINR(nextBidAmount, true)}
                    </span>
                  )}
                </div>
                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {teams.map((t) => {
                    const isLeading = currentAuctionPlayer?.highest_bidder_team_id === t.id;
                    const squadCount = teamSquads.filter((s) => s.team_id === t.id).length;
                    const metrics = calculateTeamBidMetrics({
                      remainingPurse: t.remaining_purse,
                      squadCount,
                      minSquadSize,
                      maxSquadSize,
                      minBasePrice,
                    });
                    const exceedsMaxBid =
                      Boolean(currentAuctionPlayer) &&
                      currentAuctionPlayer.status === 'bidding' &&
                      nextBidAmount > metrics.maxBid;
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
                        onClick={() => handleQuickBid(t.id)}
                        className={`w-full px-3 py-2.5 rounded-xl border text-xs flex flex-col gap-1.5 text-left transition ${
                          isLeading
                            ? 'bg-[#22C55E]/15 border-[#22C55E] text-white'
                            : metrics.isSquadFull || exceedsMaxBid
                            ? 'bg-[#080B14]/70 border-red-500/30 text-gray-400 opacity-70 cursor-not-allowed'
                            : 'bg-[#080B14] border-white/10 hover:border-[#D4AF37] text-white disabled:opacity-45'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 w-full">
                          <span className="font-semibold truncate">{t.short_name} • {t.name}</span>
                          {isLeading ? (
                            <span className="px-2 py-0.5 rounded bg-[#22C55E]/20 text-[#22C55E] text-[10px] font-bold uppercase shrink-0">
                              Leading
                            </span>
                          ) : metrics.isSquadFull ? (
                            <span className="px-2 py-0.5 rounded bg-red-500/20 border border-red-500/40 text-red-300 text-[10px] font-bold uppercase shrink-0">
                              Squad Full
                            </span>
                          ) : exceedsMaxBid ? (
                            <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-bold uppercase shrink-0">
                              Exceeds Max Bid
                            </span>
                          ) : (
                            <span className="text-[#22C55E] font-mono shrink-0">
                              Purse: {formatINR(t.remaining_purse, true)}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-gray-400 w-full">
                          <span>
                            Max Bid:{' '}
                            <strong className={metrics.isSquadFull ? 'text-red-400' : 'text-[#F3D778]'}>
                              {formatINR(metrics.maxBid, true)}
                            </strong>
                          </span>
                          <span>
                            Slots Left: <strong className="text-white">{metrics.slotsLeft}</strong> ({metrics.squadCount}/{metrics.maxSquadSize})
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
