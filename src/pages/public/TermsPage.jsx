import PublicLayout from '../../components/layout/PublicLayout';
import { useTournament } from '../../context/TournamentContext';
import { formatINR } from '../../lib/formatters';

export default function TermsPage() {
  const { settings } = useTournament();

  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase text-white">
          Terms & Conditions
        </h1>
        <div className="rounded-2xl bg-[#111827] border border-white/10 p-6 sm:p-8 space-y-4 text-sm text-gray-300 leading-relaxed">
          <p>
            1. Player registration requires a mandatory fee of{' '}
            {formatINR(settings.registration_fee)}. Submission of a screenshot and UTR initiates
            manual review and does not guarantee auction entry until verified and approved by the
            tournament administration.
          </p>
          <p>
            2. Duplicate or fraudulent UTR submissions will result in immediate rejection and
            disqualification from the auction pool.
          </p>
          <p>
            3. All live auction bids, SOLD hammer decisions, and UNSOLD declarations recorded by the
            official auctioneer in the {settings.tournament_name} system are final and binding on
            participating franchises.
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
