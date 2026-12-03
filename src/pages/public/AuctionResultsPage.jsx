import { useEffect, useMemo, useState } from 'react';
import { Trophy, Search, TrendingUp, Shield } from 'lucide-react';
import PublicLayout from '../../components/layout/PublicLayout';
import LoadingScreen from '../../components/common/LoadingScreen';
import StatusBadge from '../../components/common/StatusBadge';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { formatINR } from '../../lib/formatters';

export default function AuctionResultsPage() {
  const [results, setResults] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [teamFilter, setTeamFilter] = useState('All');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    async function load() {
      const [apRes, teamsRes] = await Promise.all([
        supabase
          .from('auction_players')
          .select(
            'id, base_price, final_price, status, sold_at, player:public_players_view(id, player_code, full_name, photo_url, playing_role, city), winning_team:teams!auction_players_winning_team_id_fkey(id, name, short_name, logo_url)'
          )
          .in('status', ['sold', 'unsold'])
          .order('sold_at', { ascending: false }),
        supabase.from('teams').select('*').order('name'),
      ]);
      if (apRes.data) setResults(apRes.data);
      if (teamsRes.data) setTeams(teamsRes.data);
      setLoading(false);
    }
    load();
  }, []);

  const soldList = useMemo(() => results.filter((r) => r.status === 'sold'), [results]);
  const unsoldList = useMemo(() => results.filter((r) => r.status === 'unsold'), [results]);

  const highestPlayer = useMemo(() => {
    return soldList.reduce(
      (max, cur) => (Number(cur.final_price || 0) > Number(max?.final_price || 0) ? cur : max),
      null
    );
  }, [soldList]);

  const totalSpend = useMemo(() => {
    return soldList.reduce((acc, r) => acc + Number(r.final_price || 0), 0);
  }, [soldList]);

  const highestSpendingTeam = useMemo(() => {
    return teams.reduce((max, t) => {
      const spent = Number(t.initial_budget) - Number(t.remaining_purse);
      const maxSpent = max ? Number(max.initial_budget) - Number(max.remaining_purse) : -1;
      return spent > maxSpent ? t : max;
    }, null);
  }, [teams]);

  const filtered = useMemo(() => {
    return results.filter((r) => {
      const matchStatus = statusFilter === 'All' || r.status === statusFilter.toLowerCase();
      const matchTeam = teamFilter === 'All' || r.winning_team?.id === teamFilter;
      const matchSearch =
        !search.trim() ||
        r.player?.full_name?.toLowerCase().includes(search.toLowerCase()) ||
        r.player?.player_code?.toLowerCase().includes(search.toLowerCase());
      return matchStatus && matchTeam && matchSearch;
    });
  }, [results, statusFilter, teamFilter, search]);

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#D4AF37]">
            Official Ledger
          </span>
          <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase text-white mt-1">
            Auction Results & Squads
          </h1>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-[#111827] border border-white/10 p-5">
            <div className="text-xs uppercase text-gray-400">Players Sold / Unsold</div>
            <div className="font-display text-3xl font-bold text-white mt-1">
              <span className="text-[#22C55E]">{soldList.length}</span> /{' '}
              <span className="text-red-400">{unsoldList.length}</span>
            </div>
          </div>
          <div className="rounded-2xl bg-[#111827] border border-white/10 p-5">
            <div className="text-xs uppercase text-gray-400">Total Auction Spending</div>
            <div className="font-display text-3xl font-bold text-[#F3D778] mt-1">
              {formatINR(totalSpend, true)}
            </div>
          </div>
          <div className="rounded-2xl bg-[#111827] border border-[#D4AF37]/30 p-5">
            <div className="text-xs uppercase text-gray-400 flex items-center gap-1">
              <Trophy className="h-3.5 w-3.5 text-[#D4AF37]" /> Highest-Priced Player
            </div>
            <div className="font-heading text-lg font-bold text-white mt-1 truncate">
              {highestPlayer ? highestPlayer.player?.full_name : '—'}
            </div>
            <div className="text-xs text-[#22C55E] font-bold">
              {highestPlayer ? formatINR(highestPlayer.final_price) : 'No sales yet'}
            </div>
          </div>
          <div className="rounded-2xl bg-[#111827] border border-white/10 p-5">
            <div className="text-xs uppercase text-gray-400 flex items-center gap-1">
              <TrendingUp className="h-3.5 w-3.5 text-[#22C55E]" /> Highest-Spending Team
            </div>
            <div className="font-heading text-lg font-bold text-white mt-1 truncate">
              {highestSpendingTeam ? highestSpendingTeam.name : '—'}
            </div>
            <div className="text-xs text-[#F3D778] font-bold">
              {highestSpendingTeam
                ? formatINR(
                    Number(highestSpendingTeam.initial_budget) -
                      Number(highestSpendingTeam.remaining_purse),
                    true
                  )
                : '—'}
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="rounded-2xl bg-[#111827] border border-white/10 p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="h-4 w-4 text-gray-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search player..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
          >
            <option value="All">All Results (Sold & Unsold)</option>
            <option value="Sold">Sold Only</option>
            <option value="Unsold">Unsold Only</option>
          </select>
          <select
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
            className="px-4 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
          >
            <option value="All">All Winning Teams</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <LoadingScreen label="Loading auction results..." />
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl bg-[#111827] border border-white/10 p-12 text-center text-gray-400">
            No completed auction results yet.
          </div>
        ) : (
          <div className="rounded-2xl bg-[#111827] border border-white/10 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#080B14] text-xs uppercase text-gray-400 border-b border-white/10">
                  <tr>
                    <th className="px-5 py-3.5">Player</th>
                    <th className="px-5 py-3.5">Role / City</th>
                    <th className="px-5 py-3.5">Base Price</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Winning Team</th>
                    <th className="px-5 py-3.5 text-right">Final Price</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filtered.map((item) => (
                    <tr key={item.id} className="hover:bg-white/5 transition">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={item.player?.photo_url}
                            alt={item.player?.full_name}
                            className="h-10 w-10 rounded-lg object-cover border border-white/10"
                          />
                          <div>
                            <div className="font-semibold text-white">{item.player?.full_name}</div>
                            <div className="text-xs font-mono text-[#D4AF37]">
                              {item.player?.player_code}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-gray-300">
                        {item.player?.playing_role} • {item.player?.city}
                      </td>
                      <td className="px-5 py-3.5 text-gray-400">{formatINR(item.base_price)}</td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="px-5 py-3.5">
                        {item.winning_team ? (
                          <div className="flex items-center gap-2 font-medium text-white">
                            <Shield className="h-4 w-4 text-[#D4AF37]" />
                            {item.winning_team.name}
                          </div>
                        ) : (
                          <span className="text-gray-500">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right font-bold text-[#22C55E]">
                        {item.status === 'sold' ? formatINR(item.final_price) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
