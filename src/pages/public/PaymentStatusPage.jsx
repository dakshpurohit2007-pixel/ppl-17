import { useState } from 'react';
import { Search, Loader2, AlertCircle, CheckCircle2, Bell, RefreshCw } from 'lucide-react';
import PublicLayout from '../../components/layout/PublicLayout';
import StatusBadge from '../../components/common/StatusBadge';
import PaymentSection from '../../components/registration/PaymentSection';
import { useTournament } from '../../context/TournamentContext';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { calculateAge, formatDateTime, formatINR } from '../../lib/formatters';

export default function PaymentStatusPage() {
  const { settings } = useTournament();
  const [identifier, setIdentifier] = useState('');
  const [mobile, setMobile] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [record, setRecord] = useState(null);
  const [searched, setSearched] = useState(false);

  // Resubmission state if Payment Rejected
  const [newScreenshot, setNewScreenshot] = useState(null);
  const [newScreenshotPreview, setNewScreenshotPreview] = useState('');
  const [newUtr, setNewUtr] = useState('');
  const [resubmitting, setResubmitting] = useState(false);
  const [resubmitMsg, setResubmitMsg] = useState('');

  async function handleLookup(e) {
    e.preventDefault();
    setError('');
    setResubmitMsg('');
    if (!isSupabaseConfigured) {
      setError('Supabase is not configured.');
      return;
    }
    if (!identifier.trim() || !mobile.trim()) {
      setError('Please enter both your Player ID (or Registration Number) and Mobile Number.');
      return;
    }
    setLoading(true);
    setSearched(true);
    try {
      const { data, error: rpcErr } = await supabase.rpc('check_player_registration_status', {
        p_identifier: identifier.trim(),
        p_mobile_number: mobile.trim(),
      });
      if (rpcErr) throw rpcErr;
      setRecord(data);
    } catch (err) {
      setError(err.message);
      setRecord(null);
    } finally {
      setLoading(false);
    }
  }

  async function handleResubmit(e) {
    e.preventDefault();
    setError('');
    setResubmitMsg('');
    if (!newScreenshot) {
      setError('Please upload your corrected payment screenshot.');
      return;
    }
    if (newUtr.trim().length < 4) {
      setError('Please enter a valid UPI Transaction ID / UTR.');
      return;
    }

    setResubmitting(true);
    try {
      const ext = newScreenshot.name.split('.').pop()?.toLowerCase() || 'jpg';
      const path = `payments/resubmit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from('payment-screenshots')
        .upload(path, newScreenshot, { contentType: newScreenshot.type });
      if (upErr) throw upErr;

      const { error: rpcErr } = await supabase.rpc('resubmit_rejected_payment', {
        p_identifier: identifier.trim(),
        p_mobile_number: mobile.trim(),
        p_transaction_id: newUtr.trim(),
        p_screenshot_path: path,
      });
      if (rpcErr) throw rpcErr;

      setResubmitMsg('Corrected payment submitted successfully and is now under verification.');
      setNewScreenshot(null);
      setNewScreenshotPreview('');
      setNewUtr('');

      // Refresh status
      const { data } = await supabase.rpc('check_player_registration_status', {
        p_identifier: identifier.trim(),
        p_mobile_number: mobile.trim(),
      });
      setRecord(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setResubmitting(false);
    }
  }

  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="text-center space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-[#D4AF37]">
            Player Verification Portal
          </span>
          <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase text-white">
            Check Payment & Registration Status
          </h1>
          <p className="text-sm text-gray-400 max-w-xl mx-auto">
            Enter your generated Player ID (or Registration Number) and registered mobile number to
            privately inspect your verification status.
          </p>
        </div>

        <form
          onSubmit={handleLookup}
          className="rounded-2xl bg-[#111827] border border-white/10 p-6 grid grid-cols-1 sm:grid-cols-3 gap-4 items-end"
        >
          <div>
            <label className="block text-xs uppercase tracking-wider text-gray-400 mb-1.5">
              Player ID or Reg. Number
            </label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="e.g. PPL-2026-1001"
              className="w-full px-4 py-3 rounded-xl bg-[#080B14] border border-white/15 focus:border-[#D4AF37] focus:outline-none text-white font-mono text-sm"
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-gray-400 mb-1.5">
              Registered Mobile Number
            </label>
            <input
              type="tel"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="10-digit mobile"
              className="w-full px-4 py-3 rounded-xl bg-[#080B14] border border-white/15 focus:border-[#D4AF37] focus:outline-none text-white text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-5 rounded-xl bg-[#D4AF37] text-[#080B14] font-heading font-bold uppercase tracking-wider hover:brightness-110 transition flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            Check Status
          </button>
        </form>

        {error && (
          <div className="p-4 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-sm flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {resubmitMsg && (
          <div className="p-4 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/30 text-[#22C55E] text-sm flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{resubmitMsg}</span>
          </div>
        )}

        {searched && !loading && !record && !error && (
          <div className="rounded-2xl bg-[#111827] border border-white/10 p-8 text-center text-gray-400">
            No registration matched that Player ID / Registration Number and Mobile Number.
          </div>
        )}

        {record && (
          <div className="space-y-6">
            <div className="rounded-2xl bg-[#111827] border border-[#D4AF37]/30 p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
                <div className="flex items-center gap-4">
                  <img
                    src={record.photo_url}
                    alt={record.full_name}
                    className="h-16 w-16 rounded-2xl object-cover border border-[#D4AF37]/40"
                  />
                  <div>
                    <div className="font-mono text-xs text-[#F3D778]">{record.player_code}</div>
                    <h2 className="font-heading text-2xl font-bold text-white">{record.full_name}</h2>
                    <div className="text-xs text-gray-400">
                      {record.playing_role} • {record.city} • Age {calculateAge(record.date_of_birth)}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <StatusBadge status={record.payment_status} />
                  <StatusBadge status={record.registration_status} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                <div className="rounded-xl bg-[#080B14] border border-white/10 p-4">
                  <span className="text-xs text-gray-400 block">Registration Number</span>
                  <span className="font-mono font-semibold text-white">{record.registration_number}</span>
                </div>
                <div className="rounded-xl bg-[#080B14] border border-white/10 p-4">
                  <span className="text-xs text-gray-400 block">Batting / Bowling</span>
                  <span className="text-white font-medium">
                    {record.batting_style} / {record.bowling_style}
                  </span>
                </div>
                <div className="rounded-xl bg-[#080B14] border border-white/10 p-4">
                  <span className="text-xs text-gray-400 block">Latest UTR / Amount</span>
                  <span className="font-mono text-[#F3D778]">
                    {record.latest_payment?.transaction_id || '—'} ({formatINR(record.latest_payment?.amount || 1000)})
                  </span>
                </div>
              </div>

              {(record.rejection_reason || record.latest_payment?.admin_remarks) && (
                <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-4 text-sm text-red-200">
                  <div className="font-heading font-bold uppercase text-xs text-red-400 mb-1">
                    Admin Remarks
                  </div>
                  {record.rejection_reason || record.latest_payment?.admin_remarks}
                </div>
              )}

              {/* Notifications for this player */}
              {Array.isArray(record.notifications) && record.notifications.length > 0 && (
                <div className="space-y-2 pt-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-400">
                    <Bell className="h-3.5 w-3.5 text-[#D4AF37]" /> Status Updates
                  </div>
                  <div className="space-y-2">
                    {record.notifications.map((n) => (
                      <div key={n.id} className="rounded-xl bg-[#080B14] border border-white/10 p-3 text-xs">
                        <div className="flex justify-between font-semibold text-white">
                          <span>{n.title}</span>
                          <span className="text-gray-500">{formatDateTime(n.created_at)}</span>
                        </div>
                        <p className="text-gray-400 mt-1">{n.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Corrected Payment Upload when Payment Rejected */}
            {record.payment_status === 'Payment Rejected' && (
              <form onSubmit={handleResubmit} className="space-y-4">
                <PaymentSection
                  fee={settings.registration_fee}
                  upiId={settings.upi_id}
                  qrCodeUrl={settings.qr_code_url}
                  transactionId={newUtr}
                  onTransactionIdChange={setNewUtr}
                  screenshotPreview={newScreenshotPreview}
                  onScreenshotSelect={(file) => {
                    setNewScreenshot(file);
                    setNewScreenshotPreview(URL.createObjectURL(file));
                  }}
                />
                <button
                  type="submit"
                  disabled={resubmitting}
                  className="w-full py-3.5 rounded-xl bg-[#D4AF37] text-[#080B14] font-heading font-bold uppercase tracking-wider hover:brightness-110 transition flex items-center justify-center gap-2"
                >
                  {resubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <RefreshCw className="h-4 w-4" />
                  )}
                  Submit Corrected Payment Details
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
