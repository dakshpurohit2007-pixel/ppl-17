import { CheckCircle2 } from 'lucide-react';
import PublicLayout from '../../components/layout/PublicLayout';
import { useTournament } from '../../context/TournamentContext';
import { formatINR } from '../../lib/formatters';

export default function RulesPage() {
  const { settings } = useTournament();
  const rules = Array.isArray(settings.rules_json) ? settings.rules_json : [];

  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#D4AF37]">
            Official Charter
          </span>
          <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase text-white mt-1">
            Rules & Regulations
          </h1>
        </div>

        <div className="rounded-2xl bg-[#111827] border border-[#D4AF37]/30 p-6 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
          <div>
            <div className="text-xs text-gray-400">Registration Fee</div>
            <div className="font-display text-2xl font-bold text-[#F3D778]">
              {formatINR(settings.registration_fee)}
            </div>
          </div>
          <div>
            <div className="text-xs text-gray-400">Default Base Price</div>
            <div className="font-display text-2xl font-bold text-white">
              {formatINR(settings.default_base_price)}
            </div>
          </div>
          <div>
            <div className="text-xs text-gray-400">Bid Increment</div>
            <div className="font-display text-2xl font-bold text-white">
              {formatINR(settings.default_bid_increment)}
            </div>
          </div>
          <div>
            <div className="text-xs text-gray-400">Squad Size</div>
            <div className="font-display text-2xl font-bold text-[#22C55E]">
              {settings.min_squad_size} – {settings.max_squad_size}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {rules.map((r, i) => (
            <div key={i} className="rounded-2xl bg-[#111827] border border-white/10 p-6 space-y-2">
              <div className="flex items-center gap-2 font-heading text-xl font-bold text-white">
                <CheckCircle2 className="h-5 w-5 text-[#22C55E]" />
                {r.title}
              </div>
              <p className="text-sm text-gray-300 leading-relaxed">{r.description}</p>
            </div>
          ))}
        </div>
      </div>
    </PublicLayout>
  );
}
