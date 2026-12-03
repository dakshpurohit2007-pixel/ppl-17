import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Crown, MapPin, User, Users, Wallet } from 'lucide-react';
import PublicLayout from '../../components/layout/PublicLayout';
import LoadingScreen from '../../components/common/LoadingScreen';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { formatINR, getRoleCounts } from '../../lib/formatters';

export default function TeamProfilePage() {
  const { id } = useParams();
  const [team, setTeam] = useState(null);
  const [squad, setSquad] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured || !id) {
      setLoading(false);
      return;
    }
    async function load() {
      const [teamRes, squadRes] = await Promise.all([
        supabase.from('teams').select('*').eq('id', id).maybeSingle(),
        supabase
          .from('team_squads')
          .select('id, purchase_price, purchased_at, player:public_players_view(*)')
          .eq('team_id', id)
          .order('purchase_price', { ascending: false }),
      ]);
      if (teamRes.data) setTeam(teamRes.data);
      if (squadRes.data) setSquad(squadRes.data);
      setLoading(false);
    }
    load();
  }, [id]);

  if (loading) {
    return (
      <PublicLayout>
        <LoadingScreen label="Loading team squad..." />
      </PublicLayout>
    );
  }

  if (!team) {
    return (
      <PublicLayout>
        <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
          <h1 className="font-display text-3xl text-white">Team Not Found</h1>
          <Link to="/teams" className="text-[#D4AF37] hover:underline text-sm">
            &larr; Back to Participating Teams
          </Link>
        </div>
      </PublicLayout>
    );
  }

  const roleCounts = getRoleCounts(squad);
  const totalSpending = Number(team.initial_budget) - Number(team.remaining_purse);

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <Link
          to="/teams"
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-[#F3D778] transition"
        >
          <ArrowLeft className="h-4 w-4" /> Back to All Teams
        </Link>

        {/* Team Banner */}
        <div className="rounded-3xl bg-[#111827] border border-[#D4AF37]/30 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            {team.logo_url ? (
              <img
                src={team.logo_url}
                alt={team.name}
                className="h-24 w-24 rounded-2xl object-cover border-2 border-[#D4AF37]/50 bg-[#080B14]"
              />
            ) : (
              <div className="h-24 w-24 rounded-2xl bg-[#D4AF37]/20 border border-[#D4AF37]/40 flex items-center justify-center font-display text-4xl font-bold text-[#F3D778]">
                {team.short_name}
              </div>
            )}
            <div className="space-y-1">
              <span className="text-xs font-mono text-[#D4AF37]">{team.team_code}</span>
              <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase text-white leading-none">
                {team.name}
              </h1>
              <div className="flex flex-wrap items-center gap-4 text-xs text-gray-300 pt-1">
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#D4AF37]" /> {team.location}
                </span>
                <span className="flex items-center gap-1">
                  <User className="h-3.5 w-3.5 text-[#D4AF37]" /> Owner: {team.owner_name}
                  {team.co_owner_name ? ` & ${team.co_owner_name}` : ''}
                </span>
                <span className="flex items-center gap-1">
                  <Crown className="h-3.5 w-3.5 text-[#D4AF37]" /> Captain: {team.captain_name}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 shrink-0">
            <div className="rounded-2xl bg-[#080B14] border border-white/10 p-4 text-center">
              <div className="text-[11px] uppercase text-gray-400">Initial Budget</div>
              <div className="font-display text-2xl font-bold text-white mt-1">
                {formatINR(team.initial_budget, true)}
              </div>
            </div>
            <div className="rounded-2xl bg-[#080B14] border border-white/10 p-4 text-center">
              <div className="text-[11px] uppercase text-gray-400">Total Spent</div>
              <div className="font-display text-2xl font-bold text-[#F3D778] mt-1">
                {formatINR(totalSpending, true)}
              </div>
            </div>
            <div className="rounded-2xl bg-[#080B14] border border-[#22C55E]/30 p-4 text-center">
              <div className="text-[11px] uppercase text-gray-400">Remaining Purse</div>
              <div className="font-display text-2xl font-bold text-[#22C55E] mt-1">
                {formatINR(team.remaining_purse, true)}
              </div>
            </div>
          </div>
        </div>

        {/* Role breakdown */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          <div className="rounded-2xl bg-[#111827] border border-white/10 p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-gray-400">Total Squad</div>
              <div className="font-display text-3xl font-bold text-white">{squad.length}</div>
            </div>
            <Users className="h-6 w-6 text-[#D4AF37]" />
          </div>
          {Object.entries(roleCounts).map(([role, count]) => (
            <div key={role} className="rounded-2xl bg-[#111827] border border-white/10 p-4">
              <div className="text-xs text-gray-400">{role}s</div>
              <div className="font-display text-3xl font-bold text-[#F3D778]">{count}</div>
            </div>
          ))}
        </div>

        {/* Squad List */}
        <div className="rounded-2xl bg-[#111827] border border-white/10 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-2xl font-bold text-white">Purchased Squad</h2>
            <span className="text-xs text-gray-400 flex items-center gap-1">
              <Wallet className="h-3.5 w-3.5 text-[#D4AF37]" /> {squad.length} Players Acquired
            </span>
          </div>
          {squad.length === 0 ? (
            <p className="text-sm text-gray-400 py-8 text-center">
              No players have been purchased by {team.name} yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {squad.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl bg-[#080B14] border border-white/10 p-4 flex items-center gap-4"
                >
                  <img
                    src={item.player?.photo_url}
                    alt={item.player?.full_name}
                    className="h-14 w-14 rounded-xl object-cover border border-white/15 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-heading font-bold text-white truncate">
                      {item.player?.full_name}
                    </div>
                    <div className="text-xs text-gray-400">
                      {item.player?.playing_role} • {item.player?.city}
                    </div>
                    <div className="text-sm font-bold text-[#22C55E] mt-1">
                      {formatINR(item.purchase_price)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
