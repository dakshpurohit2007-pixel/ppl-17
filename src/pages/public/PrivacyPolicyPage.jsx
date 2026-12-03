import PublicLayout from '../../components/layout/PublicLayout';
import { useTournament } from '../../context/TournamentContext';

export default function PrivacyPolicyPage() {
  const { settings } = useTournament();

  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase text-white">
          Privacy Policy
        </h1>
        <div className="rounded-2xl bg-[#111827] border border-white/10 p-6 sm:p-8 space-y-4 text-sm text-gray-300 leading-relaxed">
          <p>
            {settings.tournament_name} respects the privacy of every participating athlete and
            visitor. Personal contact numbers, email addresses, and payment screenshots uploaded
            during registration are stored securely in private storage buckets accessible only to
            authorized tournament administrators.
          </p>
          <p>
            Only approved player cricket profiles (photograph, full name, age, city, playing role,
            batting style, and bowling style) are displayed on public auction rosters and projector
            slides. Payment UTRs and screenshots are never exposed publicly.
          </p>
          <p>
            For data correction or deletion requests prior to the auction, contact{' '}
            <span className="text-[#F3D778]">{settings.contact_email}</span>.
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
