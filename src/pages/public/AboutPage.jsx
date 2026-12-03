import { Trophy, ShieldCheck, Gavel, MonitorPlay } from 'lucide-react';
import PublicLayout from '../../components/layout/PublicLayout';
import { useTournament } from '../../context/TournamentContext';
import { formatINR } from '../../lib/formatters';

export default function AboutPage() {
  const { settings, stats } = useTournament();

  const pillars = [
    {
      icon: ShieldCheck,
      title: 'Verified Player Pool',
      desc: 'Every athlete undergoes manual UPI payment verification and administrative registration approval before entering the auction block.',
    },
    {
      icon: Gavel,
      title: 'Real-Time Franchise Bidding',
      desc: 'Atomic database-backed bidding enforces team purses, squad limits, and instant live updates across all spectator screens.',
    },
    {
      icon: MonitorPlay,
      title: 'Broadcast Auction Studio',
      desc: 'Dedicated 16:9 widescreen projector slides with hammer animations, team budgets, and live squad tracking.',
    },
  ];

  return (
    <PublicLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-10">
        <div className="space-y-4 text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-[#D4AF37]">
            About The Tournament
          </span>
          <h1 className="font-display text-5xl font-bold uppercase text-white">
            {settings.tournament_name}
          </h1>
          <p className="text-gray-300 max-w-3xl mx-auto leading-relaxed">
            {settings.about_description}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {pillars.map((p) => {
            const Icon = p.icon;
            return (
              <div key={p.title} className="rounded-2xl bg-[#111827] border border-white/10 p-6 space-y-3">
                <div className="h-11 w-11 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/30 flex items-center justify-center">
                  <Icon className="h-5 w-5 text-[#D4AF37]" />
                </div>
                <h2 className="font-heading text-xl font-bold text-white">{p.title}</h2>
                <p className="text-sm text-gray-400 leading-relaxed">{p.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl bg-[#111827] border border-[#D4AF37]/30 p-8 grid grid-cols-2 sm:grid-cols-4 gap-6 text-center">
          <div>
            <div className="font-display text-4xl font-bold text-white">{stats.total_approved}</div>
            <div className="text-xs uppercase text-gray-400 mt-1">Approved Players</div>
          </div>
          <div>
            <div className="font-display text-4xl font-bold text-[#F3D778]">{stats.total_teams}</div>
            <div className="text-xs uppercase text-gray-400 mt-1">Franchises</div>
          </div>
          <div>
            <div className="font-display text-4xl font-bold text-[#22C55E]">
              {formatINR(settings.initial_team_budget, true)}
            </div>
            <div className="text-xs uppercase text-gray-400 mt-1">Franchise Purse</div>
          </div>
          <div>
            <div className="font-display text-4xl font-bold text-[#D4AF37]">
              {formatINR(settings.registration_fee)}
            </div>
            <div className="text-xs uppercase text-gray-400 mt-1">Registration Fee</div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
