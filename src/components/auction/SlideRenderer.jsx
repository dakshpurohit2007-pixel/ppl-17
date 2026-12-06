import { AnimatePresence, motion } from 'framer-motion';
import { Trophy, Clock, Shield, Crown, User, MapPin, Sparkles, Gavel, Ban } from 'lucide-react';
import CountdownTimer from '../common/CountdownTimer';
import { calculateAge, calculateTeamBidMetrics, formatDateTime, formatINR } from '../../lib/formatters';

export default function SlideRenderer({
  slideNumber = 1,
  settings,
  stats,
  auction,
  currentAuctionPlayer,
  teams = [],
  teamSquads = [],
  auctionPlayers = [],
  bids = [],
  secondsLeft = 0,
}) {
  const player = currentAuctionPlayer?.player;
  const highestTeam = currentAuctionPlayer?.highest_team;
  const winningTeam = currentAuctionPlayer?.winning_team || highestTeam;
  const selectedTeam =
    teams.find((t) => t.id === auction?.slide_team_id) || teams[0] || null;

  const selectedTeamSquad = selectedTeam
    ? teamSquads.filter((s) => s.team_id === selectedTeam.id)
    : [];

  const minSquadSize =
    Number(settings?.min_squad_size) > 0
      ? Number(settings.min_squad_size)
      : Number(auction?.min_squad_size) || 11;
  const maxSquadSize =
    Number(settings?.max_squad_size) > 0
      ? Number(settings.max_squad_size)
      : Number(auction?.max_squad_size) || 15;
  const minBasePrice =
    Number(settings?.default_base_price) > 0
      ? Number(settings.default_base_price)
      : Number(auction?.default_base_price) || 2000;

  const getTeamMetrics = (team) => {
    if (!team) return null;
    const count = teamSquads.filter((s) => s.team_id === team.id).length;
    return calculateTeamBidMetrics({
      remainingPurse: team.remaining_purse,
      squadCount: count,
      minSquadSize,
      maxSquadSize,
      minBasePrice,
    });
  };

  const selectedTeamMetrics = getTeamMetrics(selectedTeam);

  const soldList = auctionPlayers.filter((a) => a.status === 'sold');
  const unsoldList = auctionPlayers.filter((a) => a.status === 'unsold');
  const highestPriced = soldList.reduce(
    (max, c) => (Number(c.final_price || 0) > Number(max?.final_price || 0) ? c : max),
    null
  );
  const highestSpendingTeam = teams.reduce((max, t) => {
    const spent = Number(t.initial_budget) - Number(t.remaining_purse);
    const maxSpent = max ? Number(max.initial_budget) - Number(max.remaining_purse) : -1;
    return spent > maxSpent ? t : max;
  }, null);
  const totalAuctionSpend = soldList.reduce((acc, a) => acc + Number(a.final_price || 0), 0);

  return (
    <div className="relative w-full aspect-video bg-[#080B14] text-white overflow-hidden stadium-grid select-none flex flex-col justify-between p-6 sm:p-10 lg:p-14 border border-[#D4AF37]/25">
      {/* Decorative Stadium Spotlight */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(212,175,55,0.22),transparent_60%)] pointer-events-none" />

      {/* Top Broadcast Header */}
      <div className="relative z-10 flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-3">
          {settings.logo_url ? (
            <img
              src={settings.logo_url}
              alt={settings.tournament_name}
              className="h-9 w-9 sm:h-11 sm:w-11 rounded-xl object-cover border border-[#D4AF37]/50"
            />
          ) : (
            <div className="h-9 w-9 sm:h-11 sm:w-11 rounded-xl bg-[#D4AF37] flex items-center justify-center">
              <Trophy className="h-5 w-5 text-[#080B14]" />
            </div>
          )}
          <div>
            <div className="font-display text-xl sm:text-2xl font-bold uppercase tracking-wider leading-none">
              {settings.tournament_name}
            </div>
            <div className="text-[10px] sm:text-xs uppercase tracking-[0.25em] text-[#D4AF37]">
              {auction?.title || settings.season_title}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-mono text-gray-300">
            SLIDE {slideNumber} / 10
          </span>
          {auction?.status === 'live' && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#22C55E]/20 border border-[#22C55E]/40 text-[#22C55E] text-xs font-bold uppercase">
              <span className="h-2 w-2 rounded-full bg-[#22C55E] animate-ping" />
              LIVE
            </span>
          )}
        </div>
      </div>

      {/* Main Slide Body */}
      <div className="relative z-10 flex-1 flex items-center justify-center py-4 overflow-hidden">
        <AnimatePresence mode="wait">
          {/* SLIDE 1 – AUCTION OPENING */}
          {slideNumber === 1 && (
            <motion.div
              key="slide-1"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45 }}
              className="text-center space-y-5 max-w-4xl"
            >
              {settings.logo_url ? (
                <img
                  src={settings.logo_url}
                  alt={settings.tournament_name}
                  className="h-28 w-28 mx-auto rounded-3xl object-cover border-2 border-[#D4AF37] shadow-gold"
                />
              ) : (
                <div className="h-24 w-24 mx-auto rounded-3xl bg-gradient-to-br from-[#D4AF37] to-[#8B6F18] flex items-center justify-center shadow-gold">
                  <Trophy className="h-12 w-12 text-[#080B14]" />
                </div>
              )}
              <div className="text-sm sm:text-base uppercase tracking-[0.35em] text-[#D4AF37] font-heading font-bold">
                {auction?.season || settings.season_title}
              </div>
              <h1 className="font-display text-5xl sm:text-7xl lg:text-8xl font-bold uppercase tracking-wide gold-gradient-text leading-none">
                {settings.tournament_name}
              </h1>
              <div className="font-heading text-2xl sm:text-3xl font-bold text-white uppercase tracking-widest">
                {auction?.title || 'Grand Player Auction'}
              </div>
              <div className="inline-flex items-center gap-3 px-6 py-2.5 rounded-full bg-[#111827] border border-[#D4AF37]/40 text-sm text-gray-200">
                <span>{formatDateTime(settings.auction_date)}</span>
                <span className="text-[#D4AF37]">•</span>
                <span>{settings.auction_venue}</span>
              </div>
              <div className="flex justify-center pt-2">
                <CountdownTimer targetDate={settings.auction_date} compact />
              </div>
            </motion.div>
          )}

          {/* SLIDE 2 – WELCOME */}
          {slideNumber === 2 && (
            <motion.div
              key="slide-2"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="text-center space-y-6 max-w-4xl"
            >
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#F3D778] text-xs font-bold uppercase tracking-widest">
                <Sparkles className="h-4 w-4" /> Official Welcome
              </span>
              <h2 className="font-display text-5xl sm:text-7xl font-bold uppercase text-white leading-none">
                Welcome Franchises & Players
              </h2>
              <p className="text-base sm:text-xl text-gray-300 leading-relaxed max-w-3xl mx-auto">
                {settings.about_description}
              </p>
              <div className="grid grid-cols-3 gap-6 pt-4 max-w-2xl mx-auto">
                <div className="rounded-2xl bg-[#111827]/90 border border-white/10 p-4">
                  <div className="font-display text-4xl font-bold text-[#F3D778]">
                    {stats?.total_approved || 0}
                  </div>
                  <div className="text-xs uppercase text-gray-400">Verified Players</div>
                </div>
                <div className="rounded-2xl bg-[#111827]/90 border border-white/10 p-4">
                  <div className="font-display text-4xl font-bold text-white">
                    {teams.length}
                  </div>
                  <div className="text-xs uppercase text-gray-400">Franchises</div>
                </div>
                <div className="rounded-2xl bg-[#111827]/90 border border-white/10 p-4">
                  <div className="font-display text-4xl font-bold text-[#22C55E]">
                    {formatINR(settings.initial_team_budget, true)}
                  </div>
                  <div className="text-xs uppercase text-gray-400">Team Budget</div>
                </div>
              </div>
            </motion.div>
          )}

          {/* SLIDE 3 – TEAM INTRODUCTION */}
          {slideNumber === 3 && (
            <motion.div
              key={`slide-3-${selectedTeam?.id}`}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              className="w-full max-w-5xl"
            >
              {!selectedTeam ? (
                <div className="text-center text-gray-400">No franchise teams created yet.</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center bg-[#111827]/90 border border-[#D4AF37]/40 rounded-3xl p-8 sm:p-10 shadow-gold">
                  <div className="md:col-span-5 flex flex-col items-center">
                    {selectedTeam.logo_url ? (
                      <img
                        src={selectedTeam.logo_url}
                        alt={selectedTeam.name}
                        className="h-44 w-44 sm:h-52 sm:w-52 rounded-3xl object-cover border-2 border-[#D4AF37]/60 bg-[#080B14]"
                      />
                    ) : (
                      <div className="h-44 w-44 rounded-3xl bg-[#D4AF37]/20 border-2 border-[#D4AF37] flex items-center justify-center font-display text-6xl font-bold text-[#F3D778]">
                        {selectedTeam.short_name}
                      </div>
                    )}
                  </div>
                  <div className="md:col-span-7 space-y-5">
                    <div>
                      <span className="text-xs uppercase tracking-[0.25em] text-[#D4AF37] font-bold">
                        Franchise Spotlight • {selectedTeam.team_code}
                      </span>
                      <h2 className="font-display text-5xl sm:text-6xl font-bold uppercase text-white leading-none mt-1">
                        {selectedTeam.name}
                      </h2>
                      <div className="flex items-center gap-1.5 text-sm text-gray-400 mt-1">
                        <MapPin className="h-4 w-4 text-[#D4AF37]" /> {selectedTeam.location}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="rounded-xl bg-[#080B14] border border-white/10 p-4">
                        <div className="text-xs text-gray-400 flex items-center gap-1">
                          <User className="h-3.5 w-3.5 text-[#D4AF37]" /> Franchise Owner
                        </div>
                        <div className="font-heading text-xl font-bold text-white mt-1">
                          {selectedTeam.owner_name}
                        </div>
                      </div>
                      <div className="rounded-xl bg-[#080B14] border border-white/10 p-4">
                        <div className="text-xs text-gray-400 flex items-center gap-1">
                          <Crown className="h-3.5 w-3.5 text-[#D4AF37]" /> Team Captain
                        </div>
                        <div className="font-heading text-xl font-bold text-white mt-1">
                          {selectedTeam.captain_name}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="rounded-2xl bg-[#080B14] border border-[#22C55E]/40 p-3.5">
                        <span className="text-[11px] uppercase tracking-wider text-gray-400 block">
                          Remaining Purse
                        </span>
                        <span className="font-display text-3xl font-bold text-[#22C55E]">
                          {formatINR(selectedTeam.remaining_purse, true)}
                        </span>
                      </div>
                      <div className="rounded-2xl bg-[#080B14] border border-[#D4AF37]/40 p-3.5">
                        <span className="text-[11px] uppercase tracking-wider text-gray-400 block">
                          Max Bid Limit
                        </span>
                        <span
                          className={`font-display text-3xl font-bold ${
                            selectedTeamMetrics?.isSquadFull ? 'text-red-400' : 'text-[#F3D778]'
                          }`}
                        >
                          {formatINR(selectedTeamMetrics?.maxBid || 0, true)}
                        </span>
                      </div>
                      <div className="rounded-2xl bg-[#080B14] border border-white/15 p-3.5">
                        <span className="text-[11px] uppercase tracking-wider text-gray-400 block">
                          Slots Left
                        </span>
                        <span className="font-display text-3xl font-bold text-white">
                          {selectedTeamMetrics?.isSquadFull
                            ? 'Squad Full'
                            : `${selectedTeamMetrics?.slotsLeft ?? 0} (${selectedTeamSquad.length}/${maxSquadSize})`}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* SLIDE 4 – PLAYER INTRODUCTION */}
          {slideNumber === 4 && (
            <motion.div
              key={`slide-4-${player?.id}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="w-full max-w-5xl"
            >
              {!player ? (
                <div className="text-center text-gray-400 text-lg">
                  Select a player in the Auction Control Screen to introduce them.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center bg-[#111827]/90 border border-[#D4AF37]/40 rounded-3xl p-6 sm:p-10 shadow-gold">
                  <div className="md:col-span-5">
                    <img
                      src={player.photo_url}
                      alt={player.full_name}
                      className="w-full aspect-[4/4.5] max-h-80 object-cover rounded-3xl border-2 border-[#D4AF37]/60"
                    />
                  </div>
                  <div className="md:col-span-7 space-y-5">
                    <div>
                      <span className="px-3 py-1 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/40 font-mono text-xs text-[#F3D778]">
                        {player.player_code}
                      </span>
                      <h2 className="font-display text-5xl sm:text-6xl font-bold uppercase text-white leading-none mt-3">
                        {player.full_name}
                      </h2>
                      <p className="text-base text-gray-300 mt-1">
                        {player.city} • Age {calculateAge(player.date_of_birth)} Years
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div className="rounded-xl bg-[#080B14] border border-white/10 p-3.5">
                        <div className="text-[11px] uppercase text-gray-400">Role</div>
                        <div className="font-heading text-lg font-bold text-[#F3D778] mt-0.5">
                          {player.playing_role}
                        </div>
                      </div>
                      <div className="rounded-xl bg-[#080B14] border border-white/10 p-3.5">
                        <div className="text-[11px] uppercase text-gray-400">Batting</div>
                        <div className="font-heading text-lg font-bold text-white mt-0.5">
                          {player.batting_style}
                        </div>
                      </div>
                      <div className="rounded-xl bg-[#080B14] border border-white/10 p-3.5">
                        <div className="text-[11px] uppercase text-gray-400">Bowling</div>
                        <div className="font-heading text-lg font-bold text-white mt-0.5 truncate">
                          {player.bowling_style}
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#080B14] border border-[#D4AF37]/40 p-4 flex items-center justify-between">
                      <span className="text-sm uppercase tracking-wider text-gray-300">
                        Base Price
                      </span>
                      <span className="font-display text-4xl font-bold text-[#F3D778]">
                        {formatINR(currentAuctionPlayer?.base_price)}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* SLIDE 5 – LIVE BIDDING */}
          {slideNumber === 5 && (
            <motion.div
              key={`slide-5-${player?.id}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full max-w-6xl space-y-5"
            >
              {!player ? (
                <div className="text-center text-gray-400">No active player on the block.</div>
              ) : (
                <>
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                    <div className="lg:col-span-5 flex items-center gap-5 bg-[#111827] border border-white/15 rounded-3xl p-5">
                      <img
                        src={player.photo_url}
                        alt={player.full_name}
                        className="h-36 w-32 rounded-2xl object-cover border border-[#D4AF37]/50 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-mono text-xs text-[#F3D778]">{player.player_code}</div>
                        <h2 className="font-display text-4xl font-bold uppercase text-white truncate">
                          {player.full_name}
                        </h2>
                        <div className="text-sm text-gray-300">{player.playing_role}</div>
                        <div className="text-xs text-gray-400 mt-1">
                          {player.batting_style} • {player.bowling_style}
                        </div>
                        <div className="text-xs text-[#D4AF37] mt-2">
                          Base: {formatINR(currentAuctionPlayer.base_price)}
                        </div>
                      </div>
                    </div>

                    <div className="lg:col-span-5 bg-[#111827] border-2 border-[#22C55E]/50 rounded-3xl p-6 text-center shadow-live">
                      <div className="text-xs uppercase tracking-widest text-gray-400">
                        {currentAuctionPlayer.current_bid > 0 ? 'Current Highest Bid' : 'Opening Base Bid'}
                      </div>
                      <motion.div
                        key={currentAuctionPlayer.current_bid}
                        initial={{ scale: 1.12 }}
                        animate={{ scale: 1 }}
                        className="font-display text-5xl sm:text-6xl font-bold text-[#22C55E] mt-1"
                      >
                        {formatINR(
                          currentAuctionPlayer.current_bid > 0
                            ? currentAuctionPlayer.current_bid
                            : currentAuctionPlayer.base_price
                        )}
                      </motion.div>
                      <div className="mt-2 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#080B14] border border-[#D4AF37]/40 text-sm font-bold text-[#F3D778]">
                        <Shield className="h-4 w-4" />
                        {highestTeam ? highestTeam.name : 'Awaiting Opening Bid'}
                      </div>
                    </div>

                    <div className="lg:col-span-2 flex flex-col items-center justify-center bg-[#111827] border border-[#D4AF37]/30 rounded-3xl p-5">
                      <Clock className="h-6 w-6 text-[#D4AF37] mb-1" />
                      <div
                        className={`font-display text-5xl font-bold ${
                          secondsLeft <= 5 ? 'text-red-400 animate-pulse' : 'text-white'
                        }`}
                      >
                        {secondsLeft}s
                      </div>
                      <div className="text-[10px] uppercase tracking-widest text-gray-400">
                        Increment {formatINR(auction?.bid_increment, true)}
                      </div>
                    </div>
                  </div>

                  {/* Competing Teams Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
                    {teams.slice(0, 6).map((t) => {
                      const isLeading = highestTeam?.id === t.id;
                      const recentlyBid = bids.some((b) => b.team_id === t.id);
                      const m = getTeamMetrics(t);
                      return (
                        <div
                          key={t.id}
                          className={`rounded-xl px-3 py-2 border text-xs transition ${
                            isLeading
                              ? 'bg-[#22C55E]/20 border-[#22C55E] text-white'
                              : m?.isSquadFull
                              ? 'bg-[#111827]/70 border-red-500/35 text-gray-400'
                              : recentlyBid
                              ? 'bg-[#D4AF37]/15 border-[#D4AF37]/40 text-white'
                              : 'bg-[#111827]/80 border-white/10 text-gray-400'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-bold truncate text-white">{t.short_name}</span>
                            {m?.isSquadFull ? (
                              <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-red-500/20 text-red-300">
                                Full
                              </span>
                            ) : (
                              <span className="text-[10px] text-gray-400">
                                {m?.slotsLeft} left
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#22C55E] font-semibold">
                            Purse: {formatINR(t.remaining_purse, true)}
                          </div>
                          <div className="text-[11px] text-[#F3D778]">
                            Max Bid: {formatINR(m?.maxBid || 0, true)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </motion.div>
          )}

          {/* SLIDE 6 – PLAYER SOLD */}
          {slideNumber === 6 && (
            <motion.div
              key={`slide-6-${player?.id}`}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', bounce: 0.4 }}
              className="w-full max-w-5xl rounded-3xl bg-gradient-to-br from-[#111827] via-[#0B1F16] to-[#111827] border-2 border-[#22C55E] p-8 sm:p-10 shadow-live text-center space-y-6"
            >
              <div className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-[#22C55E] text-[#080B14] font-display text-3xl font-bold uppercase tracking-widest">
                <Gavel className="h-6 w-6" /> SOLD!
              </div>

              {player && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                  <img
                    src={player.photo_url}
                    alt={player.full_name}
                    className="h-44 w-44 mx-auto rounded-3xl object-cover border-2 border-[#22C55E]"
                  />
                  <div className="space-y-2">
                    <div className="font-mono text-xs text-[#F3D778]">{player.player_code}</div>
                    <h2 className="font-display text-5xl font-bold uppercase text-white leading-none">
                      {player.full_name}
                    </h2>
                    <p className="text-sm text-gray-300">{player.playing_role}</p>
                    <div className="font-display text-5xl font-bold text-[#22C55E] pt-2">
                      {formatINR(currentAuctionPlayer?.final_price || currentAuctionPlayer?.current_bid)}
                    </div>
                  </div>
                  <div className="flex flex-col items-center space-y-2">
                    {winningTeam?.logo_url ? (
                      <img
                        src={winningTeam.logo_url}
                        alt={winningTeam.name}
                        className="h-28 w-28 rounded-2xl object-cover border border-[#D4AF37]/50"
                      />
                    ) : (
                      <div className="h-24 w-24 rounded-2xl bg-[#D4AF37]/20 border border-[#D4AF37] flex items-center justify-center font-display text-4xl font-bold text-[#F3D778]">
                        {winningTeam?.short_name || 'TEAM'}
                      </div>
                    )}
                    <div className="font-heading text-2xl font-bold text-[#F3D778]">
                      {winningTeam?.name || 'Winning Team'}
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* SLIDE 7 – PLAYER UNSOLD */}
          {slideNumber === 7 && (
            <motion.div
              key={`slide-7-${player?.id}`}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-3xl rounded-3xl bg-[#111827] border-2 border-red-500/60 p-8 sm:p-12 text-center space-y-5"
            >
              <div className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-red-500/20 border border-red-500/50 text-red-400 font-display text-3xl font-bold uppercase tracking-widest">
                <Ban className="h-6 w-6" /> UNSOLD
              </div>
              {player && (
                <div className="flex flex-col items-center space-y-3">
                  <img
                    src={player.photo_url}
                    alt={player.full_name}
                    className="h-40 w-40 rounded-3xl object-cover grayscale border border-white/20"
                  />
                  <h2 className="font-display text-5xl font-bold uppercase text-white">
                    {player.full_name}
                  </h2>
                  <p className="text-sm text-gray-400">
                    Base Price: {formatINR(currentAuctionPlayer?.base_price)}
                  </p>
                </div>
              )}
            </motion.div>
          )}

          {/* SLIDE 8 – TEAM SQUAD */}
          {slideNumber === 8 && (
            <motion.div
              key={`slide-8-${selectedTeam?.id}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="w-full max-w-6xl space-y-5"
            >
              {!selectedTeam ? (
                <div className="text-center text-gray-400">No team selected.</div>
              ) : (
                <>
                  <div className="flex items-center justify-between bg-[#111827] border border-[#D4AF37]/30 rounded-2xl p-4">
                    <div className="flex items-center gap-3">
                      {selectedTeam.logo_url && (
                        <img
                          src={selectedTeam.logo_url}
                          alt={selectedTeam.name}
                          className="h-12 w-12 rounded-xl object-cover"
                        />
                      )}
                      <div>
                        <h2 className="font-display text-3xl font-bold uppercase text-white leading-none">
                          {selectedTeam.name} — Squad ({selectedTeamSquad.length}/{maxSquadSize})
                        </h2>
                        <span className="text-xs text-gray-400">
                          Spent: {formatINR(Number(selectedTeam.initial_budget) - Number(selectedTeam.remaining_purse), true)} •{' '}
                          {selectedTeamMetrics?.isSquadFull
                            ? 'Squad Full'
                            : `Slots Left: ${selectedTeamMetrics?.slotsLeft}`}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-6 text-right">
                      <div>
                        <div className="text-[11px] uppercase text-gray-400">Max Bid</div>
                        <div
                          className={`font-display text-2xl font-bold ${
                            selectedTeamMetrics?.isSquadFull ? 'text-red-400' : 'text-[#F3D778]'
                          }`}
                        >
                          {formatINR(selectedTeamMetrics?.maxBid || 0, true)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] uppercase text-gray-400">Remaining Purse</div>
                        <div className="font-display text-3xl font-bold text-[#22C55E]">
                          {formatINR(selectedTeam.remaining_purse, true)}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 max-h-72 overflow-hidden">
                    {selectedTeamSquad.slice(0, 8).map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl bg-[#111827] border border-white/10 p-3 flex items-center gap-3"
                      >
                        <img
                          src={item.player?.photo_url}
                          alt={item.player?.full_name}
                          className="h-12 w-12 rounded-lg object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-heading font-bold text-white text-sm truncate">
                            {item.player?.full_name}
                          </div>
                          <div className="text-[11px] text-gray-400">{item.player?.playing_role}</div>
                          <div className="text-xs font-bold text-[#22C55E]">
                            {formatINR(item.purchase_price, true)}
                          </div>
                        </div>
                      </div>
                    ))}
                    {selectedTeamSquad.length === 0 && (
                      <div className="col-span-full text-center text-gray-400 py-8">
                        No players purchased by {selectedTeam.name} yet.
                      </div>
                    )}
                  </div>
                </>
              )}
            </motion.div>
          )}

          {/* SLIDE 9 – TEAM BUDGET */}
          {slideNumber === 9 && (
            <motion.div
              key={`slide-9-${selectedTeam?.id}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="w-full max-w-5xl space-y-6"
            >
              <div className="text-center">
                <h2 className="font-display text-4xl sm:text-5xl font-bold uppercase text-white">
                  Franchise Purse Utilization
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {teams.slice(0, 6).map((t) => {
                  const spent = Number(t.initial_budget) - Number(t.remaining_purse);
                  const spentPct =
                    Number(t.initial_budget) > 0
                      ? Math.min(100, Math.round((spent / Number(t.initial_budget)) * 100))
                      : 0;
                  const m = getTeamMetrics(t);
                  return (
                    <div
                      key={t.id}
                      className={`rounded-2xl p-4 border ${
                        selectedTeam?.id === t.id
                          ? 'bg-[#111827] border-[#D4AF37]'
                          : 'bg-[#111827]/80 border-white/10'
                      }`}
                    >
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-heading font-bold text-white">{t.name}</span>
                        <span className="text-xs font-mono text-[#F3D778]">
                          {m?.isSquadFull ? 'Squad Full' : `${m?.slotsLeft} Slots Left`} • {spentPct}% Used
                        </span>
                      </div>
                      <div className="h-3 rounded-full bg-[#080B14] overflow-hidden border border-white/10">
                        <div
                          className="h-full bg-gradient-to-r from-[#D4AF37] to-[#22C55E]"
                          style={{ width: `${spentPct}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[11px] text-gray-400 mt-2">
                        <span>Purse: <strong className="text-[#22C55E]">{formatINR(t.remaining_purse, true)}</strong></span>
                        <span>Max Bid: <strong className={m?.isSquadFull ? 'text-red-400' : 'text-[#F3D778]'}>{formatINR(m?.maxBid || 0, true)}</strong></span>
                        <span>Squad: {m?.squadCount}/{maxSquadSize}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* SLIDE 10 – AUCTION SUMMARY */}
          {slideNumber === 10 && (
            <motion.div
              key="slide-10"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="w-full max-w-5xl space-y-6"
            >
              <div className="text-center">
                <span className="text-xs uppercase tracking-[0.25em] text-[#D4AF37] font-bold">
                  Final Overview
                </span>
                <h2 className="font-display text-5xl font-bold uppercase text-white">
                  Auction Summary
                </h2>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="rounded-2xl bg-[#111827] border border-white/10 p-4 text-center">
                  <div className="font-display text-4xl font-bold text-white">{stats?.total_registered || 0}</div>
                  <div className="text-xs uppercase text-gray-400">Registered</div>
                </div>
                <div className="rounded-2xl bg-[#111827] border border-white/10 p-4 text-center">
                  <div className="font-display text-4xl font-bold text-[#F3D778]">{stats?.total_approved || 0}</div>
                  <div className="text-xs uppercase text-gray-400">Approved</div>
                </div>
                <div className="rounded-2xl bg-[#111827] border border-[#22C55E]/30 p-4 text-center">
                  <div className="font-display text-4xl font-bold text-[#22C55E]">{soldList.length}</div>
                  <div className="text-xs uppercase text-gray-400">Sold</div>
                </div>
                <div className="rounded-2xl bg-[#111827] border border-red-500/30 p-4 text-center">
                  <div className="font-display text-4xl font-bold text-red-400">{unsoldList.length}</div>
                  <div className="text-xs uppercase text-gray-400">Unsold</div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-2xl bg-[#111827] border border-[#D4AF37]/40 p-5">
                  <div className="text-xs uppercase text-gray-400">Highest-Priced Player</div>
                  <div className="font-heading text-xl font-bold text-white mt-1">
                    {highestPriced?.player?.full_name || '—'}
                  </div>
                  <div className="text-sm font-bold text-[#22C55E]">
                    {highestPriced ? formatINR(highestPriced.final_price) : '—'}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#111827] border border-white/10 p-5">
                  <div className="text-xs uppercase text-gray-400">Highest-Spending Team</div>
                  <div className="font-heading text-xl font-bold text-white mt-1">
                    {highestSpendingTeam?.name || '—'}
                  </div>
                  <div className="text-sm font-bold text-[#F3D778]">
                    {highestSpendingTeam
                      ? formatINR(
                          Number(highestSpendingTeam.initial_budget) -
                            Number(highestSpendingTeam.remaining_purse),
                          true
                        )
                      : '—'}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#111827] border border-white/10 p-5">
                  <div className="text-xs uppercase text-gray-400">Total Auction Spending</div>
                  <div className="font-display text-4xl font-bold text-[#F3D778] mt-1">
                    {formatINR(totalAuctionSpend, true)}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Ticker */}
      <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-gray-400">
        <span>{settings.tournament_name} • Official Live Auction Broadcast</span>
        <span className="font-mono text-[#D4AF37]">{auction?.season || settings.season_title}</span>
      </div>
    </div>
  );
}
