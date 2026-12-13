import AsyncStorage from '@react-native-async-storage/async-storage';
import type { RadarItem, WatchlistEntry } from './types';

const WATCHLIST_KEY = 'tailpulse.watchlist.v1';

export async function loadWatchlist(): Promise<WatchlistEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(WATCHLIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as WatchlistEntry[]) : [];
  } catch {
    return [];
  }
}

export async function saveWatchlist(entries: WatchlistEntry[]): Promise<void> {
  await AsyncStorage.setItem(WATCHLIST_KEY, JSON.stringify(entries));
}

export async function toggleWatchlistItem(item: {
  tokenAddress: string;
  symbol: string;
  name: string;
  logoUrl?: string | null;
  dex: string;
  priceUsd: number;
}): Promise<{ entries: WatchlistEntry[]; added: boolean }> {
  const current = await loadWatchlist();
  const exists = current.some((e) => e.tokenAddress === item.tokenAddress);

  if (exists) {
    const next = current.filter((e) => e.tokenAddress !== item.tokenAddress);
    await saveWatchlist(next);
    return { entries: next, added: false };
  }

  const entry: WatchlistEntry = {
    tokenAddress: item.tokenAddress,
    symbol: item.symbol,
    name: item.name,
    logoUrl: item.logoUrl ?? null,
    dex: item.dex,
    addedAt: new Date().toISOString(),
    lastPriceUsd: item.priceUsd,
    minAnomalyRatioAlert: 2.0,
    minPriceChangeH1Alert: 20,
    alertsEnabled: true,
  };

  const next = [entry, ...current];
  await saveWatchlist(next);
  return { entries: next, added: true };
}

export async function syncWatchlistLogos(
  entries: WatchlistEntry[],
  radarItems: RadarItem[],
): Promise<WatchlistEntry[]> {
  const byToken = new Map(radarItems.map((r) => [r.tokenAddress, r]));
  let changed = false;
  const next = entries.map((entry) => {
    const match = byToken.get(entry.tokenAddress);
    if (match && !entry.logoUrl && match.logoUrl) {
      changed = true;
      return { ...entry, logoUrl: match.logoUrl };
    }
    return entry;
  });
  if (changed) {
    await saveWatchlist(next);
  }
  return next;
}

export async function updateWatchlistAlert(
  tokenAddress: string,
  patch: Partial<Pick<WatchlistEntry, 'alertsEnabled' | 'minAnomalyRatioAlert' | 'minPriceChangeH1Alert'>>,
): Promise<WatchlistEntry[]> {
  const current = await loadWatchlist();
  const next = current.map((e) =>
    e.tokenAddress === tokenAddress ? { ...e, ...patch } : e,
  );
  await saveWatchlist(next);
  return next;
}

export function findTriggeredAlerts(
  entries: WatchlistEntry[],
  radarItems: RadarItem[],
): { entry: WatchlistEntry; item: RadarItem; reason: string }[] {
  const byToken = new Map(radarItems.map((i) => [i.tokenAddress, i]));
  const hits: { entry: WatchlistEntry; item: RadarItem; reason: string }[] = [];

  for (const entry of entries) {
    if (!entry.alertsEnabled) continue;
    const item = byToken.get(entry.tokenAddress);
    if (!item) continue;

    if (item.anomalyRatio >= entry.minAnomalyRatioAlert) {
      hits.push({
        entry,
        item,
        reason: `Vol/Liq reached ${item.anomalyRatio.toFixed(1)}x (>= ${entry.minAnomalyRatioAlert}x)`,
      });
    } else if (item.priceChangeH1 >= entry.minPriceChangeH1Alert) {
      hits.push({
        entry,
        item,
        reason: `1h move +${item.priceChangeH1.toFixed(1)}% (>= +${entry.minPriceChangeH1Alert}%)`,
      });
    }
  }

  return hits;
}
