import { useEffect, useState } from 'react';
import AdminLayout from '../../components/layout/AdminLayout';
import LoadingScreen from '../../components/common/LoadingScreen';
import StatusBadge from '../../components/common/StatusBadge';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { formatINR } from '../../lib/formatters';

export default function AdminAuctionResultsPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    supabase
      .from('auction_players')
      .select(
        '*, player:players(player_code, full_name, photo_url, playing_role, city), winning_team:teams!auction_players_winning_team_id_fkey(name, short_name)'
      )
      .in('status', ['sold', 'unsold'])
      .order('sold_at', { ascending: false })
      .then(({ data }) => {
        setRows(data || []);
        setLoading(false);
      });
  }, []);

  return (
    <AdminLayout title="Auction Results" subtitle="Complete log of sold and unsold players">
      {loading ? (
        <LoadingScreen label="Loading results..." />
      ) : rows.length === 0 ? (
        <div className="rounded-2xl bg-[#111827] border border-white/10 p-10 text-center text-gray-400">
          No players have been marked SOLD or UNSOLD yet.
        </div>
      ) : (
        <div className="rounded-2xl bg-[#111827] border border-white/10 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#080B14] text-xs uppercase text-gray-400 border-b border-white/10">
                <tr>
                  <th className="px-4 py-3.5">Player</th>
                  <th className="px-4 py-3.5">Role / City</th>
                  <th className="px-4 py-3.5">Base Price</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Winning Team</th>
                  <th className="px-4 py-3.5 text-right">Final Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-white">{r.player?.full_name}</div>
                      <div className="text-xs font-mono text-[#F3D778]">{r.player?.player_code}</div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-gray-300">
                      {r.player?.playing_role} • {r.player?.city}
                    </td>
                    <td className="px-4 py-3.5 text-gray-400">{formatINR(r.base_price)}</td>
                    <td className="px-4 py-3.5"><StatusBadge status={r.status} /></td>
                    <td className="px-4 py-3.5 text-white">{r.winning_team?.name || '—'}</td>
                    <td className="px-4 py-3.5 text-right font-bold text-[#22C55E]">
                      {r.status === 'sold' ? formatINR(r.final_price) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
