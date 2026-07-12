// Handles both decimal (0.67) and percentage (67) forms from LLM output

export function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1e12) return `${sign}$${(abs / 1e12).toFixed(2)}T`;
  if (abs >= 1e9)  return `${sign}$${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6)  return `${sign}$${(abs / 1e6).toFixed(2)}M`;
  if (abs >= 1e3)  return `${sign}$${(abs / 1e3).toFixed(1)}K`;
  return `${sign}$${abs.toFixed(2)}`;
}

export function formatPct(value: number | null | undefined, decimals = 1): string {
  if (value === null || value === undefined) return '—';
  return `${(value * 100).toFixed(decimals)}%`;
}

export function formatOwnershipPct(value: number | null | undefined, decimals = 1): string {
  if (value === null || value === undefined) return '—';
  let pct: number;
  if (value > 0 && value <= 1) {
    pct = value * 100; // decimal form: 0.67 → 67
  } else {
    pct = value; // already a percentage
  }
  if (pct > 100) pct = 100;
  if (pct < 0)   pct = 0;
  return `${pct.toFixed(decimals)}%`;
}

export function formatRatio(value: number | null | undefined, suffix = 'x', decimals = 2): string {
  if (value === null || value === undefined) return '—';
  return `${value.toFixed(decimals)}${suffix}`;
}

export function formatDate(
  value: string | number | null | undefined,
  options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric' }
): string {
  if (value === null || value === undefined || value === '') return 'Date unavailable';

  // Unix timestamp — support both ms and s
  if (typeof value === 'number') {
    const d = new Date(value > 1e10 ? value : value * 1000);
    return isNaN(d.getTime()) ? 'Date unavailable' : d.toLocaleDateString('en-US', options);
  }

  const direct = new Date(value);
  if (!isNaN(direct.getTime())) {
    return direct.toLocaleDateString('en-US', options);
  }

  // Handle YYYYMMDD strings
  const yyyymmdd = /^(\d{4})(\d{2})(\d{2})$/.exec(value);
  if (yyyymmdd) {
    const d = new Date(`${yyyymmdd[1]}-${yyyymmdd[2]}-${yyyymmdd[3]}`);
    if (!isNaN(d.getTime())) return d.toLocaleDateString('en-US', options);
  }

  return 'Date unavailable';
}

export function formatNumber(value: number | null | undefined, decimals = 2): string {
  if (value === null || value === undefined) return '—';
  return value.toFixed(decimals);
}

export function formatScore(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  return `${Math.round(value)}/100`;
}
