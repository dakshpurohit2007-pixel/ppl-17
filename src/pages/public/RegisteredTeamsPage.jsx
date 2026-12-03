import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Shield, MapPin, User, Crown, ArrowRight } from 'lucide-react';
import PublicLayout from '../../components/layout/PublicLayout';
import LoadingScreen from '../../components/common/LoadingScreen';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { formatINR } from '../../lib/formatters';

export default function RegisteredTeamsPage() {
  const [teams, setTeams] = useState([]);
  const [squadCounts, setSquadCounts] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    async function load() {
      const [teamsRes, squadsRes] = await Promise.all([
        supabase.from('teams').select('*').order('created_at', { ascending: true }),
        supabase.from('team_squads').select('team_id'),
      ]);
      if (teamsRes.data) setTeams(teamsRes.data);
      if (squadsRes.data) {
        const counts = {};
        squadsRes.data.forEach((s) => {
          counts[s.team_id] = (counts[s.team_id] || 0) + 1;
        });
        setSquadCounts(counts);
      }
      setLoading(false);
    }
    load();
  }, []);

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#D4AF37]">
            Official Franchises
          </span>
          <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase text-white mt-1">
            Participating Teams
          </h1>
          <p className="text-sm text-gray-400">
            All participating franchises are created and managed by tournament administration.
          </p>
        </div>

        {loading ? (
          <LoadingScreen label="Loading franchises..." />
        ) : teams.length === 0 ? (
          <div className="rounded-2xl bg-[#111827] border border-white/10 p-12 text-center text-gray-400">
            No teams have been created yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {teams.map((team) => {
              const spent = Number(team.initial_budget) - Number(team.remaining_purse);
              const pct =
                Number(team.initial_budget) > 0
                  ? Math.round((Number(team.remaining_purse) / Number(team.initial_budget)) * 100)
                  : 0;

              return (
                <Link
                  key={team.id}
                  to={`/teams/${team.id}`}
                  className="rounded-2xl bg-[#111827] border border-white/10 hover:border-[#D4AF37]/50 p-6 space-y-5 transition group flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    <div className="flex items-center gap-4">
                      {team.logo_url ? (
                        <img
                          src={team.logo_url}
                          alt={team.name}
                          className="h-16 w-16 rounded-2xl object-cover border border-[#D4AF37]/40 bg-[#080B14]"
                        />
                      ) : (
                        <div className="h-16 w-16 rounded-2xl bg-[#D4AF37]/15 border border-[#D4AF37]/30 flex items-center justify-center font-display text-2xl font-bold text-[#F3D778]">
                          {team.short_name}
                        </div>
                      )}
                      <div>
                        <span className="text-[11px] font-mono text-[#D4AF37]">{team.team_code}</span>
                        <h2 className="font-heading text-2xl font-bold text-white group-hover:text-[#F3D778] transition">
                          {team.name}
                        </h2>
                        <div className="flex items-center gap-1 text-xs text-gray-400">
                          <MapPin className="h-3.5 w-3.5" />
                          {team.location}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs bg-[#080B14] rounded-xl p-3.5 border border-white/10">
                      <div>
                        <span className="text-gray-500 flex items-center gap-1">
                          <User className="h-3 w-3" /> Owner
                        </span>
                        <span className="text-white font-semibold mt-0.5 block truncate">
                          {team.owner_name}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-500 flex items-center gap-1">
                          <Crown className="h-3 w-3 text-[#D4AF37]" /> Captain
                        </span>
                        <span className="text-white font-semibold mt-0.5 block truncate">
                          {team.captain_name}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-400">Remaining Purse</span>
                        <span className="text-[#22C55E] font-bold">
                          {formatINR(team.remaining_purse, true)} / {formatINR(team.initial_budget, true)}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#D4AF37] to-[#22C55E]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[11px] text-gray-500">
                        <span>Spent: {formatINR(spent, true)}</span>
                        <span>Squad: {squadCounts[team.id] || 0} players</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs font-semibold text-[#F3D778]">
                    <span className="flex items-center gap-1.5">
                      <Shield className="h-3.5 w-3.5" /> View Franchise Squad
                    </span>
                    <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
