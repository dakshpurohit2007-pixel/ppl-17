export function formatINR(amount, compact = false) {
  const num = Number(amount || 0);
  if (compact) {
    if (num >= 10000000) {
      return `₹${(num / 10000000).toFixed(2).replace(/\.00$/, '')} Cr`;
    }
    if (num >= 100000) {
      return `₹${(num / 100000).toFixed(2).replace(/\.00$/, '')} L`;
    }
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function calculateAge(dob) {
  if (!dob) return '-';
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return '-';
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return (
    date.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }) + ' IST'
  );
}

/**
 * Convert an ISO timestamp (from Supabase timestamptz) into a
 * "YYYY-MM-DDTHH:mm" string in Asia/Kolkata (IST) for <input type="datetime-local">.
 */
export function isoToIstDateTimeLocal(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';

  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const hour = map.hour === '24' ? '00' : map.hour;
  return `${map.year}-${map.month}-${map.day}T${hour}:${map.minute}`;
}

/**
 * Convert a "YYYY-MM-DDTHH:mm" value entered in Asia/Kolkata (IST)
 * into a standard UTC ISO-8601 string for Supabase timestamptz storage.
 */
export function istDateTimeLocalToIso(localValue) {
  if (!localValue) return null;
  const normalized = localValue.length === 16 ? `${localValue}:00` : localValue;
  const date = new Date(`${normalized}+05:30`);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

/**
 * Calculate a team's real-time Max Bid and remaining squad slot metrics.
 * Max Bid = Remaining Purse - (max(0, Remaining Mandatory Slots - 1) * Min Base Price)
 * If squadCount >= maxSquadSize, Max Bid = 0 and isSquadFull = true.
 */
export function calculateTeamBidMetrics({
  remainingPurse = 0,
  squadCount = 0,
  minSquadSize = 11,
  maxSquadSize = 15,
  minBasePrice = 2000,
}) {
  const minSquad = Number(minSquadSize) > 0 ? Number(minSquadSize) : 11;
  const maxSquad = Number(maxSquadSize) > 0 ? Math.max(minSquad, Number(maxSquadSize)) : 15;
  const basePrice = Number(minBasePrice) > 0 ? Number(minBasePrice) : 2000;
  const purse = Math.max(0, Number(remainingPurse || 0));
  const count = Math.max(0, Number(squadCount || 0));

  const isSquadFull = count >= maxSquad;
  const slotsLeft = Math.max(0, maxSquad - count);
  const remainingMandatorySlots = Math.max(0, minSquad - count);
  const reservedPurse = Math.max(0, remainingMandatorySlots - 1) * basePrice;
  const maxBid = isSquadFull ? 0 : Math.max(0, purse - reservedPurse);

  return {
    squadCount: count,
    minSquadSize: minSquad,
    maxSquadSize: maxSquad,
    minBasePrice: basePrice,
    slotsLeft,
    remainingMandatorySlots,
    reservedPurse,
    maxBid,
    isSquadFull,
  };
}

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getRoleCounts(squadItems = []) {
  const counts = {
    Batsman: 0,
    Bowler: 0,
    'All-rounder': 0,
    Wicketkeeper: 0,
  };
  for (const item of squadItems) {
    const role = item?.player?.playing_role || item?.playing_role;
    if (role && Object.prototype.hasOwnProperty.call(counts, role)) {
      counts[role] += 1;
    }
  }
  return counts;
}
