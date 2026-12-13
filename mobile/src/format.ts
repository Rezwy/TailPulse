export function formatUsd(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(2)}B`;
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(1)}K`;
  if (value >= 1) return `$${value.toFixed(2)}`;
  if (value >= 0.001) return `$${value.toFixed(4)}`;
  if (value >= 0.00001) return `$${value.toFixed(6)}`;
  if (value >= 0.000001) return `$${value.toFixed(7)}`;
  if (value > 0) return `$${value.toExponential(2)}`;
  return '$0.00';
}

export function formatPct(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '0.0%';
  const prefix = value > 0 ? '+' : '';
  return `${prefix}${value.toFixed(1)}%`;
}

export function formatAgeHours(hours: number | null): string {
  if (hours === null || !Number.isFinite(hours)) return 'Unknown';
  if (hours < 1) return '<1h';
  if (hours < 24) return `${Math.round(hours)}h`;
  return `${Math.floor(hours / 24)}d`;
}

export function shortAddress(addr: string, chars = 4): string {
  if (addr.length <= chars * 2 + 2) return addr;
  return `${addr.slice(0, chars)}…${addr.slice(-chars)}`;
}

export function formatTokenAmount(
  rawAmount: string,
  decimals: number | null | undefined,
): { display: string; numeric: number | null } {
  const raw = Number(rawAmount);
  if (!Number.isFinite(raw) || raw < 0) {
    return { display: '—', numeric: null };
  }
  if (decimals === null || decimals === undefined || !Number.isFinite(decimals)) {
    return { display: `${raw.toLocaleString()} base units`, numeric: null };
  }
  const scaled = raw / Math.pow(10, decimals);
  if (scaled >= 1_000_000) return { display: `${(scaled / 1_000_000).toFixed(2)}M`, numeric: scaled };
  if (scaled >= 1_000) return { display: `${(scaled / 1_000).toFixed(2)}K`, numeric: scaled };
  if (scaled >= 1) return { display: scaled.toFixed(2), numeric: scaled };
  if (scaled > 0) return { display: scaled.toPrecision(4), numeric: scaled };
  return { display: '0', numeric: 0 };
}
