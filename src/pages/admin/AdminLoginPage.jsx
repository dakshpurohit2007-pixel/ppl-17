import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, Mail, Loader2, AlertCircle, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTournament } from '../../context/TournamentContext';
import { isSupabaseConfigured } from '../../lib/supabase';

export default function AdminLoginPage() {
  const { signInAdmin, isAdmin } = useAuth();
  const { settings } = useTournament();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAdmin) navigate('/admin', { replace: true });
  }, [isAdmin, navigate]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!isSupabaseConfigured) {
      setError('Supabase is not configured. Configure .env first.');
      return;
    }
    setLoading(true);
    try {
      await signInAdmin(email.trim(), password);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid credentials or insufficient permissions.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#080B14] stadium-grid flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-[#F3D778] transition"
        >
          <ArrowLeft className="h-4 w-4" /> Back to {settings.tournament_name}
        </Link>

        <div className="rounded-3xl bg-[#111827] border border-[#D4AF37]/40 p-8 shadow-gold space-y-6">
          <div className="text-center space-y-2">
            <div className="h-14 w-14 rounded-2xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 flex items-center justify-center mx-auto">
              <ShieldCheck className="h-7 w-7 text-[#D4AF37]" />
            </div>
            <h1 className="font-display text-4xl font-bold uppercase text-white">
              Admin Console Login
            </h1>
            <p className="text-xs text-gray-400">
              Restricted to authorized tournament administrators only.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-gray-400 mb-1.5">
                Admin Email
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-gray-500 absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@pplauction.in"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#080B14] border border-white/15 focus:border-[#D4AF37] focus:outline-none text-white text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-gray-400 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-gray-500 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#080B14] border border-white/15 focus:border-[#D4AF37] focus:outline-none text-white text-sm"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B8901E] text-[#080B14] font-heading font-bold uppercase tracking-wider hover:brightness-110 disabled:opacity-60 transition flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Sign In To Admin Panel
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
