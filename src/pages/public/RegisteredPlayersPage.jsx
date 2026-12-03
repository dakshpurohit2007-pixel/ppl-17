import { useEffect, useMemo, useState } from 'react';
import { Search, Users } from 'lucide-react';
import PublicLayout from '../../components/layout/PublicLayout';
import LoadingScreen from '../../components/common/LoadingScreen';
import StatusBadge from '../../components/common/StatusBadge';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { PLAYING_ROLES } from '../../lib/constants';
import { calculateAge } from '../../lib/formatters';

export default function RegisteredPlayersPage() {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [cityFilter, setCityFilter] = useState('All');

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    async function load() {
      const { data, error } = await supabase
        .from('public_players_view')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && data) setPlayers(data);
      setLoading(false);
    }
    load();
  }, []);

  const cities = useMemo(() => {
    return ['All', ...Array.from(new Set(players.map((p) => p.city).filter(Boolean))).sort()];
  }, [players]);

  const filtered = useMemo(() => {
    return players.filter((p) => {
      const matchesSearch =
        !search.trim() ||
        p.full_name.toLowerCase().includes(search.toLowerCase()) ||
        p.player_code.toLowerCase().includes(search.toLowerCase());
      const matchesRole = roleFilter === 'All' || p.playing_role === roleFilter;
      const matchesCity = cityFilter === 'All' || p.city === cityFilter;
      return matchesSearch && matchesRole && matchesCity;
    });
  }, [players, search, roleFilter, cityFilter]);

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#D4AF37]">
              Auction Pool
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase text-white mt-1">
              Approved Players
            </h1>
            <p className="text-sm text-gray-400">
              Only payment-verified and admin-approved players eligible for the live auction appear
              here.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#111827] border border-white/10 text-sm">
            <Users className="h-4 w-4 text-[#D4AF37]" />
            <span className="font-bold text-white">{filtered.length}</span>
            <span className="text-gray-400">Approved Players</span>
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
              placeholder="Search name or Player ID..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#080B14] border border-white/15 focus:border-[#D4AF37] focus:outline-none text-sm text-white"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-4 py-2.5 rounded-xl bg-[#080B14] border border-white/15 focus:border-[#D4AF37] focus:outline-none text-sm text-white"
          >
            <option value="All">All Playing Roles</option>
            {PLAYING_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="px-4 py-2.5 rounded-xl bg-[#080B14] border border-white/15 focus:border-[#D4AF37] focus:outline-none text-sm text-white"
          >
            {cities.map((c) => (
              <option key={c} value={c}>
                {c === 'All' ? 'All Cities' : c}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <LoadingScreen label="Loading approved players..." />
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl bg-[#111827] border border-white/10 p-12 text-center text-gray-400">
            No approved players match your search filters yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filtered.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl bg-[#111827] border border-white/10 hover:border-[#D4AF37]/40 overflow-hidden transition group"
              >
                <div className="aspect-[4/3] bg-[#080B14] relative overflow-hidden">
                  <img
                    src={p.photo_url}
                    alt={p.full_name}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                  <div className="absolute top-3 left-3">
                    <span className="px-2.5 py-1 rounded-lg bg-black/75 backdrop-blur text-[11px] font-mono text-[#F3D778] border border-[#D4AF37]/30">
                      {p.player_code}
                    </span>
                  </div>
                  <div className="absolute top-3 right-3">
                    <StatusBadge status={p.playing_role} className="bg-black/80 text-white border-white/20" />
                  </div>
                </div>
                <div className="p-5 space-y-3">
                  <div>
                    <h3 className="font-heading text-xl font-bold text-white truncate">
                      {p.full_name}
                    </h3>
                    <p className="text-xs text-gray-400">
                      {p.city} • Age {calculateAge(p.date_of_birth)}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-white/10 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-gray-500 block">Batting</span>
                      <span className="text-gray-200 font-medium">{p.batting_style}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Bowling</span>
                      <span className="text-gray-200 font-medium truncate block">{p.bowling_style}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
