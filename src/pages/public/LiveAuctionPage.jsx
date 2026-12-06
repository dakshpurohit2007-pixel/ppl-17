import { Radio, Clock, Gavel, Shield, History, MonitorPlay } from 'lucide-react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import LoadingScreen from '../../components/common/LoadingScreen';
import StatusBadge from '../../components/common/StatusBadge';
import { useLiveAuctionData } from '../../hooks/useLiveAuctionData';
import { useTournament } from '../../context/TournamentContext';
import { calculateAge, calculateTeamBidMetrics, formatDateTime, formatINR } from '../../lib/formatters';

export default function LiveAuctionPage() {
  const { settings } = useTournament();
  const { auction, currentAuctionPlayer, teams, bids, teamSquads, secondsLeft, loading } =
    useLiveAuctionData();

  if (loading) {
    return (
      <PublicLayout>
        <LoadingScreen label="Connecting to live auction feed..." />
      </PublicLayout>
    );
  }

  const player = currentAuctionPlayer?.player;
  const highestTeam = currentAuctionPlayer?.highest_team;
  const displayBid =
    currentAuctionPlayer && currentAuctionPlayer.current_bid > 0
      ? currentAuctionPlayer.current_bid
      : currentAuctionPlayer?.base_price || 0;

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#22C55E] text-xs font-bold uppercase tracking-wider">
                <Radio className="h-3.5 w-3.5 animate-pulse" />
                {auction?.status?.toUpperCase() || 'OFFLINE'}
              </span>
              <span className="text-xs text-gray-400 uppercase tracking-widest">
                {auction?.season}
              </span>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase text-white mt-2">
              {auction?.title || 'Live Cricket Auction'}
            </h1>
          </div>

          <Link
            to="/studio/projector"
            target="_blank"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#F3D778] text-xs font-bold uppercase tracking-wider hover:bg-[#D4AF37]/25 transition"
          >
            <MonitorPlay className="h-4 w-4" /> Open Projector Screen
          </Link>
        </div>

        {/* Main Stage */}
        {!currentAuctionPlayer || !player ? (
          <div className="rounded-3xl bg-[#111827] border border-white/10 p-12 text-center space-y-3">
            <Gavel className="h-12 w-12 text-[#D4AF37] mx-auto" />
            <h2 className="font-heading text-2xl font-bold text-white">
              Waiting for Next Player on the Block
            </h2>
            <p className="text-sm text-gray-400">
              This screen updates automatically in real time as soon as the auctioneer selects a
              player and opens bidding.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Player Spotlight */}
            <div className="lg:col-span-7 rounded-3xl bg-[#111827] border border-[#D4AF37]/40 p-6 sm:p-8 shadow-gold space-y-6">
              <div className="flex flex-col sm:flex-row gap-6 items-center sm:items-start">
                <img
                  src={player.photo_url}
                  alt={player.full_name}
                  className="h-48 w-44 rounded-2xl object-cover border-2 border-[#D4AF37]/50 shrink-0"
                />
                <div className="flex-1 space-y-3 text-center sm:text-left">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-[#080B14] border border-[#D4AF37]/30 font-mono text-xs text-[#F3D778]">
                      {player.player_code}
                    </span>
                    <StatusBadge status={currentAuctionPlayer.status} />
                  </div>
                  <h2 className="font-display text-4xl sm:text-5xl font-bold uppercase text-white leading-none">
                    {player.full_name}
                  </h2>
                  <p className="text-sm text-gray-300">
                    {player.city} • Age {calculateAge(player.date_of_birth)}
                  </p>
                  <div className="grid grid-cols-3 gap-2 pt-2 text-xs">
                    <div className="rounded-xl bg-[#080B14] p-2.5 border border-white/10">
                      <span className="text-gray-500 block">Role</span>
                      <span className="font-bold text-white">{player.playing_role}</span>
                    </div>
                    <div className="rounded-xl bg-[#080B14] p-2.5 border border-white/10">
                      <span className="text-gray-500 block">Batting</span>
                      <span className="font-bold text-white">{player.batting_style}</span>
                    </div>
                    <div className="rounded-xl bg-[#080B14] p-2.5 border border-white/10">
                      <span className="text-gray-500 block">Bowling</span>
                      <span className="font-bold text-white truncate block">{player.bowling_style}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bid Display */}
              <div className="rounded-2xl bg-[#080B14] border border-white/10 p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                <div>
                  <span className="text-xs uppercase text-gray-400">
                    {currentAuctionPlayer.current_bid > 0 ? 'Current Highest Bid' : 'Base Price'}
                  </span>
                  <div className="font-display text-4xl sm:text-5xl font-bold text-[#22C55E] mt-1">
                    {formatINR(displayBid)}
                  </div>
                </div>

                <div>
                  <span className="text-xs uppercase text-gray-400">Highest Bidder</span>
                  <div className="font-heading text-xl font-bold text-[#F3D778] mt-1">
                    {highestTeam ? highestTeam.name : 'No Bids Yet'}
                  </div>
                  {auction && (
                    <span className="text-xs text-gray-500">
                      Increment: {formatINR(auction.bid_increment)}
                    </span>
                  )}
                </div>

                <div className="flex sm:justify-end">
                  <div
                    className={`inline-flex items-center gap-2 px-5 py-3 rounded-2xl border ${
                      secondsLeft <= 5 && auction?.status === 'live'
                        ? 'bg-red-500/20 border-red-500/50 text-red-300 animate-pulse'
                        : 'bg-[#111827] border-[#D4AF37]/30 text-[#F3D778]'
                    }`}
                  >
                    <Clock className="h-5 w-5" />
                    <span className="font-display text-3xl font-bold">{secondsLeft}s</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Bid History */}
            <div className="lg:col-span-5 rounded-3xl bg-[#111827] border border-white/10 p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h3 className="font-heading text-xl font-bold text-white flex items-center gap-2">
                  <History className="h-5 w-5 text-[#D4AF37]" /> Recent Bidding History
                </h3>
                <span className="text-xs text-gray-400">{bids.length} bids</span>
              </div>

              {bids.length === 0 ? (
                <p className="text-sm text-gray-400 py-10 text-center">
                  Awaiting opening bid at base price {formatINR(currentAuctionPlayer.base_price)}.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                  {bids.map((b, idx) => (
                    <div
                      key={b.id}
                      className={`rounded-xl p-3 border flex items-center justify-between ${
                        idx === 0
                          ? 'bg-[#22C55E]/10 border-[#22C55E]/40'
                          : 'bg-[#080B14] border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Shield className="h-4 w-4 text-[#D4AF37]" />
                        <div>
                          <div className="text-sm font-bold text-white">{b.team?.name}</div>
                          <div className="text-[11px] text-gray-400">{formatDateTime(b.created_at)}</div>
                        </div>
                      </div>
                      <div className="font-heading text-lg font-bold text-[#22C55E]">
                        {formatINR(b.amount)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Participating Teams Purse Tracker */}
        <div className="space-y-4">
          <h2 className="font-display text-3xl font-bold uppercase text-white">
            Participating Teams & Remaining Purse
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {teams.map((t) => {
              const count = teamSquads.filter((s) => s.team_id === t.id).length;
              const isLeading = highestTeam?.id === t.id;
              const metrics = calculateTeamBidMetrics({
                remainingPurse: t.remaining_purse,
                squadCount: count,
                minSquadSize: settings.min_squad_size,
                maxSquadSize: settings.max_squad_size,
                minBasePrice: settings.default_base_price,
              });
              return (
                <div
                  key={t.id}
                  className={`rounded-2xl p-4 border transition ${
                    isLeading
                      ? 'bg-[#22C55E]/10 border-[#22C55E]/50'
                      : 'bg-[#111827] border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {t.logo_url ? (
                      <img src={t.logo_url} alt={t.name} className="h-10 w-10 rounded-lg object-cover" />
                    ) : (
                      <div className="h-10 w-10 rounded-lg bg-[#D4AF37]/20 flex items-center justify-center font-display font-bold text-[#F3D778]">
                        {t.short_name}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-heading font-bold text-white truncate">{t.name}</div>
                      <div className="text-xs text-gray-400">
                        {metrics.isSquadFull
                          ? 'Squad Full'
                          : `${metrics.slotsLeft} slots left (${count}/${metrics.maxSquadSize})`}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-white/10 space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Purse Left</span>
                      <span className="font-bold text-[#22C55E]">{formatINR(t.remaining_purse, true)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Max Bid</span>
                      <span className={metrics.isSquadFull ? 'font-bold text-red-400' : 'font-bold text-[#F3D778]'}>
                        {formatINR(metrics.maxBid, true)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
