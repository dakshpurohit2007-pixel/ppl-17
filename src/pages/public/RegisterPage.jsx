import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, CheckCircle2, AlertCircle, Loader2, ShieldAlert, Calendar } from 'lucide-react';
import PublicLayout from '../../components/layout/PublicLayout';
import CountdownTimer from '../../components/common/CountdownTimer';
import PaymentSection from '../../components/registration/PaymentSection';
import { useTournament } from '../../context/TournamentContext';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import {
  ACCEPTED_IMAGE_TYPES,
  BATTING_STYLES,
  BOWLING_STYLES,
  MAX_IMAGE_SIZE_BYTES,
  PLAYING_ROLES,
} from '../../lib/constants';
import { formatDateTime, formatINR } from '../../lib/formatters';

export default function RegisterPage() {
  const { settings } = useTournament();
  const navigate = useNavigate();

  // Strictly ONLY the 9 permitted fields
  const [form, setForm] = useState({
    fullName: '',
    dateOfBirth: '',
    mobileNumber: '',
    email: '',
    city: '',
    playingRole: '',
    battingStyle: '',
    bowlingStyle: '',
  });

  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');

  // Integrated ₹1,000 Payment fields
  const [screenshotFile, setScreenshotFile] = useState(null);
  const [screenshotPreview, setScreenshotPreview] = useState('');
  const [transactionId, setTransactionId] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  function handlePhotoChange(e) {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      setError('Profile photograph must be JPG, JPEG, PNG, or WEBP.');
      return;
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setError('Profile photograph must be smaller than 5 MB.');
      return;
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  function handleScreenshotSelect(file) {
    setError('');
    setScreenshotFile(file);
    setScreenshotPreview(URL.createObjectURL(file));
  }

  function validate() {
    if (!form.fullName.trim()) return 'Full Name is mandatory.';
    if (!photoFile) return 'Profile Photograph is mandatory.';
    if (!form.dateOfBirth) return 'Date of Birth is mandatory.';
    const cleanMobile = form.mobileNumber.replace(/\D/g, '');
    if (cleanMobile.length < 10) return 'Please enter a valid 10-digit Mobile Number.';
    if (!form.city.trim()) return 'City is mandatory.';
    if (!form.playingRole) return 'Playing Role is mandatory.';
    if (!form.battingStyle) return 'Batting Style is mandatory.';
    if (!form.bowlingStyle) return 'Bowling Style is mandatory.';
    if (!screenshotFile) return 'Payment Screenshot is mandatory.';
    if (transactionId.trim().length < 4) return 'UPI Transaction ID / UTR is mandatory.';
    return '';
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!isSupabaseConfigured) {
      setError('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.');
      return;
    }

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const timestamp = Date.now();
      const rand = Math.random().toString(36).slice(2, 8);
      const photoExt = photoFile.name.split('.').pop()?.toLowerCase() || 'jpg';
      const payExt = screenshotFile.name.split('.').pop()?.toLowerCase() || 'jpg';

      const photoPath = `players/${timestamp}-${rand}.${photoExt}`;
      const payPath = `payments/${timestamp}-${rand}.${payExt}`;

      // 1. Upload profile photograph to public player-photos bucket
      const { error: photoErr } = await supabase.storage
        .from('player-photos')
        .upload(photoPath, photoFile, { contentType: photoFile.type, upsert: false });
      if (photoErr) throw new Error(`Photo upload failed: ${photoErr.message}`);

      const {
        data: { publicUrl: photoUrl },
      } = supabase.storage.from('player-photos').getPublicUrl(photoPath);

      // 2. Upload payment screenshot to PRIVATE payment-screenshots bucket
      const { error: payErr } = await supabase.storage
        .from('payment-screenshots')
        .upload(payPath, screenshotFile, { contentType: screenshotFile.type, upsert: false });
      if (payErr) throw new Error(`Payment screenshot upload failed: ${payErr.message}`);

      // 3. Submit registration atomically via secure RPC
      const { data: receipt, error: rpcErr } = await supabase.rpc('submit_player_registration', {
        p_full_name: form.fullName.trim(),
        p_photo_url: photoUrl,
        p_date_of_birth: form.dateOfBirth,
        p_mobile_number: form.mobileNumber.trim(),
        p_email: form.email.trim() || null,
        p_city: form.city.trim(),
        p_playing_role: form.playingRole,
        p_batting_style: form.battingStyle,
        p_bowling_style: form.bowlingStyle,
        p_transaction_id: transactionId.trim(),
        p_screenshot_path: payPath,
      });

      if (rpcErr) throw new Error(rpcErr.message);

      sessionStorage.setItem('ppl_last_registration', JSON.stringify(receipt));
      navigate('/registration-confirmation', { state: { receipt } });
    } catch (err) {
      setError(err.message || 'Registration submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="text-center space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-[#D4AF37]">
            {settings.season_title}
          </span>
          <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase text-white">
            Player Registration Form
          </h1>
          <p className="text-sm text-gray-400 max-w-xl mx-auto">
            Complete all mandatory fields and submit your {formatINR(settings.registration_fee)}{' '}
            registration fee payment screenshot to enter the verification queue.
          </p>
        </div>

        {/* Live Auction Date & Countdown Banner */}
        <div className="rounded-2xl bg-[#111827] border border-[#D4AF37]/35 p-5 flex flex-col md:flex-row items-center justify-between gap-4 shadow-gold">
          <div className="text-center md:text-left space-y-1">
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#D4AF37] flex items-center justify-center md:justify-start gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              Scheduled Mega Auction
            </div>
            <div className="font-heading text-lg sm:text-xl font-bold text-white">
              {formatDateTime(settings.auction_date)}
            </div>
            <div className="text-xs text-gray-400">{settings.auction_venue}</div>
          </div>
          <CountdownTimer targetDate={settings.auction_date} compact />
        </div>

        {!settings.registration_open ? (
          <div className="rounded-2xl bg-red-500/10 border border-red-500/30 p-8 text-center space-y-3">
            <ShieldAlert className="h-10 w-10 text-red-400 mx-auto" />
            <h2 className="font-heading text-2xl font-bold text-white">
              Registrations Are Currently Closed
            </h2>
            <p className="text-sm text-gray-300">
              Tournament administration has closed player registrations for this window.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* STEP 1: PLAYER DETAILS */}
            <div className="rounded-2xl bg-[#111827] border border-white/10 p-6 sm:p-8 space-y-6">
              <div className="border-b border-white/10 pb-4">
                <span className="text-xs font-semibold uppercase tracking-widest text-[#D4AF37]">
                  Step 1 of 2
                </span>
                <h2 className="font-heading text-2xl font-bold text-white">
                  Player Profile Information
                </h2>
              </div>

              {/* Profile Photo Preview & Upload */}
              <div className="flex flex-col sm:flex-row items-center gap-6">
                <div className="h-28 w-28 rounded-2xl bg-[#080B14] border-2 border-dashed border-[#D4AF37]/40 overflow-hidden flex items-center justify-center shrink-0">
                  {photoPreview ? (
                    <img src={photoPreview} alt="Player preview" className="h-full w-full object-cover" />
                  ) : (
                    <Camera className="h-8 w-8 text-gray-500" />
                  )}
                </div>
                <div className="space-y-2 text-center sm:text-left">
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 border border-[#D4AF37]/40 text-[#F3D778] text-sm font-semibold cursor-pointer transition">
                    <Camera className="h-4 w-4" />
                    {photoPreview ? 'Change Profile Photograph' : 'Upload Profile Photograph *'}
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp"
                      onChange={handlePhotoChange}
                      className="hidden"
                    />
                  </label>
                  <p className="text-xs text-gray-400">
                    Mandatory. Clear headshot/portrait in JPG, PNG, or WEBP (max 5 MB).
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* 1. Full Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-200 mb-1.5">
                    Full Name <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="Enter full name"
                    className="w-full px-4 py-3 rounded-xl bg-[#080B14] border border-white/15 focus:border-[#D4AF37] focus:outline-none text-white"
                  />
                </div>

                {/* 3. Date of Birth */}
                <div>
                  <label className="block text-sm font-medium text-gray-200 mb-1.5">
                    Date of Birth <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={form.dateOfBirth}
                    onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-[#080B14] border border-white/15 focus:border-[#D4AF37] focus:outline-none text-white"
                  />
                </div>

                {/* 4. Mobile Number */}
                <div>
                  <label className="block text-sm font-medium text-gray-200 mb-1.5">
                    Mobile Number <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.mobileNumber}
                    onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
                    placeholder="10-digit mobile number"
                    className="w-full px-4 py-3 rounded-xl bg-[#080B14] border border-white/15 focus:border-[#D4AF37] focus:outline-none text-white"
                  />
                </div>

                {/* 5. Email Address (Optional) */}
                <div>
                  <label className="block text-sm font-medium text-gray-200 mb-1.5">
                    Email Address <span className="text-gray-500 text-xs">(Optional)</span>
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="player@email.com"
                    className="w-full px-4 py-3 rounded-xl bg-[#080B14] border border-white/15 focus:border-[#D4AF37] focus:outline-none text-white"
                  />
                </div>

                {/* 6. City */}
                <div>
                  <label className="block text-sm font-medium text-gray-200 mb-1.5">
                    City <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="e.g. Mumbai"
                    className="w-full px-4 py-3 rounded-xl bg-[#080B14] border border-white/15 focus:border-[#D4AF37] focus:outline-none text-white"
                  />
                </div>

                {/* 7. Playing Role */}
                <div>
                  <label className="block text-sm font-medium text-gray-200 mb-1.5">
                    Playing Role <span className="text-red-400">*</span>
                  </label>
                  <select
                    required
                    value={form.playingRole}
                    onChange={(e) => setForm({ ...form, playingRole: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-[#080B14] border border-white/15 focus:border-[#D4AF37] focus:outline-none text-white"
                  >
                    <option value="">Select Playing Role</option>
                    {PLAYING_ROLES.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 8. Batting Style */}
                <div>
                  <label className="block text-sm font-medium text-gray-200 mb-1.5">
                    Batting Style <span className="text-red-400">*</span>
                  </label>
                  <select
                    required
                    value={form.battingStyle}
                    onChange={(e) => setForm({ ...form, battingStyle: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-[#080B14] border border-white/15 focus:border-[#D4AF37] focus:outline-none text-white"
                  >
                    <option value="">Select Batting Style</option>
                    {BATTING_STYLES.map((style) => (
                      <option key={style} value={style}>
                        {style}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 9. Bowling Style */}
                <div>
                  <label className="block text-sm font-medium text-gray-200 mb-1.5">
                    Bowling Style <span className="text-red-400">*</span>
                  </label>
                  <select
                    required
                    value={form.bowlingStyle}
                    onChange={(e) => setForm({ ...form, bowlingStyle: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-[#080B14] border border-white/15 focus:border-[#D4AF37] focus:outline-none text-white"
                  >
                    <option value="">Select Bowling Style</option>
                    {BOWLING_STYLES.map((style) => (
                      <option key={style} value={style}>
                        {style}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* STEP 2: INTEGRATED ₹1,000 PAYMENT SECTION */}
            <PaymentSection
              fee={settings.registration_fee}
              upiId={settings.upi_id}
              qrCodeUrl={settings.qr_code_url}
              transactionId={transactionId}
              onTransactionIdChange={setTransactionId}
              screenshotPreview={screenshotPreview}
              onScreenshotSelect={handleScreenshotSelect}
            />

            {error && (
              <div className="p-4 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-sm flex items-center gap-2.5">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#D4AF37] to-[#B8901E] text-[#080B14] font-heading font-bold text-lg uppercase tracking-wider hover:brightness-110 disabled:opacity-60 transition shadow-gold flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Submitting Registration & Payment...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-5 w-5" />
                  Submit Player Registration
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </PublicLayout>
  );
}
