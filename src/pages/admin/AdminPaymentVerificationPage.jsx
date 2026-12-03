import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search,
  Eye,
  Download,
  CheckCircle2,
  XCircle,
  ZoomIn,
  History,
  AlertCircle,
} from 'lucide-react';
import AdminLayout from '../../components/layout/AdminLayout';
import LoadingScreen from '../../components/common/LoadingScreen';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { PAYMENT_STATUSES } from '../../lib/constants';
import { formatDateTime, formatINR } from '../../lib/formatters';

export default function AdminPaymentVerificationPage() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [error, setError] = useState('');

  // Screenshot viewer & Zoom state
  const [inspectItem, setInspectItem] = useState(null);
  const [signedUrl, setSignedUrl] = useState('');
  const [zoomed, setZoomed] = useState(false);

  // Rejection modal
  const [rejectItem, setRejectItem] = useState(null);
  const [rejectRemarks, setRejectRemarks] = useState('');

  // Previous attempts modal
  const [historyPlayer, setHistoryPlayer] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const loadPayments = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    const { data, error: err } = await supabase
      .from('payments')
      .select('*, player:players(id, player_code, full_name, mobile_number, registration_number)')
      .order('submitted_at', { ascending: false });
    if (err) setError(err.message);
    else setPayments(data || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const filtered = useMemo(() => {
    return payments.filter((item) => {
      const mStatus = statusFilter === 'All' || item.payment_status === statusFilter;
      const q = search.toLowerCase().trim();
      const mSearch =
        !q ||
        item.transaction_id?.toLowerCase().includes(q) ||
        item.player?.full_name?.toLowerCase().includes(q) ||
        item.player?.player_code?.toLowerCase().includes(q);
      return mStatus && mSearch;
    });
  }, [payments, statusFilter, search]);

  async function openScreenshotModal(item) {
    setError('');
    setInspectItem(item);
    setSignedUrl('');
    setZoomed(false);
    const { data, error: urlErr } = await supabase.storage
      .from('payment-screenshots')
      .createSignedUrl(item.screenshot_path, 3600);
    if (urlErr) {
      setError(`Could not load private screenshot: ${urlErr.message}`);
    } else {
      setSignedUrl(data.signedUrl);
    }
  }

  async function handleVerify(paymentId) {
    setError('');
    setBusyId(paymentId);
    try {
      const { error: rpcErr } = await supabase.rpc('admin_verify_payment', {
        p_payment_id: paymentId,
        p_new_status: 'Payment Verified',
        p_remarks: 'Verified by Admin',
      });
      if (rpcErr) throw rpcErr;
      setInspectItem(null);
      await loadPayments();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleRejectSubmit(e) {
    e.preventDefault();
    if (!rejectRemarks.trim()) {
      setError('Rejection remarks are mandatory.');
      return;
    }
    setBusyId(rejectItem.id);
    try {
      const { error: rpcErr } = await supabase.rpc('admin_verify_payment', {
        p_payment_id: rejectItem.id,
        p_new_status: 'Payment Rejected',
        p_remarks: rejectRemarks.trim(),
      });
      if (rpcErr) throw rpcErr;
      setRejectItem(null);
      setRejectRemarks('');
      setInspectItem(null);
      await loadPayments();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  const playerAttempts = historyPlayer
    ? payments.filter((p) => p.player_id === historyPlayer.id)
    : [];

  return (
    <AdminLayout
      title="Payment Verification"
      subtitle="Manually verify ₹1,000 UPI screenshots & UTRs (screenshots are stored in a private bucket)"
    >
      <div className="space-y-5">
        <div className="rounded-2xl bg-[#111827] border border-white/10 p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="relative sm:col-span-2">
            <Search className="h-4 w-4 text-gray-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by player name, Player ID, or UTR / Transaction ID..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
          >
            <option value="All">All Payment Statuses</option>
            {PAYMENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-sm flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <LoadingScreen label="Loading payment records..." />
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl bg-[#111827] border border-white/10 p-10 text-center text-gray-400">
            No payment submissions match the selected filters.
          </div>
        ) : (
          <div className="rounded-2xl bg-[#111827] border border-white/10 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#080B14] text-xs uppercase text-gray-400 border-b border-white/10">
                  <tr>
                    <th className="px-4 py-3.5">Player ID / Name</th>
                    <th className="px-4 py-3.5">Mobile / Reg No</th>
                    <th className="px-4 py-3.5">Amount</th>
                    <th className="px-4 py-3.5">UPI Transaction ID / UTR</th>
                    <th className="px-4 py-3.5">Screenshot</th>
                    <th className="px-4 py-3.5">Submitted</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filtered.map((item) => (
                    <tr key={item.id} className="hover:bg-white/5">
                      <td className="px-4 py-3.5">
                        <div className="font-mono text-xs text-[#F3D778]">
                          {item.player?.player_code}
                        </div>
                        <div className="font-semibold text-white">{item.player?.full_name}</div>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <div className="text-gray-200">{item.player?.mobile_number}</div>
                        <div className="font-mono text-gray-400">
                          {item.player?.registration_number}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-bold text-white">{formatINR(item.amount)}</td>
                      <td className="px-4 py-3.5 font-mono text-xs text-[#F3D778]">
                        {item.transaction_id}
                      </td>
                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => openScreenshotModal(item)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-xs text-white transition"
                        >
                          <Eye className="h-3.5 w-3.5 text-[#D4AF37]" />
                          Inspect
                        </button>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-gray-400">
                        {formatDateTime(item.submitted_at)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={item.payment_status} />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setHistoryPlayer(item.player)}
                            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300"
                            title="Previous payment attempts"
                          >
                            <History className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={busyId === item.id || item.payment_status === 'Payment Verified'}
                            onClick={() => handleVerify(item.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#22C55E]/15 hover:bg-[#22C55E]/25 text-[#22C55E] border border-[#22C55E]/30 text-xs font-semibold disabled:opacity-40"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Verify
                          </button>
                          <button
                            type="button"
                            disabled={busyId === item.id || item.payment_status === 'Payment Rejected'}
                            onClick={() => setRejectItem(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/30 text-xs font-semibold disabled:opacity-40"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Reject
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

      {/* Screenshot Inspection + Zoom + Authorized Download Modal */}
      <Modal
        open={Boolean(inspectItem)}
        onClose={() => setInspectItem(null)}
        title={`Payment Proof • ${inspectItem?.player?.full_name || ''}`}
        maxWidth="max-w-3xl"
      >
        {inspectItem && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-[#080B14] p-3.5 rounded-xl border border-white/10">
              <div><span className="text-gray-400 block">Player ID</span><span className="font-mono text-[#F3D778]">{inspectItem.player?.player_code}</span></div>
              <div><span className="text-gray-400 block">UTR</span><span className="font-mono text-white">{inspectItem.transaction_id}</span></div>
              <div><span className="text-gray-400 block">Amount</span><span className="font-bold text-[#22C55E]">{formatINR(inspectItem.amount)}</span></div>
              <div><span className="text-gray-400 block">Status</span><StatusBadge status={inspectItem.payment_status} /></div>
            </div>

            <div className="bg-[#080B14] border border-white/10 rounded-xl p-4 overflow-auto max-h-[55vh] flex items-center justify-center">
              {signedUrl ? (
                <img
                  src={signedUrl}
                  alt="Payment screenshot proof"
                  onClick={() => setZoomed((z) => !z)}
                  className={`cursor-zoom-in transition-transform duration-200 rounded-lg ${
                    zoomed ? 'scale-150 cursor-zoom-out' : 'max-h-[45vh] object-contain'
                  }`}
                />
              ) : (
                <div className="py-12 text-xs text-gray-400">Generating authorized signed URL...</div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setZoomed((z) => !z)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-white"
                >
                  <ZoomIn className="h-4 w-4 text-[#D4AF37]" />
                  {zoomed ? 'Reset Zoom' : 'Zoom Screenshot'}
                </button>
                {signedUrl && (
                  <a
                    href={signedUrl}
                    download={`payment-${inspectItem.transaction_id}.png`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-white"
                  >
                    <Download className="h-4 w-4 text-[#D4AF37]" /> Download
                  </a>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRejectItem(inspectItem)}
                  className="px-4 py-2 rounded-xl bg-red-500/20 text-red-300 border border-red-500/30 text-xs font-bold uppercase"
                >
                  Reject
                </button>
                <button
                  type="button"
                  onClick={() => handleVerify(inspectItem.id)}
                  className="px-4 py-2 rounded-xl bg-[#22C55E] text-[#080B14] text-xs font-bold uppercase"
                >
                  Verify Payment
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Reject Payment Remarks Modal */}
      <Modal
        open={Boolean(rejectItem)}
        onClose={() => setRejectItem(null)}
        title="Reject Payment Submission"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4">
          <p className="text-sm text-gray-300">
            Enter clear rejection remarks (e.g., invalid UTR, blurred screenshot, incorrect amount).
            The player will be allowed to submit a corrected screenshot.
          </p>
          <textarea
            rows={3}
            required
            value={rejectRemarks}
            onChange={(e) => setRejectRemarks(e.target.value)}
            placeholder="Reason for rejecting this payment..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRejectItem(null)}
              className="px-4 py-2 rounded-xl bg-white/5 text-sm text-gray-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-500"
            >
              Confirm Reject
            </button>
          </div>
        </form>
      </Modal>

      {/* Payment Attempts History Modal */}
      <Modal
        open={Boolean(historyPlayer)}
        onClose={() => setHistoryPlayer(null)}
        title={`Payment History • ${historyPlayer?.full_name || ''}`}
      >
        <div className="space-y-3">
          {playerAttempts.map((att) => (
            <div
              key={att.id}
              className="rounded-xl bg-[#080B14] border border-white/10 p-4 flex items-center justify-between gap-4 text-xs"
            >
              <div className="space-y-1">
                <div className="font-mono text-[#F3D778]">
                  {att.payment_code} • UTR: {att.transaction_id}
                </div>
                <div className="text-gray-400">{formatDateTime(att.submitted_at)}</div>
                {att.admin_remarks && <div className="text-red-300">Remarks: {att.admin_remarks}</div>}
              </div>
              <StatusBadge status={att.payment_status} />
            </div>
          ))}
        </div>
      </Modal>
    </AdminLayout>
  );
}
