import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  CheckCircle2,
  Clock,
  XCircle,
  CreditCard,
  ShieldCheck,
  AlertTriangle,
  IndianRupee,
  Shield,
  Trophy,
  Ban,
  TrendingUp,
  ArrowRight,
} from 'lucide-react';
import AdminLayout from '../../components/layout/AdminLayout';
import LoadingScreen from '../../components/common/LoadingScreen';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { formatINR } from '../../lib/formatters';

export default function AdminDashboardPage() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    async function load() {
      const [playersRes, paymentsRes, teamsRes, apRes] = await Promise.all([
        supabase.from('players').select('id, registration_status, payment_status'),
        supabase.from('payments').select('id, amount, payment_status'),
        supabase.from('teams').select('id, initial_budget, remaining_purse'),
        supabase.from('auction_players').select('id, status, final_price'),
      ]);

      const players = playersRes.data || [];
      const payments = paymentsRes.data || [];
      const teams = teamsRes.data || [];
      const ap = apRes.data || [];

      const verifiedPayments = payments.filter((p) => p.payment_status === 'Payment Verified');
      const sold = ap.filter((a) => a.status === 'sold');

      setMetrics({
        totalRegistered: players.length,
        approvedPlayers: players.filter(
          (p) => p.registration_status === 'Approved' && p.payment_status === 'Payment Verified'
        ).length,
        pendingRegistrations: players.filter((p) => p.registration_status === 'Pending').length,
        rejectedRegistrations: players.filter((p) => p.registration_status === 'Rejected').length,
        totalPaymentsSubmitted: payments.length,
        paymentsVerified: verifiedPayments.length,
        paymentsRejected: payments.filter((p) => p.payment_status === 'Payment Rejected').length,
        totalFeeCollected: verifiedPayments.reduce((s, p) => s + Number(p.amount || 0), 0),
        totalTeams: teams.length,
        playersSold: sold.length,
        playersUnsold: ap.filter((a) => a.status === 'unsold').length,
        totalAuctionSpending: sold.reduce((s, a) => s + Number(a.final_price || 0), 0),
      });
      setLoading(false);
    }
    load();
  }, []);

  const cards = metrics
    ? [
        { label: 'Total Registered Players', value: metrics.totalRegistered, icon: Users, color: 'text-white' },
        { label: 'Approved Players', value: metrics.approvedPlayers, icon: CheckCircle2, color: 'text-[#22C55E]' },
        { label: 'Pending Registrations', value: metrics.pendingRegistrations, icon: Clock, color: 'text-amber-300' },
        { label: 'Rejected Registrations', value: metrics.rejectedRegistrations, icon: XCircle, color: 'text-red-400' },
        { label: 'Total Payments Submitted', value: metrics.totalPaymentsSubmitted, icon: CreditCard, color: 'text-blue-300' },
        { label: 'Payments Verified', value: metrics.paymentsVerified, icon: ShieldCheck, color: 'text-[#22C55E]' },
        { label: 'Payments Rejected', value: metrics.paymentsRejected, icon: AlertTriangle, color: 'text-red-400' },
        {
          label: 'Registration Fee Collected',
          value: formatINR(metrics.totalFeeCollected),
          icon: IndianRupee,
          color: 'text-[#F3D778]',
        },
        { label: 'Participating Teams', value: metrics.totalTeams, icon: Shield, color: 'text-[#D4AF37]' },
        { label: 'Players Sold', value: metrics.playersSold, icon: Trophy, color: 'text-[#22C55E]' },
        { label: 'Players Unsold', value: metrics.playersUnsold, icon: Ban, color: 'text-red-400' },
        {
          label: 'Total Auction Spending',
          value: formatINR(metrics.totalAuctionSpending, true),
          icon: TrendingUp,
          color: 'text-[#F3D778]',
        },
      ]
    : [];

  return (
    <AdminLayout title="Dashboard Overview" subtitle="Real-time registration, verification, and auction metrics">
      {loading ? (
        <LoadingScreen label="Loading admin statistics..." />
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {cards.map((c) => {
              const Icon = c.icon;
              return (
                <div
                  key={c.label}
                  className="rounded-2xl bg-[#111827] border border-white/10 p-5 flex items-center justify-between"
                >
                  <div>
                    <div className="text-xs uppercase tracking-wider text-gray-400">{c.label}</div>
                    <div className={`font-display text-3xl sm:text-4xl font-bold mt-1 ${c.color}`}>
                      {c.value}
                    </div>
                  </div>
                  <div className="h-11 w-11 rounded-xl bg-white/5 flex items-center justify-center">
                    <Icon className="h-5 w-5 text-[#D4AF37]" />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <Link
              to="/admin/payments"
              className="rounded-2xl bg-[#111827] border border-[#D4AF37]/30 hover:border-[#D4AF37] p-6 transition group"
            >
              <div className="text-xs uppercase tracking-widest text-[#D4AF37] font-bold">
                Step 1: Verify Fees
              </div>
              <h3 className="font-heading text-xl font-bold text-white mt-1 flex items-center justify-between">
                Payment Verification
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition" />
              </h3>
              <p className="text-xs text-gray-400 mt-2">
                Inspect uploaded UPI screenshots and UTR numbers before approving players.
              </p>
            </Link>

            <Link
              to="/admin/teams"
              className="rounded-2xl bg-[#111827] border border-white/10 hover:border-[#D4AF37]/50 p-6 transition group"
            >
              <div className="text-xs uppercase tracking-widest text-[#D4AF37] font-bold">
                Step 2: Franchises
              </div>
              <h3 className="font-heading text-xl font-bold text-white mt-1 flex items-center justify-between">
                Team Management
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition" />
              </h3>
              <p className="text-xs text-gray-400 mt-2">
                Create franchises, upload team logos, and configure auction purses.
              </p>
            </Link>

            <Link
              to="/admin/studio"
              className="rounded-2xl bg-[#111827] border border-[#22C55E]/30 hover:border-[#22C55E] p-6 transition group"
            >
              <div className="text-xs uppercase tracking-widest text-[#22C55E] font-bold">
                Step 3: Go Live
              </div>
              <h3 className="font-heading text-xl font-bold text-white mt-1 flex items-center justify-between">
                Auction Studio & Bidding
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition" />
              </h3>
              <p className="text-xs text-gray-400 mt-2">
                Control live bidding and synchronize the 16:9 projector presentation slides.
              </p>
            </Link>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
