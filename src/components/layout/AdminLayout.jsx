import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardList,
  Users,
  CreditCard,
  Shield,
  Sliders,
  Gavel,
  MonitorPlay,
  Trophy,
  FileSpreadsheet,
  Bell,
  Settings,
  LogOut,
  Menu,
  X,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTournament } from '../../context/TournamentContext';
import SetupBanner from '../common/SetupBanner';

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/registrations', label: 'Player Registrations', icon: ClipboardList },
  { to: '/admin/players', label: 'Player Database', icon: Users },
  { to: '/admin/payments', label: 'Payment Verification', icon: CreditCard },
  { to: '/admin/teams', label: 'Team Management', icon: Shield },
  { to: '/admin/auction-setup', label: 'Auction Management', icon: Sliders },
  { to: '/admin/live-auction', label: 'Live Auction', icon: Gavel },
  { to: '/admin/studio', label: 'Auction Studio', icon: MonitorPlay },
  { to: '/admin/results', label: 'Auction Results', icon: Trophy },
  { to: '/admin/reports', label: 'Reports', icon: FileSpreadsheet },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell },
  { to: '/admin/settings', label: 'Website Settings', icon: Settings },
];

export default function AdminLayout({ children, title, subtitle }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { profile, signOut } = useAuth();
  const { settings } = useTournament();
  const navigate = useNavigate();

  async function handleLogout() {
    await signOut();
    navigate('/admin/login');
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#080B14] text-white">
      <SetupBanner />
      <div className="flex flex-1">
        {/* Mobile backdrop */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/70 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Sidebar */}
        <aside
          className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-68 shrink-0 bg-[#0B101D] border-r border-white/10 flex flex-col transition-transform duration-200 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="h-16 px-5 border-b border-white/10 flex items-center justify-between">
            <Link to="/admin" className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#D4AF37] to-[#8B6F18] flex items-center justify-center">
                <Trophy className="h-5 w-5 text-[#080B14]" />
              </div>
              <div>
                <div className="font-display text-xl font-bold leading-none text-white">
                  {settings.tournament_name}
                </div>
                <div className="text-[10px] uppercase tracking-widest text-[#D4AF37]">
                  Admin Console
                </div>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 text-gray-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                      isActive
                        ? 'bg-[#D4AF37]/15 text-[#F3D778] border border-[#D4AF37]/30'
                        : 'text-gray-400 hover:text-white hover:bg-white/5'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="p-4 border-t border-white/10 space-y-3">
            <div className="text-xs text-gray-400 truncate">
              Signed in as <span className="text-white font-medium">{profile?.email || 'Admin'}</span>
            </div>
            <div className="flex gap-2">
              <Link
                to="/"
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium text-gray-200 transition"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Public Site
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-xs font-medium text-red-300 border border-red-500/25 transition"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </div>
          </div>
        </aside>

        {/* Content */}
        <div className="flex-1 min-w-0 flex flex-col">
          <header className="sticky top-0 z-30 h-16 px-4 sm:px-8 border-b border-white/10 bg-[#080B14]/90 backdrop-blur-lg flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-lg bg-[#111827] border border-white/10 text-gray-200"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="truncate">
                <h1 className="font-heading text-lg sm:text-xl font-bold text-white truncate">
                  {title || 'Admin Dashboard'}
                </h1>
                {subtitle && <p className="text-xs text-gray-400 truncate">{subtitle}</p>}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <a
                href="/studio/projector"
                target="_blank"
                rel="noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/30 text-[#F3D778] text-xs font-semibold hover:bg-[#D4AF37]/25 transition"
              >
                <MonitorPlay className="h-3.5 w-3.5" />
                Open Projector Screen
              </a>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
