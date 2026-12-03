import { useCallback, useEffect, useState } from 'react';
import { Bell, Send, Trash2, Megaphone } from 'lucide-react';
import AdminLayout from '../../components/layout/AdminLayout';
import LoadingScreen from '../../components/common/LoadingScreen';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { formatDateTime } from '../../lib/formatters';

export default function AdminNotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [updates, setUpdates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newUpdate, setNewUpdate] = useState({ title: '', content: '', tag: 'Announcement' });

  const load = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    const [nRes, uRes] = await Promise.all([
      supabase
        .from('notifications')
        .select('*, player:players(player_code, full_name)')
        .order('created_at', { ascending: false })
        .limit(40),
      supabase.from('auction_updates').select('*').order('created_at', { ascending: false }).limit(20),
    ]);
    setNotifications(nRes.data || []);
    setUpdates(uRes.data || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handlePublishUpdate(e) {
    e.preventDefault();
    if (!newUpdate.title.trim() || !newUpdate.content.trim()) return;
    await supabase.from('auction_updates').insert([{ ...newUpdate, is_published: true }]);
    setNewUpdate({ title: '', content: '', tag: 'Announcement' });
    load();
  }

  async function deleteUpdate(id) {
    await supabase.from('auction_updates').delete().eq('id', id);
    load();
  }

  return (
    <AdminLayout
      title="Notifications & Updates"
      subtitle="Publish home page auction updates and review automated player verification alerts"
    >
      {loading ? (
        <LoadingScreen label="Loading notifications..." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Publish Home Page Update */}
          <div className="rounded-2xl bg-[#111827] border border-white/10 p-6 space-y-5">
            <h3 className="font-heading text-xl font-bold text-white flex items-center gap-2">
              <Megaphone className="h-5 w-5 text-[#D4AF37]" /> Public Auction Updates
            </h3>
            <form onSubmit={handlePublishUpdate} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Update headline"
                value={newUpdate.title}
                onChange={(e) => setNewUpdate({ ...newUpdate, title: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
              />
              <textarea
                rows={3}
                required
                placeholder="Update details..."
                value={newUpdate.content}
                onChange={(e) => setNewUpdate({ ...newUpdate, content: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
              />
              <div className="flex gap-3">
                <input
                  type="text"
                  value={newUpdate.tag}
                  onChange={(e) => setNewUpdate({ ...newUpdate, tag: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white w-40"
                />
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#D4AF37] text-[#080B14] font-bold text-sm"
                >
                  <Send className="h-4 w-4" /> Publish Update
                </button>
              </div>
            </form>

            <div className="space-y-2 max-h-80 overflow-y-auto">
              {updates.map((u) => (
                <div
                  key={u.id}
                  className="rounded-xl bg-[#080B14] border border-white/10 p-3.5 flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="font-semibold text-white text-sm">{u.title}</div>
                    <div className="text-xs text-gray-400 mt-0.5">{u.content}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteUpdate(u.id)}
                    className="p-1.5 text-red-400 hover:bg-red-500/15 rounded-lg"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Player System Notifications Log */}
          <div className="rounded-2xl bg-[#111827] border border-white/10 p-6 space-y-4">
            <h3 className="font-heading text-xl font-bold text-white flex items-center gap-2">
              <Bell className="h-5 w-5 text-[#22C55E]" /> Player Notification Log
            </h3>
            <div className="space-y-2.5 max-h-[32rem] overflow-y-auto">
              {notifications.map((n) => (
                <div key={n.id} className="rounded-xl bg-[#080B14] border border-white/10 p-3.5 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-white">{n.title}</span>
                    <span className="text-gray-500">{formatDateTime(n.created_at)}</span>
                  </div>
                  <div className="text-[#F3D778] font-mono mt-0.5">
                    {n.player?.full_name} ({n.player?.player_code})
                  </div>
                  <p className="text-gray-400 mt-1">{n.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
