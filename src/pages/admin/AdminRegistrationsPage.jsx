import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, XCircle, AlertCircle } from 'lucide-react';
import AdminLayout from '../../components/layout/AdminLayout';
import LoadingScreen from '../../components/common/LoadingScreen';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { calculateAge, formatDateTime } from '../../lib/formatters';

export default function AdminRegistrationsPage() {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('Pending');
  const [error, setError] = useState('');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectRemarks, setRejectRemarks] = useState('');
  const [busyId, setBusyId] = useState(null);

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

  async function handleStatusChange(playerId, status, remarks = null) {
    setError('');
    setBusyId(playerId);
    try {
      const { error: rpcErr } = await supabase.rpc('admin_update_registration_status', {
        p_player_id: playerId,
        p_status: status,
        p_remarks: remarks,
      });
      if (rpcErr) throw rpcErr;
      setRejectTarget(null);
      setRejectRemarks('');
      await loadPlayers();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  const filtered = players.filter((p) => filter === 'All' || p.registration_status === filter);

  return (
    <AdminLayout
      title="Player Registrations"
      subtitle="Approve or reject player registrations (requires verified ₹1,000 payment first)"
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          {['Pending', 'Approved', 'Rejected', 'All'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider border transition ${
                filter === tab
                  ? 'bg-[#D4AF37] text-[#080B14] border-[#D4AF37]'
                  : 'bg-[#111827] text-gray-300 border-white/10 hover:border-white/25'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-sm flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <LoadingScreen label="Loading registrations..." />
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl bg-[#111827] border border-white/10 p-10 text-center text-gray-400">
            No registrations in "{filter}".
          </div>
        ) : (
          <div className="rounded-2xl bg-[#111827] border border-white/10 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#080B14] text-xs uppercase text-gray-400 border-b border-white/10">
                  <tr>
                    <th className="px-4 py-3.5">Player</th>
                    <th className="px-4 py-3.5">Reg. No / Contact</th>
                    <th className="px-4 py-3.5">Profile</th>
                    <th className="px-4 py-3.5">Payment Status</th>
                    <th className="px-4 py-3.5">Reg. Status</th>
                    <th className="px-4 py-3.5">Submitted</th>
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
                      <td className="px-4 py-3.5 text-xs">
                        <div className="font-mono text-gray-200">{p.registration_number}</div>
                        <div className="text-gray-400">{p.mobile_number}</div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-gray-300">
                        <div>{p.playing_role}</div>
                        <div className="text-gray-400">
                          {p.city} • {calculateAge(p.date_of_birth)} yrs
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={p.payment_status} />
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={p.registration_status} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-gray-400">
                        {formatDateTime(p.created_at)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busyId === p.id || p.payment_status !== 'Payment Verified'}
                            onClick={() => handleStatusChange(p.id, 'Approved')}
                            title={
                              p.payment_status !== 'Payment Verified'
                                ? 'Verify payment first before approving'
                                : 'Approve Registration'
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#22C55E]/15 hover:bg-[#22C55E]/25 text-[#22C55E] border border-[#22C55E]/30 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => setRejectTarget(p)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/30 text-xs font-semibold transition"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Reject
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

      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={`Reject Registration: ${rejectTarget?.full_name || ''}`}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-300">
            Provide remarks explaining why this registration is being rejected.
          </p>
          <textarea
            rows={3}
            value={rejectRemarks}
            onChange={(e) => setRejectRemarks(e.target.value)}
            placeholder="Reason for rejection..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRejectTarget(null)}
              className="px-4 py-2 rounded-xl bg-white/5 text-sm text-gray-300"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => handleStatusChange(rejectTarget.id, 'Rejected', rejectRemarks)}
              className="px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-500"
            >
              Confirm Reject
            </button>
          </div>
        </div>
      </Modal>
    </AdminLayout>
  );
}
