const STATUS_MAP = {
  'Payment Pending': 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  'Under Verification': 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  'Payment Verified': 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/30',
  'Payment Rejected': 'bg-red-500/15 text-red-400 border-red-500/30',
  Pending: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  Approved: 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/30',
  Rejected: 'bg-red-500/15 text-red-400 border-red-500/30',
  live: 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/40',
  bidding: 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/40',
  paused: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  sold: 'bg-[#D4AF37]/20 text-[#F3D778] border-[#D4AF37]/40',
  unsold: 'bg-red-500/15 text-red-400 border-red-500/30',
  draft: 'bg-slate-500/20 text-slate-300 border-slate-500/30',
  completed: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  pending: 'bg-slate-500/20 text-slate-300 border-slate-500/30',
};

export default function StatusBadge({ status, className = '' }) {
  const style = STATUS_MAP[status] || 'bg-white/10 text-gray-300 border-white/15';
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border uppercase tracking-wider ${style} ${className}`}
    >
      {status}
    </span>
  );
}
