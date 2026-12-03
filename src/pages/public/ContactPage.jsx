import { Mail, Phone, MapPin, Clock } from 'lucide-react';
import PublicLayout from '../../components/layout/PublicLayout';
import { useTournament } from '../../context/TournamentContext';

export default function ContactPage() {
  const { settings } = useTournament();

  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#D4AF37]">
            Tournament Support
          </span>
          <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase text-white mt-1">
            Contact Us
          </h1>
          <p className="text-sm text-gray-400">
            Reach out to the tournament administration for registration, payment verification, or
            auction day queries.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-[#111827] border border-white/10 p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-[#D4AF37]/15 flex items-center justify-center">
                <Mail className="h-5 w-5 text-[#D4AF37]" />
              </div>
              <div>
                <div className="text-xs text-gray-400">Official Email</div>
                <div className="text-white font-semibold">{settings.contact_email}</div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-[#D4AF37]/15 flex items-center justify-center">
                <Phone className="h-5 w-5 text-[#D4AF37]" />
              </div>
              <div>
                <div className="text-xs text-gray-400">Helpline Number</div>
                <div className="text-white font-semibold">{settings.contact_phone}</div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-[#111827] border border-white/10 p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-xl bg-[#D4AF37]/15 flex items-center justify-center shrink-0">
                <MapPin className="h-5 w-5 text-[#D4AF37]" />
              </div>
              <div>
                <div className="text-xs text-gray-400">Venue / HQ Address</div>
                <div className="text-white font-semibold">{settings.contact_address}</div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-xl bg-[#D4AF37]/15 flex items-center justify-center shrink-0">
                <Clock className="h-5 w-5 text-[#D4AF37]" />
              </div>
              <div>
                <div className="text-xs text-gray-400">Verification Desk Hours</div>
                <div className="text-white font-semibold">10:00 AM – 7:00 PM IST (Daily)</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
