import { Trophy } from 'lucide-react';

export default function LoadingScreen({ label = 'Loading auction platform...' }) {
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center gap-4 p-8 text-center">
      <div className="relative">
        <div className="h-14 w-14 rounded-2xl bg-[#111827] border border-[#D4AF37]/40 flex items-center justify-center shadow-gold animate-pulse">
          <Trophy className="h-7 w-7 text-[#D4AF37]" />
        </div>
        <div className="absolute -inset-1 rounded-2xl border border-[#D4AF37]/20 animate-ping" />
      </div>
      <p className="text-sm font-medium text-[#9CA3AF] tracking-wide">{label}</p>
    </div>
  );
}
