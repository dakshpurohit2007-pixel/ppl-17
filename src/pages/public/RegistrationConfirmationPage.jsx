import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, Search, Home, Copy, Check } from 'lucide-react';
import { useState } from 'react';
import PublicLayout from '../../components/layout/PublicLayout';
import StatusBadge from '../../components/common/StatusBadge';
import { formatDateTime, formatINR } from '../../lib/formatters';

export default function RegistrationConfirmationPage() {
  const location = useLocation();
  const [copied, setCopied] = useState(false);

  let receipt = location.state?.receipt;
  if (!receipt) {
    try {
      const saved = sessionStorage.getItem('ppl_last_registration');
      if (saved) receipt = JSON.parse(saved);
    } catch {
      receipt = null;
    }
  }

  function copyPlayerId() {
    if (!receipt?.player_code) return;
    navigator.clipboard.writeText(receipt.player_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <PublicLayout>
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        {!receipt ? (
          <div className="rounded-2xl bg-[#111827] border border-white/10 p-8 text-center space-y-4">
            <h1 className="font-display text-3xl font-bold uppercase text-white">
              No Recent Registration Found
            </h1>
            <p className="text-sm text-gray-400">
              Already registered? Use your Player ID and mobile number to check your status.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Link
                to="/payment-status"
                className="px-5 py-2.5 rounded-xl bg-[#D4AF37] text-[#080B14] font-heading font-bold uppercase text-sm"
              >
                Check Status
              </Link>
              <Link
                to="/register"
                className="px-5 py-2.5 rounded-xl bg-white/10 text-white font-heading font-bold uppercase text-sm"
              >
                Register Now
              </Link>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl bg-[#111827] border border-[#22C55E]/40 p-8 space-y-6 shadow-live">
            <div className="text-center space-y-3">
              <div className="h-16 w-16 rounded-2xl bg-[#22C55E]/15 border border-[#22C55E]/40 flex items-center justify-center mx-auto">
                <CheckCircle2 className="h-9 w-9 text-[#22C55E]" />
              </div>
              <h1 className="font-display text-4xl font-bold uppercase text-white">
                Registration Submitted
              </h1>
              <p className="text-sm text-gray-300 leading-relaxed max-w-lg mx-auto">
                Your registration has been submitted successfully. Your payment is awaiting
                verification by the tournament administration.
              </p>
            </div>

            <div className="rounded-2xl bg-[#080B14] border border-white/10 p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="text-xs uppercase tracking-wider text-gray-400">Player Name</span>
                <span className="font-heading text-lg font-bold text-white">{receipt.full_name}</span>
              </div>

              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="text-xs uppercase tracking-wider text-gray-400">
                  Generated Player ID
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-[#F3D778]">{receipt.player_code}</span>
                  <button
                    type="button"
                    onClick={copyPlayerId}
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300"
                    title="Copy Player ID"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-[#22C55E]" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="text-xs uppercase tracking-wider text-gray-400">
                  Registration Number
                </span>
                <span className="font-mono text-sm text-white">{receipt.registration_number}</span>
              </div>

              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="text-xs uppercase tracking-wider text-gray-400">
                  Registration Fee
                </span>
                <span className="font-semibold text-white">{formatINR(receipt.fee_amount || 1000)}</span>
              </div>

              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="text-xs uppercase tracking-wider text-gray-400">Payment Status</span>
                <StatusBadge status={receipt.payment_status} />
              </div>

              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="text-xs uppercase tracking-wider text-gray-400">
                  Registration Status
                </span>
                <StatusBadge status={receipt.registration_status} />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-wider text-gray-400">
                  Submission Date
                </span>
                <span className="text-xs text-gray-300">{formatDateTime(receipt.created_at)}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                to="/payment-status"
                className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#D4AF37] text-[#080B14] font-heading font-bold uppercase text-sm hover:brightness-110 transition"
              >
                <Search className="h-4 w-4" />
                Track Verification Status
              </Link>
              <Link
                to="/"
                className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-white font-heading font-bold uppercase text-sm transition"
              >
                <Home className="h-4 w-4" />
                Return Home
              </Link>
            </div>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
