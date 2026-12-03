import { useEffect, useState } from 'react';
import { Save, Upload, AlertCircle, CheckCircle2 } from 'lucide-react';
import AdminLayout from '../../components/layout/AdminLayout';
import { useTournament } from '../../context/TournamentContext';
import { supabase } from '../../lib/supabase';

export default function AdminSettingsPage() {
  const { settings, refreshTournamentData } = useTournament();
  const [form, setForm] = useState(settings);
  const [qrFile, setQrFile] = useState(null);
  const [logoFile, setLogoFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  async function uploadAsset(file, folder) {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const { error: upErr } = await supabase.storage
      .from('tournament-assets')
      .upload(path, file, { contentType: file.type });
    if (upErr) throw upErr;
    return supabase.storage.from('tournament-assets').getPublicUrl(path).data.publicUrl;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    setError('');
    try {
      let qrUrl = form.qr_code_url;
      let logoUrl = form.logo_url;
      if (qrFile) qrUrl = await uploadAsset(qrFile, 'qr-codes');
      if (logoFile) logoUrl = await uploadAsset(logoFile, 'logos');

      const { error: upErr } = await supabase
        .from('tournament_settings')
        .update({
          tournament_name: form.tournament_name,
          season_title: form.season_title,
          tagline: form.tagline,
          logo_url: logoUrl,
          registration_fee: Number(form.registration_fee),
          registration_open: Boolean(form.registration_open),
          upi_id: form.upi_id,
          qr_code_url: qrUrl,
          auction_date: form.auction_date,
          auction_venue: form.auction_venue,
          initial_team_budget: Number(form.initial_team_budget),
          default_base_price: Number(form.default_base_price),
          default_bid_increment: Number(form.default_bid_increment),
          contact_email: form.contact_email,
          contact_phone: form.contact_phone,
          contact_address: form.contact_address,
          about_description: form.about_description,
          updated_at: new Date().toISOString(),
        })
        .eq('id', 1);

      if (upErr) throw upErr;
      setQrFile(null);
      setLogoFile(null);
      await refreshTournamentData();
      setMsg('Website & Payment settings saved successfully.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminLayout
      title="Website & Payment Settings"
      subtitle="Configure tournament branding, official UPI ID, payment QR code, and registration status"
    >
      <form onSubmit={handleSubmit} className="max-w-4xl space-y-6">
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

        {/* Payment QR & UPI */}
        <div className="rounded-2xl bg-[#111827] border border-[#D4AF37]/30 p-6 space-y-4">
          <h3 className="font-heading text-xl font-bold text-white">
            Registration Fee, UPI ID & Payment QR Code
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1">Official UPI ID *</label>
              <input
                type="text"
                required
                value={form.upi_id || ''}
                onChange={(e) => setForm({ ...form, upi_id: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Registration Fee (₹)</label>
              <input
                type="number"
                required
                value={form.registration_fee || 1000}
                onChange={(e) => setForm({ ...form, registration_fee: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 pt-2">
            {form.qr_code_url && (
              <img
                src={form.qr_code_url}
                alt="Current QR"
                className="h-24 w-24 rounded-xl bg-white p-1 object-contain"
              />
            )}
            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#080B14] border border-white/15 hover:border-[#D4AF37] text-xs text-gray-200 cursor-pointer">
              <Upload className="h-4 w-4 text-[#D4AF37]" />
              {qrFile ? qrFile.name : 'Upload Official Payment QR Code'}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setQrFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Tournament Info */}
        <div className="rounded-2xl bg-[#111827] border border-white/10 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-xl font-bold text-white">Tournament Branding & Status</h3>
            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.registration_open)}
                onChange={(e) => setForm({ ...form, registration_open: e.target.checked })}
                className="rounded accent-[#22C55E] h-4 w-4"
              />
              <span className="text-white font-semibold">Player Registration Open</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1">Tournament Name</label>
              <input
                type="text"
                value={form.tournament_name || ''}
                onChange={(e) => setForm({ ...form, tournament_name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Season Title</label>
              <input
                type="text"
                value={form.season_title || ''}
                onChange={(e) => setForm({ ...form, season_title: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Auction Venue</label>
              <input
                type="text"
                value={form.auction_venue || ''}
                onChange={(e) => setForm({ ...form, auction_venue: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Tournament Logo</label>
              <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-xs text-gray-300 cursor-pointer">
                <Upload className="h-4 w-4 text-[#D4AF37]" />
                {logoFile ? logoFile.name : 'Upload Tournament Logo'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Contact Email</label>
              <input
                type="email"
                value={form.contact_email || ''}
                onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Contact Phone</label>
              <input
                type="text"
                value={form.contact_phone || ''}
                onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs text-gray-400 mb-1">About Tournament</label>
              <textarea
                rows={3}
                value={form.about_description || ''}
                onChange={(e) => setForm({ ...form, about_description: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B14] border border-white/15 text-sm text-white"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B8901E] text-[#080B14] font-heading font-bold uppercase tracking-wider"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving Settings...' : 'Save Website Settings'}
        </button>
      </form>
    </AdminLayout>
  );
}
