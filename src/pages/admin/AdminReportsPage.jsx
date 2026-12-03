import { useEffect, useState } from 'react';
import { FileSpreadsheet, FileText } from 'lucide-react';
import AdminLayout from '../../components/layout/AdminLayout';
import LoadingScreen from '../../components/common/LoadingScreen';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { calculateAge, formatDateTime, formatINR } from '../../lib/formatters';
import { exportToExcel, exportToPDF } from '../../lib/exportUtils';

export default function AdminReportsPage() {
  const [data, setData] = useState({ players: [], payments: [], teams: [], results: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    async function load() {
      const [pRes, payRes, tRes, rRes] = await Promise.all([
        supabase.from('players').select('*').order('created_at', { ascending: false }),
        supabase
          .from('payments')
          .select('*, player:players(player_code, full_name, mobile_number)')
          .order('submitted_at', { ascending: false }),
        supabase.from('teams').select('*').order('name'),
        supabase
          .from('auction_players')
          .select(
            '*, player:players(player_code, full_name, playing_role, city), winning_team:teams!auction_players_winning_team_id_fkey(name)'
          )
          .in('status', ['sold', 'unsold']),
      ]);
      setData({
        players: pRes.data || [],
        payments: payRes.data || [],
        teams: tRes.data || [],
        results: rRes.data || [],
      });
      setLoading(false);
    }
    load();
  }, []);

  const reportItems = [
    {
      title: 'Player Registry Report',
      desc: `${data.players.length} total registered players with roles, styles, and approval statuses.`,
      onExcel: () =>
        exportToExcel(
          data.players.map((p) => ({
            'Player ID': p.player_code,
            'Reg No': p.registration_number,
            Name: p.full_name,
            Age: calculateAge(p.date_of_birth),
            Mobile: p.mobile_number,
            City: p.city,
            Role: p.playing_role,
            Batting: p.batting_style,
            Bowling: p.bowling_style,
            Payment: p.payment_status,
            Registration: p.registration_status,
          })),
          'Players',
          'ppl-player-registry'
        ),
      onPdf: () =>
        exportToPDF({
          title: 'Player Registry Report',
          subtitle: `Generated ${new Date().toLocaleString('en-IN')}`,
          columns: ['Player ID', 'Name', 'City', 'Role', 'Payment', 'Status'],
          rows: data.players.map((p) => [
            p.player_code,
            p.full_name,
            p.city,
            p.playing_role,
            p.payment_status,
            p.registration_status,
          ]),
          filename: 'ppl-player-registry',
        }),
    },
    {
      title: 'Payment Verification Ledger',
      desc: `${data.payments.length} submitted ₹1,000 fee transactions with UTRs and verification status.`,
      onExcel: () =>
        exportToExcel(
          data.payments.map((p) => ({
            'Payment Code': p.payment_code,
            'Player ID': p.player?.player_code,
            Player: p.player?.full_name,
            Amount: p.amount,
            UTR: p.transaction_id,
            Status: p.payment_status,
            Submitted: formatDateTime(p.submitted_at),
            Verified: formatDateTime(p.verified_at),
          })),
          'Payments',
          'ppl-payment-records'
        ),
      onPdf: () =>
        exportToPDF({
          title: 'Payment Verification Ledger',
          subtitle: `Total records: ${data.payments.length}`,
          columns: ['Code', 'Player', 'Amount', 'UTR', 'Status', 'Submitted'],
          rows: data.payments.map((p) => [
            p.payment_code,
            p.player?.full_name || '',
            formatINR(p.amount),
            p.transaction_id,
            p.payment_status,
            formatDateTime(p.submitted_at),
          ]),
          filename: 'ppl-payment-records',
        }),
    },
    {
      title: 'Franchise Teams & Budgets',
      desc: `${data.teams.length} participating teams with owner, captain, initial budget, and remaining purse.`,
      onExcel: () =>
        exportToExcel(
          data.teams.map((t) => ({
            'Team Code': t.team_code,
            Name: t.name,
            Location: t.location,
            Owner: t.owner_name,
            Captain: t.captain_name,
            'Initial Budget': t.initial_budget,
            'Remaining Purse': t.remaining_purse,
          })),
          'Teams',
          'ppl-team-details'
        ),
      onPdf: () =>
        exportToPDF({
          title: 'Franchise Teams & Budgets',
          subtitle: `Total teams: ${data.teams.length}`,
          columns: ['Code', 'Team', 'Owner', 'Captain', 'Initial Budget', 'Remaining Purse'],
          rows: data.teams.map((t) => [
            t.team_code,
            t.name,
            t.owner_name,
            t.captain_name,
            formatINR(t.initial_budget),
            formatINR(t.remaining_purse),
          ]),
          filename: 'ppl-team-details',
        }),
    },
    {
      title: 'Auction Results Report',
      desc: `${data.results.length} completed auction lots (Sold & Unsold) with final prices.`,
      onExcel: () =>
        exportToExcel(
          data.results.map((r) => ({
            'Player ID': r.player?.player_code,
            Player: r.player?.full_name,
            Role: r.player?.playing_role,
            'Base Price': r.base_price,
            Status: r.status.toUpperCase(),
            'Winning Team': r.winning_team?.name || '—',
            'Final Price': r.final_price || 0,
          })),
          'Auction Results',
          'ppl-auction-results'
        ),
      onPdf: () =>
        exportToPDF({
          title: 'Official Auction Results',
          subtitle: `Completed lots: ${data.results.length}`,
          columns: ['Player ID', 'Player', 'Role', 'Status', 'Winning Team', 'Final Price'],
          rows: data.results.map((r) => [
            r.player?.player_code || '',
            r.player?.full_name || '',
            r.player?.playing_role || '',
            r.status.toUpperCase(),
            r.winning_team?.name || '—',
            r.status === 'sold' ? formatINR(r.final_price) : '—',
          ]),
          filename: 'ppl-auction-results',
        }),
    },
  ];

  return (
    <AdminLayout
      title="Reports & Exports"
      subtitle="Generate downloadable Excel spreadsheets and formatted PDF reports"
    >
      {loading ? (
        <LoadingScreen label="Preparing report datasets..." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {reportItems.map((rep) => (
            <div
              key={rep.title}
              className="rounded-2xl bg-[#111827] border border-white/10 p-6 flex flex-col justify-between space-y-5"
            >
              <div>
                <h3 className="font-heading text-xl font-bold text-white">{rep.title}</h3>
                <p className="text-sm text-gray-400 mt-1">{rep.desc}</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={rep.onExcel}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#22C55E]/15 hover:bg-[#22C55E]/25 text-[#22C55E] border border-[#22C55E]/30 text-xs font-bold uppercase"
                >
                  <FileSpreadsheet className="h-4 w-4" /> Download Excel (.xlsx)
                </button>
                <button
                  type="button"
                  onClick={rep.onPdf}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 text-[#F3D778] border border-[#D4AF37]/30 text-xs font-bold uppercase"
                >
                  <FileText className="h-4 w-4" /> Generate PDF
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
