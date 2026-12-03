import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X, Trophy, ShieldCheck, Radio } from 'lucide-react';
import { useTournament } from '../../context/TournamentContext';
import { useAuth } from '../../context/AuthContext';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/players', label: 'Players' },
  { to: '/teams', label: 'Teams' },
  { to: '/schedule', label: 'Schedule' },
  { to: '/live-auction', label: 'Live Auction', isLive: true },
  { to: '/results', label: 'Results' },
  { to: '/payment-status', label: 'Payment Status' },
  { to: '/about', label: 'About' },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { settings } = useTournament();
  const { isAdmin } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#080B14]/90 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-3 shrink-0 group">
          {settings.logo_url ? (
            <img
              src={settings.logo_url}
              alt={settings.tournament_name}
              className="h-10 w-10 rounded-xl object-cover border border-[#D4AF37]/40"
            />
          ) : (
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#D4AF37] to-[#8B6F18] flex items-center justify-center shadow-gold">
              <Trophy className="h-5 w-5 text-[#080B14]" />
            </div>
          )}
          <div>
            <div className="font-display text-2xl font-bold tracking-wider leading-none text-white group-hover:text-[#F3D778] transition">
              {settings.tournament_name}
            </div>
            <div className="text-[11px] uppercase tracking-widest text-[#D4AF37]">
              {settings.season_title}
            </div>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `px-3 py-2 rounded-lg text-sm font-medium transition flex items-center gap-1.5 ${
                  isActive
                    ? 'text-[#F3D778] bg-[#D4AF37]/15 border border-[#D4AF37]/30'
                    : 'text-gray-300 hover:text-white hover:bg-white/5'
                }`
              }
            >
              {item.isLive && <Radio className="h-3.5 w-3.5 text-[#22C55E] animate-pulse" />}
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Actions */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          <Link
            to="/register"
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B8901E] text-[#080B14] font-heading font-bold text-sm uppercase tracking-wider hover:brightness-110 transition shadow-gold"
          >
            Register Player
          </Link>
          <Link
            to={isAdmin ? '/admin' : '/admin/login'}
            className="px-3.5 py-2 rounded-xl bg-[#111827] border border-white/15 text-gray-200 hover:border-[#D4AF37]/50 hover:text-[#F3D778] text-sm font-medium transition flex items-center gap-1.5"
          >
            <ShieldCheck className="h-4 w-4 text-[#D4AF37]" />
            {isAdmin ? 'Admin Panel' : 'Admin'}
          </Link>
        </div>

        {/* Mobile toggle */}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="lg:hidden p-2 rounded-xl bg-[#111827] border border-white/10 text-gray-200"
          aria-label="Toggle menu"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <div className="lg:hidden border-t border-white/10 bg-[#080B14] px-4 py-4 space-y-2">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `block px-4 py-2.5 rounded-xl text-sm font-medium ${
                  isActive ? 'bg-[#D4AF37]/15 text-[#F3D778]' : 'text-gray-300 hover:bg-white/5'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
            <Link
              to="/register"
              onClick={() => setOpen(false)}
              className="w-full text-center px-4 py-2.5 rounded-xl bg-[#D4AF37] text-[#080B14] font-heading font-bold uppercase tracking-wider"
            >
              Register Player (₹1,000)
            </Link>
            <Link
              to={isAdmin ? '/admin' : '/admin/login'}
              onClick={() => setOpen(false)}
              className="w-full text-center px-4 py-2.5 rounded-xl bg-[#111827] border border-white/15 text-gray-200 text-sm font-medium"
            >
              {isAdmin ? 'Open Admin Dashboard' : 'Admin Login'}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
