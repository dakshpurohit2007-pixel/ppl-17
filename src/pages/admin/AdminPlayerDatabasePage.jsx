import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search,
  Download,
  Edit3,
  Trash2,
  Eye,
  CheckCircle2,
  XCircle,
  AlertCircle,
} from 'lucide-react';
import AdminLayout from '../../components/layout/AdminLayout';
import LoadingScreen from '../../components/common/LoadingScreen';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import {
  BATTING_STYLES,
  BOWLING_STYLES,
  PAYMENT_STATUSES,
  PLAYING_ROLES,
  REGISTRATION_STATUSES,
} from '../../lib/constants';
import { calculateAge, formatDate } from '../../lib/formatters';
import { exportToExcel } from '../../lib/exportUtils';

export default function AdminPlayerDatabasePage() {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [cityFilter, setCityFilter] = useState('All');
  const [payFilter, setPayFilter] = useState('All');
  const [regFilter, setRegFilter] = useState('All');
  const [viewPlayer, setViewPlayer] = useState(null);
  const [editPlayer, setEditPlayer] = useState(null);
  const [error, setError] = useState('');

  const loadPlayers = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    const { data, error: err } = await supabase
      .from('players')
      .select('*')
      .order('created_at', { ascending: false });
    if (err) setError(err.message);
    else setPlayers(data || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadPlayers();
  }, [loadPlayers]);

  const cities = useMemo(() => {
    return ['All', ...Array.from(new Set(players.map((p) => p.city).filter(Boolean))).sort()];
  }, [players]);

  const filtered = useMemo(() => {
    return players.filter((p) => {
      const mSearch =
        !search.trim() ||
        p.full_name.toLowerCase().includes(search.toLowerCase()) ||
        p.player_code.toLowerCase().includes(search.toLowerCase()) ||
        p.mobile_number.includes(search);
      const mRole = roleFilter === 'All' || p.playing_role === roleFilter;
      const mCity = cityFilter === 'All' || p.city === cityFilter;
      const mPay = payFilter === 'All' || p.payment_status === payFilter;
      const mReg = regFilter === 'All' || p.registration_status === regFilter;
      return mSearch && mRole && mCity && mPay && mReg;
    });
  }, [players, search, roleFilter, cityFilter, payFilter, regFilter]);

  async function handleSaveEdit(e) {
    e.preventDefault();
    setError('');
    const { error: upErr } = await supabase
      .from('players')
      .update({
        full_name: editPlayer.full_name,
        city: editPlayer.city,
        mobile_number: editPlayer.mobile_number,
        email: editPlayer.email || null,
        playing_role: editPlayer.playing_role,
        batting_style: editPlayer.batting_style,
        bowling_style: editPlayer.bowling_style,
        base_price: editPlayer.base_price ? Number(editPlayer.base_price) : null,
      })
      .eq('id', editPlayer.id);
    if (upErr) {
      setError(upErr.message);
      return;
    }
    setEditPlayer(null);
    await loadPlayers();
  }

  async function handleApproveOrReject(playerId, status) {
    setError('');
    const { error: rpcErr } = await supabase.rpc('admin_update_registration_status', {
      p_player_id: playerId,
      p_status: status,
      p_remarks: status === 'Rejected' ? 'Rejected by admin from Player Database' : null,
    });
    if (rpcErr) setError(rpcErr.message);
    else await loadPlayers();
  }

  async function handleDelete(player) {
    if (!window.confirm(`Delete registration for ${player.full_name} (${player.player_code})?`)) {
      return;
    }
    const { error: delErr } = await supabase.from('players').delete().eq('id', player.id);
    if (delErr) setError(delErr.message);
    else await loadPlayers();
  }

  function handleExportExcel() {
    const rows = filtered.map((p) => ({
      'Player ID': p.player_code,
      'Reg Number': p.registration_number,
      'Full Name': p.full_name,
      Age: calculateAge(p.date_of_birth),
      City: p.city,
      Mobile: p.mobile_number,
      Email: p.email || '',
      'Playing Role': p.playing_role,
      'Batting Style': p.batting_style,
      'Bowling Style': p.bowling_style,
      'Payment Status': p.payment_status,
      'Registration Status': p.registration_status,
    }));
    exportToExcel(rows, 'Players', 'ppl-players-database');
  }

  return (
    <AdminLayout title="Player Database" subtitle="Search, filter, edit, approve, and export players">
      <div className="space-y-5">
        <div className="rounded-2xl bg-[#111827] border border-white/10 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="h-4 w-4 text-gray-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, ID, mobile..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-xs text-white"
          >
            <option value="All">All Roles</option>
            {PLAYING_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="px-3 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-xs text-white"
          >
            {cities.map((c) => (
              <option key={c} value={c}>
                {c === 'All' ? 'All Cities' : c}
              </option>
            ))}
          </select>
          <select
            value={payFilter}
            onChange={(e) => setPayFilter(e.target.value)}
            className="px-3 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-xs text-white"
          >
            <option value="All">All Payment Status</option>
            {PAYMENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            value={regFilter}
            onChange={(e) => setRegFilter(e.target.value)}
            className="px-3 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-xs text-white"
          >
            <option value="All">All Reg Status</option>
            {REGISTRATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between">
          <div className="text-xs text-gray-400">
            Showing <span className="text-white font-bold">{filtered.length}</span> of {players.length}{' '}
            players
          </div>
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#D4AF37] text-[#080B14] font-heading font-bold text-xs uppercase tracking-wider hover:brightness-110 transition"
          >
            <Download className="h-4 w-4" /> Export Excel
          </button>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-sm flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <LoadingScreen label="Loading player database..." />
        ) : (
          <div className="rounded-2xl bg-[#111827] border border-white/10 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#080B14] text-xs uppercase text-gray-400 border-b border-white/10">
                  <tr>
                    <th className="px-4 py-3.5">Player</th>
                    <th className="px-4 py-3.5">Age / City</th>
                    <th className="px-4 py-3.5">Role & Styles</th>
                    <th className="px-4 py-3.5">Payment</th>
                    <th className="px-4 py-3.5">Registration</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filtered.map((p) => (
                    <tr key={p.id} className="hover:bg-white/5">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.photo_url}
                            alt={p.full_name}
                            className="h-11 w-11 rounded-xl object-cover border border-white/15"
                          />
                          <div>
                            <div className="font-semibold text-white">{p.full_name}</div>
                            <div className="text-xs font-mono text-[#F3D778]">{p.player_code}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-gray-300">
                        <div>{calculateAge(p.date_of_birth)} yrs</div>
                        <div className="text-gray-400">{p.city}</div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-gray-300">
                        <div className="font-semibold text-white">{p.playing_role}</div>
                        <div className="text-gray-400">
                          {p.batting_style} • {p.bowling_style}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={p.payment_status} />
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={p.registration_status} />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewPlayer(p)}
                            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300"
                            title="View profile"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditPlayer({ ...p })}
                            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-[#F3D778]"
                            title="Edit player"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={p.payment_status !== 'Payment Verified'}
                            onClick={() => handleApproveOrReject(p.id, 'Approved')}
                            className="p-2 rounded-lg bg-[#22C55E]/15 hover:bg-[#22C55E]/25 text-[#22C55E] disabled:opacity-35"
                            title="Approve registration"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleApproveOrReject(p.id, 'Rejected')}
                            className="p-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300"
                            title="Reject registration"
                          >
                            <XCircle className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(p)}
                            className="p-2 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-400"
                            title="Delete registration"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* View Modal */}
      <Modal
        open={Boolean(viewPlayer)}
        onClose={() => setViewPlayer(null)}
        title="Player Full Profile"
      >
        {viewPlayer && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <img
                src={viewPlayer.photo_url}
                alt={viewPlayer.full_name}
                className="h-24 w-24 rounded-2xl object-cover border border-[#D4AF37]/40"
              />
              <div>
                <div className="font-mono text-xs text-[#F3D778]">{viewPlayer.player_code}</div>
                <h3 className="font-heading text-2xl font-bold text-white">{viewPlayer.full_name}</h3>
                <p className="text-xs text-gray-400">
                  Reg No: {viewPlayer.registration_number} • DOB: {formatDate(viewPlayer.date_of_birth)}
                </p>
                <div className="flex gap-2 mt-2">
                  <StatusBadge status={viewPlayer.payment_status} />
                  <StatusBadge status={viewPlayer.registration_status} />
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm bg-[#080B14] p-4 rounded-xl border border-white/10">
              <div><span className="text-gray-400 block text-xs">Mobile</span>{viewPlayer.mobile_number}</div>
              <div><span className="text-gray-400 block text-xs">Email</span>{viewPlayer.email || '—'}</div>
              <div><span className="text-gray-400 block text-xs">City</span>{viewPlayer.city}</div>
              <div><span className="text-gray-400 block text-xs">Role</span>{viewPlayer.playing_role}</div>
              <div><span className="text-gray-400 block text-xs">Batting</span>{viewPlayer.batting_style}</div>
              <div><span className="text-gray-400 block text-xs">Bowling</span>{viewPlayer.bowling_style}</div>
            </div>
          </div>
        )}
      </Modal>

      {/* Edit Modal */}
      <Modal
        open={Boolean(editPlayer)}
        onClose={() => setEditPlayer(null)}
        title="Edit Player Details"
      >
        {editPlayer && (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editPlayer.full_name}
                  onChange={(e) => setEditPlayer({ ...editPlayer, full_name: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">City</label>
                <input
                  type="text"
                  required
                  value={editPlayer.city}
                  onChange={(e) => setEditPlayer({ ...editPlayer, city: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Mobile</label>
                <input
                  type="text"
                  required
                  value={editPlayer.mobile_number}
                  onChange={(e) => setEditPlayer({ ...editPlayer, mobile_number: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Base Price Override (₹)</label>
                <input
                  type="number"
                  value={editPlayer.base_price || ''}
                  onChange={(e) => setEditPlayer({ ...editPlayer, base_price: e.target.value })}
                  placeholder="Default"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Playing Role</label>
                <select
                  value={editPlayer.playing_role}
                  onChange={(e) => setEditPlayer({ ...editPlayer, playing_role: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
                >
                  {PLAYING_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Batting Style</label>
                <select
                  value={editPlayer.batting_style}
                  onChange={(e) => setEditPlayer({ ...editPlayer, batting_style: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
                >
                  {BATTING_STYLES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-gray-400 mb-1">Bowling Style</label>
                <select
                  value={editPlayer.bowling_style}
                  onChange={(e) => setEditPlayer({ ...editPlayer, bowling_style: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
                >
                  {BOWLING_STYLES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditPlayer(null)}
                className="px-4 py-2 rounded-xl bg-white/5 text-sm text-gray-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#D4AF37] text-[#080B14] font-bold text-sm"
              >
                Save Changes
              </button>
            </div>
          </form>
        )}
      </Modal>
    </AdminLayout>
  );
}
