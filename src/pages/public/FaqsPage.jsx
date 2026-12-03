import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import PublicLayout from '../../components/layout/PublicLayout';
import { useTournament } from '../../context/TournamentContext';

export default function FaqsPage() {
  const { settings } = useTournament();
  const faqs = Array.isArray(settings.faqs_json) ? settings.faqs_json : [];
  const [openIdx, setOpenIdx] = useState(0);

  return (
    <PublicLayout>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#D4AF37]">
            Help Center
          </span>
          <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase text-white mt-1">
            Frequently Asked Questions
          </h1>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const open = openIdx === idx;
            return (
              <div key={idx} className="rounded-2xl bg-[#111827] border border-white/10 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenIdx(open ? -1 : idx)}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 font-heading text-lg font-bold text-white"
                >
                  <span>{faq.question}</span>
                  <ChevronDown
                    className={`h-5 w-5 text-[#D4AF37] transition-transform ${
                      open ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {open && (
                  <div className="px-6 pb-5 text-sm text-gray-300 leading-relaxed border-t border-white/5 pt-3">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </PublicLayout>
  );
}
