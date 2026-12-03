import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Trophy,
  Users,
  ShieldCheck,
  Shield,
  Calendar,
  ArrowRight,
  IndianRupee,
  CheckCircle2,
  Megaphone,
  Gavel,
  Sparkles,
  Phone,
  Mail,
  MapPin,
} from 'lucide-react';
import PublicLayout from '../../components/layout/PublicLayout';
import CountdownTimer from '../../components/common/CountdownTimer';
import { useTournament } from '../../context/TournamentContext';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { formatDateTime, formatINR } from '../../lib/formatters';

export default function HomePage() {
  const { settings, stats } = useTournament();
  const [teams, setTeams] = useState([]);
  const [schedule, setSchedule] = useState([]);
  const [updates, setUpdates] = useState([]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    async function loadHomeExtras() {
      const [teamsRes, schedRes, updatesRes] = await Promise.all([
        supabase.from('teams').select('*').order('created_at', { ascending: true }).limit(6),
        supabase.from('schedule_events').select('*').order('event_time', { ascending: true }).limit(4),
        supabase
          .from('auction_updates')
          .select('*')
          .eq('is_published', true)
          .order('created_at', { ascending: false })
          .limit(4),
      ]);
      if (teamsRes.data) setTeams(teamsRes.data);
      if (schedRes.data) setSchedule(schedRes.data);
      if (updatesRes.data) setUpdates(updatesRes.data);
    }
    loadHomeExtras();
  }, []);

  const statCards = [
    { label: 'Registered Players', value: stats.total_registered, icon: Users, accent: 'text-white' },
    { label: 'Approved Players', value: stats.total_approved, icon: ShieldCheck, accent: 'text-[#22C55E]' },
    { label: 'Participating Teams', value: stats.total_teams, icon: Shield, accent: 'text-[#F3D778]' },
    { label: 'Registration Fee', value: formatINR(settings.registration_fee), icon: IndianRupee, accent: 'text-[#D4AF37]' },
  ];

  const rulesList = Array.isArray(settings.rules_json) ? settings.rules_json : [];

  return (
    <PublicLayout>
      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(212,175,55,0.18),transparent_60%)] pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-7 space-y-6"
            >
              <div className="flex flex-wrap items-center gap-3">
                <span
                  className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest border ${
                    settings.registration_open
                      ? 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/40'
                      : 'bg-red-500/15 text-red-400 border-red-500/40'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      settings.registration_open ? 'bg-[#22C55E] animate-pulse' : 'bg-red-400'
                    }`}
                  />
                  {settings.registration_open ? 'Registrations Open' : 'Registrations Closed'}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest bg-[#D4AF37]/15 text-[#F3D778] border border-[#D4AF37]/30">
                  <Sparkles className="h-3.5 w-3.5" />
                  Registration Fee: {formatINR(settings.registration_fee)}
                </span>
              </div>

              <div className="flex items-center gap-4">
                {settings.logo_url && (
                  <img
                    src={settings.logo_url}
                    alt={settings.tournament_name}
                    className="h-16 w-16 rounded-2xl object-cover border-2 border-[#D4AF37]/50 shadow-gold"
                  />
                )}
                <div>
                  <div className="text-sm uppercase tracking-[0.25em] text-[#D4AF37] font-heading font-bold">
                    {settings.season_title}
                  </div>
                  <h1 className="font-display text-5xl sm:text-7xl font-bold uppercase tracking-wide leading-[0.95] text-white">
                    {settings.tournament_name}
                  </h1>
                </div>
              </div>

              <p className="text-base sm:text-lg text-gray-300 max-w-2xl leading-relaxed">
                {settings.about_description}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-7 py-4 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B8901E] text-[#080B14] font-heading font-bold text-base uppercase tracking-wider hover:brightness-110 transition shadow-gold"
                >
                  Register As Player ({formatINR(settings.registration_fee)})
                  <ArrowRight className="h-5 w-5" />
                </Link>
                <Link
                  to="/live-auction"
                  className="inline-flex items-center gap-2 px-6 py-4 rounded-xl bg-[#111827] border border-white/15 hover:border-[#22C55E]/50 text-white font-heading font-bold text-base uppercase tracking-wider transition"
                >
                  <Gavel className="h-5 w-5 text-[#22C55E]" />
                  Watch Live Auction
                </Link>
                <Link
                  to="/payment-status"
                  className="inline-flex items-center gap-2 px-5 py-4 rounded-xl bg-white/5 hover:bg-white/10 text-gray-200 font-medium text-sm transition"
                >
                  Check Payment Status
                </Link>
              </div>
            </motion.div>

            {/* Hero Right Panel: Countdown + Fee Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="lg:col-span-5"
            >
              <div className="rounded-3xl bg-[#111827]/90 border border-[#D4AF37]/35 p-6 sm:p-8 shadow-gold space-y-6">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div>
                    <div className="text-xs uppercase tracking-widest text-[#D4AF37] font-semibold">
                      Mega Auction Countdown
                    </div>
                    <div className="text-sm text-gray-300 mt-1 flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-[#D4AF37]" />
                      {formatDateTime(settings.auction_date)}
                    </div>
                  </div>
                  <Trophy className="h-8 w-8 text-[#D4AF37]" />
                </div>

                <div className="flex justify-center">
                  <CountdownTimer targetDate={settings.auction_date} />
                </div>

                <div className="rounded-2xl bg-[#080B14] border border-white/10 p-4 space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">Official Registration Fee</span>
                    <span className="font-display text-2xl font-bold text-[#F3D778]">
                      {formatINR(settings.registration_fee)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-gray-400">
                    <span>Venue</span>
                    <span className="text-gray-200">{settings.auction_venue}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-gray-400">
                    <span>Payment Verification</span>
                    <span className="text-[#22C55E] font-medium">Manual Admin Verified</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* LIVE STATS ROW */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-14">
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="rounded-2xl bg-[#111827]/80 border border-white/10 p-5 flex items-center justify-between"
                >
                  <div>
                    <div className="text-xs uppercase tracking-wider text-gray-400">{card.label}</div>
                    <div className={`font-display text-3xl sm:text-4xl font-bold mt-1 ${card.accent}`}>
                      {card.value}
                    </div>
                  </div>
                  <div className="h-11 w-11 rounded-xl bg-white/5 flex items-center justify-center">
                    <Icon className="h-5 w-5 text-[#D4AF37]" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FEATURED TEAMS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#D4AF37]">
              Franchises
            </span>
            <h2 className="font-display text-4xl font-bold uppercase text-white mt-1">
              Participating Teams
            </h2>
          </div>
          <Link to="/teams" className="text-sm font-semibold text-[#F3D778] hover:underline flex items-center gap-1">
            View All Teams <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {teams.length === 0 ? (
          <div className="rounded-2xl bg-[#111827] border border-white/10 p-10 text-center text-gray-400">
            Franchise teams created by the tournament admin will appear here automatically.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {teams.map((team) => (
              <Link
                key={team.id}
                to={`/teams/${team.id}`}
                className="group rounded-2xl bg-[#111827] border border-white/10 hover:border-[#D4AF37]/50 p-6 transition space-y-4"
              >
                <div className="flex items-center gap-4">
                  {team.logo_url ? (
                    <img
                      src={team.logo_url}
                      alt={team.name}
                      className="h-14 w-14 rounded-xl object-cover border border-white/15 bg-[#080B14]"
                    />
                  ) : (
                    <div className="h-14 w-14 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/30 flex items-center justify-center font-display text-2xl font-bold text-[#F3D778]">
                      {team.short_name}
                    </div>
                  )}
                  <div>
                    <h3 className="font-heading text-xl font-bold text-white group-hover:text-[#F3D778] transition">
                      {team.name}
                    </h3>
                    <p className="text-xs text-gray-400">{team.location}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/10 text-xs">
                  <div>
                    <span className="text-gray-400 block">Captain</span>
                    <span className="text-white font-semibold">{team.captain_name}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Remaining Purse</span>
                    <span className="text-[#22C55E] font-bold">{formatINR(team.remaining_purse, true)}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* SCHEDULE & LATEST UPDATES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Auction Schedule */}
        <div className="rounded-2xl bg-[#111827] border border-white/10 p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#D4AF37]">Timeline</span>
              <h2 className="font-display text-3xl font-bold uppercase text-white">Auction Schedule</h2>
            </div>
            <Link to="/schedule" className="text-xs text-[#F3D778] hover:underline">
              Full Schedule &rarr;
            </Link>
          </div>
          {schedule.length === 0 ? (
            <p className="text-sm text-gray-400 py-6">
              Mega Auction scheduled for {formatDateTime(settings.auction_date)} at {settings.auction_venue}.
            </p>
          ) : (
            <div className="space-y-3">
              {schedule.map((ev) => (
                <div key={ev.id} className="rounded-xl bg-[#080B14] border border-white/10 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-heading font-bold text-white">{ev.title}</span>
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#D4AF37]/15 text-[#F3D778]">
                      {ev.phase}
                    </span>
                  </div>
                  <div className="text-xs text-gray-400 mt-1">{formatDateTime(ev.event_time)}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Latest Auction Updates */}
        <div className="rounded-2xl bg-[#111827] border border-white/10 p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#22C55E]">Feed</span>
              <h2 className="font-display text-3xl font-bold uppercase text-white">Latest Updates</h2>
            </div>
            <Megaphone className="h-6 w-6 text-[#D4AF37]" />
          </div>
          {updates.length === 0 ? (
            <p className="text-sm text-gray-400 py-6">
              Live auction news, player approvals, and marquee signings will appear here in real time.
            </p>
          ) : (
            <div className="space-y-3">
              {updates.map((u) => (
                <div key={u.id} className="rounded-xl bg-[#080B14] border border-white/10 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-heading font-bold text-white">{u.title}</span>
                    <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-[#22C55E]/15 text-[#22C55E]">
                      {u.tag}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">{u.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* TOURNAMENT RULES & CONTACT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 rounded-2xl bg-[#111827] border border-white/10 p-6 sm:p-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-3xl font-bold uppercase text-white">Tournament Rules</h2>
            <Link to="/rules" className="text-xs text-[#F3D778] hover:underline">
              Read All Rules &rarr;
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {rulesList.slice(0, 4).map((rule, idx) => (
              <div key={idx} className="rounded-xl bg-[#080B14] border border-white/10 p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-heading font-bold text-[#F3D778]">
                  <CheckCircle2 className="h-4 w-4 text-[#22C55E] shrink-0" />
                  {rule.title}
                </div>
                <p className="text-xs text-gray-400 leading-relaxed">{rule.description}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-[#111827] border border-[#D4AF37]/30 p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-3xl font-bold uppercase text-white">Contact Desk</h2>
          <div className="space-y-3 text-sm text-gray-300">
            <div className="flex items-start gap-3">
              <Mail className="h-4 w-4 text-[#D4AF37] mt-1" />
              <span>{settings.contact_email}</span>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="h-4 w-4 text-[#D4AF37] mt-1" />
              <span>{settings.contact_phone}</span>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="h-4 w-4 text-[#D4AF37] mt-1" />
              <span>{settings.contact_address}</span>
            </div>
          </div>
          <Link
            to="/contact"
            className="block text-center w-full py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-sm font-semibold text-white transition"
          >
            Tournament Support &rarr;
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
}
