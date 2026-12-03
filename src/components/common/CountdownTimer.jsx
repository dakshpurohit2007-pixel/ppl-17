import { useEffect, useState } from 'react';

export default function CountdownTimer({ targetDate, compact = false }) {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0, passed: false });

  useEffect(() => {
    function compute() {
      const target = new Date(targetDate).getTime();
      const now = Date.now();
      const diff = target - now;
      if (Number.isNaN(target) || diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, passed: true });
        return;
      }
      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
        passed: false,
      });
    }
    compute();
    const id = setInterval(compute, 1000);
    return () => clearInterval(id);
  }, [targetDate]);

  if (timeLeft.passed) {
    return (
      <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#22C55E] font-heading font-bold tracking-wider uppercase text-sm">
        <span className="h-2 w-2 rounded-full bg-[#22C55E] animate-ping" />
        Auction Day Has Arrived
      </div>
    );
  }

  const units = [
    { label: 'Days', value: timeLeft.days },
    { label: 'Hrs', value: timeLeft.hours },
    { label: 'Min', value: timeLeft.minutes },
    { label: 'Sec', value: timeLeft.seconds },
  ];

  return (
    <div className={`flex items-center ${compact ? 'gap-2' : 'gap-3 sm:gap-4'}`}>
      {units.map((u) => (
        <div
          key={u.label}
          className={`flex flex-col items-center justify-center rounded-xl bg-[#111827]/90 border border-[#D4AF37]/30 ${
            compact ? 'w-14 py-2' : 'w-16 sm:w-20 py-3'
          }`}
        >
          <span
            className={`font-display font-bold text-[#F3D778] leading-none ${
              compact ? 'text-2xl' : 'text-3xl sm:text-4xl'
            }`}
          >
            {String(u.value).padStart(2, '0')}
          </span>
          <span className="text-[10px] sm:text-xs uppercase tracking-widest text-gray-400 mt-1">
            {u.label}
          </span>
        </div>
      ))}
    </div>
  );
}
