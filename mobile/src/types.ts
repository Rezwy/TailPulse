export type RadarMode = 'anomalies' | 'trending' | 'new';

export type HealthLabel = 'SOLID' | 'CAUTION' | 'HIGH_RISK';

export interface RadarItem {
  poolAddress: string;
  tokenAddress: string;
  symbol: string;
  name: string;
  logoUrl: string | null;
  dex: string;
  priceUsd: number;
  priceChangeH1: number;
  priceChangeH24: number;
  liquidityUsd: number;
  volumeH1Usd: number;
  volumeH24Usd: number;
  fdvUsd: number | null;
  anomalyRatio: number;
  poolCreatedAt: string | null;
  buysH1: number;
  sellsH1: number;
  buysH24: number;
  sellsH24: number;
  quickHealthScore: number;
  quickHealthLabel: HealthLabel;
}

export interface RadarResponse {
  updatedAt: string;
  mode: RadarMode;
  isMock: boolean;
  attribution: string;
  items: RadarItem[];
}

export interface HealthScoreBreakdown {
  liquidityFdv: number;
  buySellPressure: number;
  poolAge: number;
  authoritySafety: number;
}

export interface HealthScoreResult {
  total: number;
  label: HealthLabel;
  breakdown: HealthScoreBreakdown;
  warnings: string[];
}

export interface TokenRiskDetail {
  tokenAddress: string;
  poolAddress: string | null;
  symbol: string;
  name: string;
  logoUrl: string | null;
  decimals: number | null;
  dex: string;
  priceUsd: number;
  priceChangeH1: number;
  priceChangeH24: number;
  gtScore: number | null;
  holdersCount: number | null;
  mintAuthorityDisabled: boolean | null;
  freezeAuthorityDisabled: boolean | null;
  liquidityUsd: number;
  fdvUsd: number | null;
  volumeH1Usd: number;
  volumeH24Usd: number;
  poolCreatedAt: string | null;
  poolAgeHours: number | null;
  buysH24: number;
  sellsH24: number;
  anomalyRatio: number;
  healthScore: HealthScoreResult;
  isMock: boolean;
  disclaimer: string;
  attribution: string;
}

export interface SwapQuoteResponse {
  quoteResponse: Record<string, unknown>;
  outAmount: string;
  priceImpactPct: string;
  slippageBps: number;
}

export interface SwapTxResponse {
  swapTransaction: string;
  lastValidBlockHeight: number | null;
}

export interface WatchlistEntry {
  tokenAddress: string;
  symbol: string;
  name: string;
  logoUrl?: string | null;
  dex: string;
  addedAt: string;
  lastPriceUsd: number;
  minAnomalyRatioAlert: number;
  minPriceChangeH1Alert: number;
  alertsEnabled: boolean;
}
