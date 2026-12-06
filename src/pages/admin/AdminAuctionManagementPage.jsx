import { useCallback, useEffect, useState } from 'react';
import { Play, Pause, Square, Save, Plus, Trash2, AlertCircle, CheckCircle2 } from 'lucide-react';
import AdminLayout from '../../components/layout/AdminLayout';
import LoadingScreen from '../../components/common/LoadingScreen';
import StatusBadge from '../../components/common/StatusBadge';
import { useTournament } from '../../context/TournamentContext';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { formatDateTime } from '../../lib/formatters';

export default function AdminAuctionManagementPage() {
  const { refreshTournamentData } = useTournament();
  const [auction, setAuction] = useState(null);
  const [schedule, setSchedule] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const [newEvent, setNewEvent] = useState({
    title: '',
    phase: 'Auction Session',
    event_time: '',
    venue: '',
    description: '',
  });

  const load = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    const [aucRes, schedRes] = await Promise.all([
      supabase.from('auctions').select('*').order('created_at', { ascending: false }).limit(1),
      supabase.from('schedule_events').select('*').order('event_time', { ascending: true }),
    ]);
    if (aucRes.data?.[0]) setAuction(aucRes.data[0]);
    if (schedRes.data) setSchedule(schedRes.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function saveAuctionRules(e) {
    e.preventDefault();
    setMsg('');
    setError('');
    const minSquad = Number(auction.min_squad_size) || 11;
    const maxSquad = Number(auction.max_squad_size) || 15;
    const basePrice = Number(auction.default_base_price) || 2000;

    const { error: upErr } = await supabase
      .from('auctions')
      .update({
        title: auction.title,
        season: auction.season,
        default_base_price: basePrice,
        bid_increment: Number(auction.bid_increment),
        timer_seconds: Number(auction.timer_seconds),
        min_squad_size: minSquad,
        max_squad_size: maxSquad,
      })
      .eq('id', auction.id);
    if (upErr) {
      setError(upErr.message);
      return;
    }

    await supabase
      .from('tournament_settings')
      .update({
        min_squad_size: minSquad,
        max_squad_size: maxSquad,
        default_base_price: basePrice,
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1);

    await refreshTournamentData();
    setMsg('Auction rules updated and synced successfully.');
  }

  async function setAuctionStatus(newStatus) {
    setError('');
    setMsg('');
    const payload = { status: newStatus };
    if (newStatus === 'live' && !auction.started_at) {
      payload.started_at = new Date().toISOString();
    }
    if (newStatus === 'completed') {
      payload.ended_at = new Date().toISOString();
      payload.timer_ends_at = null;
    }
    const { error: upErr } = await supabase.from('auctions').update(payload).eq('id', auction.id);
    if (upErr) setError(upErr.message);
    else {
      setMsg(`Auction status set to ${newStatus.toUpperCase()}.`);
      load();
    }
  }

  async function handleAddEvent(e) {
    e.preventDefault();
    setError('');
    const { error: insErr } = await supabase.from('schedule_events').insert([newEvent]);
    if (insErr) setError(insErr.message);
    else {
      setNewEvent({ title: '', phase: 'Auction Session', event_time: '', venue: '', description: '' });
      load();
    }
  }

  async function handleDeleteEvent(id) {
    await supabase.from('schedule_events').delete().eq('id', id);
    load();
  }

  return (
    <AdminLayout
      title="Auction Management"
      subtitle="Configure auction rules, countdown timer, lifecycle status, and event schedule"
    >
      {loading ? (
        <LoadingScreen label="Loading auction configuration..." />
      ) : !auction ? (
        <div className="rounded-2xl bg-[#111827] border border-white/10 p-8 text-gray-400">
          No auction record found. Run `supabase/migrations/002_seed_defaults.sql`.
        </div>
      ) : (
        <div className="space-y-8">
          {error && (
            <div className="p-4 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-sm flex items-center gap-2">
              <AlertCircle className="h-4 w-4" /> {error}
            </div>
          )}
          {msg && (
            <div className="p-4 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/30 text-[#22C55E] text-sm flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" /> {msg}
            </div>
          )}

          {/* Lifecycle Control */}
          <div className="rounded-2xl bg-[#111827] border border-[#D4AF37]/30 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="text-xs uppercase tracking-wider text-gray-400">Current Status:</span>
                <StatusBadge status={auction.status} />
              </div>
              <h2 className="font-heading text-2xl font-bold text-white mt-1">{auction.title}</h2>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setAuctionStatus('live')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#22C55E] text-[#080B14] font-bold text-xs uppercase"
              >
                <Play className="h-4 w-4" /> Start / Resume
              </button>
              <button
                type="button"
                onClick={() => setAuctionStatus('paused')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold text-xs uppercase"
              >
                <Pause className="h-4 w-4" /> Pause
              </button>
              <button
                type="button"
                onClick={() => setAuctionStatus('completed')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-500/20 text-red-300 border border-red-500/30 font-bold text-xs uppercase"
              >
                <Square className="h-4 w-4" /> End Auction
              </button>
            </div>
          </div>

          {/* Rules Form */}
          <form
            onSubmit={saveAuctionRules}
            className="rounded-2xl bg-[#111827] border border-white/10 p-6 space-y-5"
          >
            <h3 className="font-heading text-xl font-bold text-white">Auction Rules & Parameters</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Auction Title</label>
                <input
                  type="text"
                  value={auction.title}
                  onChange={(e) => setAuction({ ...auction, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Season Label</label>
                <input
                  type="text"
                  value={auction.season}
                  onChange={(e) => setAuction({ ...auction, season: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Default Base Price (₹)</label>
                <input
                  type="number"
                  value={auction.default_base_price}
                  onChange={(e) => setAuction({ ...auction, default_base_price: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Bid Increment (₹)</label>
                <input
                  type="number"
                  value={auction.bid_increment}
                  onChange={(e) => setAuction({ ...auction, bid_increment: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Countdown Duration (sec)</label>
                <input
                  type="number"
                  min={5}
                  max={180}
                  value={auction.timer_seconds}
                  onChange={(e) => setAuction({ ...auction, timer_seconds: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Min Squad</label>
                  <input
                    type="number"
                    value={auction.min_squad_size}
                    onChange={(e) => setAuction({ ...auction, min_squad_size: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Max Squad</label>
                  <input
                    type="number"
                    value={auction.max_squad_size}
                    onChange={(e) => setAuction({ ...auction, max_squad_size: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
                  />
                </div>
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D4AF37] text-[#080B14] font-bold text-sm"
            >
              <Save className="h-4 w-4" /> Save Auction Configuration
            </button>
          </form>

          {/* Schedule Builder */}
          <div className="rounded-2xl bg-[#111827] border border-white/10 p-6 space-y-5">
            <h3 className="font-heading text-xl font-bold text-white">Auction Schedule Events</h3>
            <form onSubmit={handleAddEvent} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                type="text"
                required
                placeholder="Event title"
                value={newEvent.title}
                onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
              />
              <input
                type="text"
                placeholder="Phase (e.g. Opening)"
                value={newEvent.phase}
                onChange={(e) => setNewEvent({ ...newEvent, phase: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
              />
              <input
                type="datetime-local"
                required
                value={newEvent.event_time}
                onChange={(e) => setNewEvent({ ...newEvent, event_time: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold"
              >
                <Plus className="h-4 w-4 text-[#D4AF37]" /> Add Event
              </button>
            </form>

            <div className="space-y-2">
              {schedule.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-xl bg-[#080B14] border border-white/10 p-3.5 flex items-center justify-between"
                >
                  <div>
                    <div className="font-semibold text-white text-sm">{ev.title}</div>
                    <div className="text-xs text-gray-400">
                      {ev.phase} • {formatDateTime(ev.event_time)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteEvent(ev.id)}
                    className="p-2 rounded-lg text-red-400 hover:bg-red-500/15"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
