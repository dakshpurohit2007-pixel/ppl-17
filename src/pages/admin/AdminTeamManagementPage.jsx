import { useCallback, useEffect, useState } from 'react';
import { Plus, Edit3, Trash2, Users, Upload, AlertCircle, Eye } from 'lucide-react';
import AdminLayout from '../../components/layout/AdminLayout';
import LoadingScreen from '../../components/common/LoadingScreen';
import Modal from '../../components/common/Modal';
import { useTournament } from '../../context/TournamentContext';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { calculateTeamBidMetrics, formatINR, getRoleCounts } from '../../lib/formatters';

export default function AdminTeamManagementPage() {
  const { settings } = useTournament();
  const [teams, setTeams] = useState([]);
  const [squads, setSquads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState(null);
  const [viewTeam, setViewTeam] = useState(null);

  const [form, setForm] = useState({
    name: '',
    short_name: '',
    location: '',
    owner_name: '',
    captain_name: '',
    co_owner_name: '',
    initial_budget: settings.initial_team_budget || 10000000,
    primary_color: '#D4AF37',
    logo_url: '',
  });
  const [logoFile, setLogoFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    const [teamsRes, squadsRes] = await Promise.all([
      supabase.from('teams').select('*').order('created_at', { ascending: true }),
      supabase
        .from('team_squads')
        .select('*, player:players(id, player_code, full_name, photo_url, playing_role)')
        .order('purchase_price', { ascending: false }),
    ]);
    if (teamsRes.error) setError(teamsRes.error.message);
    else setTeams(teamsRes.data || []);
    if (squadsRes.data) setSquads(squadsRes.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openCreate() {
    setEditingTeam(null);
    setLogoFile(null);
    setForm({
      name: '',
      short_name: '',
      location: '',
      owner_name: '',
      captain_name: '',
      co_owner_name: '',
      initial_budget: settings.initial_team_budget || 10000000,
      primary_color: '#D4AF37',
      logo_url: '',
    });
    setFormOpen(true);
  }

  function openEdit(team) {
    setEditingTeam(team);
    setLogoFile(null);
    setForm({
      name: team.name,
      short_name: team.short_name,
      location: team.location,
      owner_name: team.owner_name,
      captain_name: team.captain_name,
      co_owner_name: team.co_owner_name || '',
      initial_budget: team.initial_budget,
      primary_color: team.primary_color || '#D4AF37',
      logo_url: team.logo_url || '',
    });
    setFormOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      let logoUrl = form.logo_url;
      if (logoFile) {
        const ext = logoFile.name.split('.').pop()?.toLowerCase() || 'png';
        const path = `logos/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from('team-logos')
          .upload(path, logoFile, { contentType: logoFile.type });
        if (upErr) throw upErr;
        logoUrl = supabase.storage.from('team-logos').getPublicUrl(path).data.publicUrl;
      }

      if (editingTeam) {
        const oldSpent = Number(editingTeam.initial_budget) - Number(editingTeam.remaining_purse);
        const newInitial = Number(form.initial_budget);
        const newRemaining = Math.max(0, newInitial - oldSpent);

        const { error: upErr } = await supabase
          .from('teams')
          .update({
            name: form.name.trim(),
            short_name: form.short_name.trim().toUpperCase(),
            location: form.location.trim(),
            owner_name: form.owner_name.trim(),
            captain_name: form.captain_name.trim(),
            co_owner_name: form.co_owner_name.trim() || null,
            initial_budget: newInitial,
            remaining_purse: newRemaining,
            primary_color: form.primary_color,
            logo_url: logoUrl,
          })
          .eq('id', editingTeam.id);
        if (upErr) throw upErr;
      } else {
        const { error: rpcErr } = await supabase.rpc('admin_create_team', {
          p_name: form.name.trim(),
          p_short_name: form.short_name.trim().toUpperCase(),
          p_logo_url: logoUrl,
          p_location: form.location.trim(),
          p_owner_name: form.owner_name.trim(),
          p_captain_name: form.captain_name.trim(),
          p_co_owner_name: form.co_owner_name.trim() || null,
          p_initial_budget: Number(form.initial_budget),
          p_primary_color: form.primary_color,
        });
        if (rpcErr) throw rpcErr;
      }

      setFormOpen(false);
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(team) {
    if (!window.confirm(`Delete team "${team.name}"? This cannot be undone.`)) return;
    const { error: delErr } = await supabase.from('teams').delete().eq('id', team.id);
    if (delErr) setError(delErr.message);
    else await loadData();
  }

  const viewSquad = viewTeam ? squads.filter((s) => s.team_id === viewTeam.id) : [];
  const viewRoles = getRoleCounts(viewSquad);
  const viewMetrics = viewTeam
    ? calculateTeamBidMetrics({
        remainingPurse: viewTeam.remaining_purse,
        squadCount: viewSquad.length,
        minSquadSize: settings.min_squad_size,
        maxSquadSize: settings.max_squad_size,
        minBasePrice: settings.default_base_price,
      })
    : null;

  return (
    <AdminLayout
      title="Team Management"
      subtitle="Create and manage participating franchises exclusively from Admin"
    >
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-400">
            Total Franchises: <span className="text-white font-bold">{teams.length}</span>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B8901E] text-[#080B14] font-heading font-bold text-sm uppercase tracking-wider hover:brightness-110 transition"
          >
            <Plus className="h-4 w-4" /> Create New Team
          </button>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-sm flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <LoadingScreen label="Loading teams..." />
        ) : teams.length === 0 ? (
          <div className="rounded-2xl bg-[#111827] border border-white/10 p-12 text-center text-gray-400">
            No teams created yet. Click "Create New Team" to add participating franchises.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {teams.map((team) => {
              const teamSquad = squads.filter((s) => s.team_id === team.id);
              const roles = getRoleCounts(teamSquad);
              const spent = Number(team.initial_budget) - Number(team.remaining_purse);
              const metrics = calculateTeamBidMetrics({
                remainingPurse: team.remaining_purse,
                squadCount: teamSquad.length,
                minSquadSize: settings.min_squad_size,
                maxSquadSize: settings.max_squad_size,
                minBasePrice: settings.default_base_price,
              });

              return (
                <div
                  key={team.id}
                  className="rounded-2xl bg-[#111827] border border-white/10 p-6 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      {team.logo_url ? (
                        <img
                          src={team.logo_url}
                          alt={team.name}
                          className="h-14 w-14 rounded-xl object-cover border border-[#D4AF37]/40 bg-[#080B14]"
                        />
                      ) : (
                        <div className="h-14 w-14 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/30 flex items-center justify-center font-display text-2xl font-bold text-[#F3D778]">
                          {team.short_name}
                        </div>
                      )}
                      <div>
                        <span className="text-[11px] font-mono text-[#D4AF37]">{team.team_code}</span>
                        <h3 className="font-heading text-xl font-bold text-white">{team.name}</h3>
                        <p className="text-xs text-gray-400">{team.location}</p>
                      </div>
                    </div>

                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setViewTeam(team)}
                        className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300"
                        title="View Squad Overview"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(team)}
                        className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-[#F3D778]"
                        title="Edit Team"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(team)}
                        className="p-2 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-400"
                        title="Delete Team"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-[#080B14] rounded-xl p-3 border border-white/10">
                    <div><span className="text-gray-500">Owner:</span> <span className="text-white">{team.owner_name}</span></div>
                    <div><span className="text-gray-500">Captain:</span> <span className="text-white">{team.captain_name}</span></div>
                    <div><span className="text-gray-500">Budget:</span> <span className="text-white">{formatINR(team.initial_budget, true)}</span></div>
                    <div><span className="text-gray-500">Purse Left:</span> <span className="text-[#22C55E] font-bold">{formatINR(team.remaining_purse, true)}</span></div>
                    <div>
                      <span className="text-gray-500">Max Bid:</span>{' '}
                      <span className={metrics.isSquadFull ? 'text-red-400 font-bold' : 'text-[#F3D778] font-bold'}>
                        {formatINR(metrics.maxBid, true)}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500">Slots Left:</span>{' '}
                      {metrics.isSquadFull ? (
                        <span className="px-1.5 py-0.5 rounded bg-red-500/20 text-red-300 font-bold text-[10px] uppercase">
                          Squad Full
                        </span>
                      ) : (
                        <span className="text-white font-semibold">
                          {metrics.slotsLeft} ({metrics.squadCount}/{metrics.maxSquadSize})
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-5 gap-1.5 text-center text-[11px]">
                    <div className="rounded-lg bg-[#080B14] p-2">
                      <div className="font-bold text-white">{teamSquad.length}</div>
                      <div className="text-gray-500">Total</div>
                    </div>
                    <div className="rounded-lg bg-[#080B14] p-2">
                      <div className="font-bold text-[#F3D778]">{roles.Batsman}</div>
                      <div className="text-gray-500">BAT</div>
                    </div>
                    <div className="rounded-lg bg-[#080B14] p-2">
                      <div className="font-bold text-[#F3D778]">{roles.Bowler}</div>
                      <div className="text-gray-500">BOWL</div>
                    </div>
                    <div className="rounded-lg bg-[#080B14] p-2">
                      <div className="font-bold text-[#F3D778]">{roles['All-rounder']}</div>
                      <div className="text-gray-500">AR</div>
                    </div>
                    <div className="rounded-lg bg-[#080B14] p-2">
                      <div className="font-bold text-[#F3D778]">{roles.Wicketkeeper}</div>
                      <div className="text-gray-500">WK</div>
                    </div>
                  </div>

                  <div className="text-xs text-gray-400 flex justify-between pt-2 border-t border-white/10">
                    <span>Total Spending:</span>
                    <span className="text-white font-semibold">{formatINR(spent)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingTeam ? `Edit Team: ${editingTeam.name}` : 'Create Franchise Team'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1">Team Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Royal Strikers"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Short Code *</label>
              <input
                type="text"
                required
                maxLength={5}
                value={form.short_name}
                onChange={(e) => setForm({ ...form, short_name: e.target.value.toUpperCase() })}
                placeholder="e.g. RST"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white uppercase font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Team Location *</label>
              <input
                type="text"
                required
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="e.g. Mumbai"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Initial Auction Budget (₹) *</label>
              <input
                type="number"
                required
                min={0}
                value={form.initial_budget}
                onChange={(e) => setForm({ ...form, initial_budget: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Owner Name *</label>
              <input
                type="text"
                required
                value={form.owner_name}
                onChange={(e) => setForm({ ...form, owner_name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Captain Name *</label>
              <input
                type="text"
                required
                value={form.captain_name}
                onChange={(e) => setForm({ ...form, captain_name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Co-owner Name (Optional)</label>
              <input
                type="text"
                value={form.co_owner_name}
                onChange={(e) => setForm({ ...form, co_owner_name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Team Logo</label>
              <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-xs text-gray-300 cursor-pointer hover:border-[#D4AF37]">
                <Upload className="h-4 w-4 text-[#D4AF37]" />
                <span className="truncate">{logoFile ? logoFile.name : 'Upload logo image'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 rounded-xl bg-white/5 text-sm text-gray-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#D4AF37] text-[#080B14] font-bold text-sm"
            >
              {saving ? 'Saving...' : editingTeam ? 'Update Team' : 'Create Team'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Squad Overview Modal */}
      <Modal
        open={Boolean(viewTeam)}
        onClose={() => setViewTeam(null)}
        title={`Squad Overview • ${viewTeam?.name || ''}`}
        maxWidth="max-w-3xl"
      >
        {viewTeam && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-xl bg-[#080B14] p-3 border border-white/10">
                <span className="text-gray-400 block">Initial Budget</span>
                <span className="font-bold text-white">{formatINR(viewTeam.initial_budget)}</span>
              </div>
              <div className="rounded-xl bg-[#080B14] p-3 border border-white/10">
                <span className="text-gray-400 block">Remaining Purse</span>
                <span className="font-bold text-[#22C55E]">{formatINR(viewTeam.remaining_purse)}</span>
              </div>
              <div className="rounded-xl bg-[#080B14] p-3 border border-white/10">
                <span className="text-gray-400 block">Max Bid Limit</span>
                <span className={viewMetrics?.isSquadFull ? 'font-bold text-red-400' : 'font-bold text-[#F3D778]'}>
                  {formatINR(viewMetrics?.maxBid || 0)}
                </span>
              </div>
              <div className="rounded-xl bg-[#080B14] p-3 border border-white/10">
                <span className="text-gray-400 block">Slots Left</span>
                <span className="font-bold text-white">
                  {viewMetrics?.isSquadFull
                    ? 'Squad Full'
                    : `${viewMetrics?.slotsLeft} left (${viewSquad.length}/${viewMetrics?.maxSquadSize})`}
                </span>
              </div>
              <div className="rounded-xl bg-[#080B14] p-3 border border-white/10 sm:col-span-2">
                <span className="text-gray-400 block">Role Split</span>
                <span className="font-bold text-[#F3D778]">
                  {viewRoles.Batsman}B / {viewRoles.Bowler}Bw / {viewRoles['All-rounder']}AR / {viewRoles.Wicketkeeper}WK
                </span>
              </div>
            </div>

            {viewSquad.length === 0 ? (
              <div className="py-10 text-center text-sm text-gray-400">
                <Users className="h-8 w-8 mx-auto mb-2 text-gray-600" />
                No players purchased yet.
              </div>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {viewSquad.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-xl bg-[#080B14] border border-white/10 p-3 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={s.player?.photo_url}
                        alt={s.player?.full_name}
                        className="h-10 w-10 rounded-lg object-cover"
                      />
                      <div>
                        <div className="font-semibold text-white text-sm">{s.player?.full_name}</div>
                        <div className="text-xs text-gray-400">
                          {s.player?.player_code} • {s.player?.playing_role}
                        </div>
                      </div>
                    </div>
                    <div className="font-bold text-[#22C55E] text-sm">{formatINR(s.purchase_price)}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </AdminLayout>
  );
}
