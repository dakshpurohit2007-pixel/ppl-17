import { Link } from 'react-router-dom';
import { Trophy, Mail, Phone, MapPin } from 'lucide-react';
import { useTournament } from '../../context/TournamentContext';

export default function Footer() {
  const { settings } = useTournament();

  return (
    <footer className="border-t border-white/10 bg-[#05070E] text-gray-400 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        {/* Brand */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            {settings.logo_url ? (
              <img
                src={settings.logo_url}
                alt={settings.tournament_name}
                className="h-10 w-10 rounded-xl object-cover border border-[#D4AF37]/40"
              />
            ) : (
              <div className="h-10 w-10 rounded-xl bg-[#D4AF37] flex items-center justify-center">
                <Trophy className="h-5 w-5 text-[#080B14]" />
              </div>
            )}
            <div>
              <div className="font-display text-2xl font-bold text-white leading-none">
                {settings.tournament_name}
              </div>
              <div className="text-xs text-[#D4AF37] uppercase tracking-widest">
                {settings.season_title}
              </div>
            </div>
          </div>
          <p className="text-sm leading-relaxed">{settings.tagline}</p>
        </div>

        {/* Platform */}
        <div>
          <h4 className="font-heading text-white font-bold uppercase tracking-wider mb-4">
            Auction Hub
          </h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/register" className="hover:text-[#F3D778] transition">Player Registration</Link></li>
            <li><Link to="/payment-status" className="hover:text-[#F3D778] transition">Check Payment Status</Link></li>
            <li><Link to="/players" className="hover:text-[#F3D778] transition">Approved Players</Link></li>
            <li><Link to="/teams" className="hover:text-[#F3D778] transition">Participating Teams</Link></li>
            <li><Link to="/live-auction" className="hover:text-[#F3D778] transition">Live Auction</Link></li>
            <li><Link to="/results" className="hover:text-[#F3D778] transition">Auction Results</Link></li>
          </ul>
        </div>

        {/* Info */}
        <div>
          <h4 className="font-heading text-white font-bold uppercase tracking-wider mb-4">
            Tournament Info
          </h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/about" className="hover:text-[#F3D778] transition">About Tournament</Link></li>
            <li><Link to="/schedule" className="hover:text-[#F3D778] transition">Auction Schedule</Link></li>
            <li><Link to="/rules" className="hover:text-[#F3D778] transition">Rules & Regulations</Link></li>
            <li><Link to="/faqs" className="hover:text-[#F3D778] transition">FAQs</Link></li>
            <li><Link to="/privacy-policy" className="hover:text-[#F3D778] transition">Privacy Policy</Link></li>
            <li><Link to="/terms" className="hover:text-[#F3D778] transition">Terms & Conditions</Link></li>
          </ul>
        </div>

        {/* Contact */}
        <div>
          <h4 className="font-heading text-white font-bold uppercase tracking-wider mb-4">
            Contact Us
          </h4>
          <ul className="space-y-3 text-sm">
            <li className="flex items-start gap-2.5">
              <Mail className="h-4 w-4 text-[#D4AF37] mt-0.5 shrink-0" />
              <span>{settings.contact_email}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Phone className="h-4 w-4 text-[#D4AF37] mt-0.5 shrink-0" />
              <span>{settings.contact_phone}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <MapPin className="h-4 w-4 text-[#D4AF37] mt-0.5 shrink-0" />
              <span>{settings.contact_address}</span>
            </li>
          </ul>
          <div className="mt-4 pt-4 border-t border-white/10">
            <Link to="/contact" className="text-xs text-[#D4AF37] hover:underline font-medium">
              View Contact Details &rarr;
            </Link>
          </div>
        </div>
      </div>

      <div className="border-t border-white/5 py-5 px-4 text-center text-xs text-gray-500">
        &copy; {new Date().getFullYear()} {settings.tournament_name}. All rights reserved. Powered by PPL Auction Engine.
      </div>
    </footer>
  );
}
