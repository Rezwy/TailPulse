import type { RadarItem, RadarMode, TokenRiskDetail } from './types.js';
import { computeAnomalyRatio, computeHealthScore } from './scoring.js';

interface SeedPool {
  poolAddress: string;
  tokenAddress: string;
  symbol: string;
  name: string;
  dex: string;
  priceUsd: number;
  priceChangeH1: number;
  priceChangeH24: number;
  liquidityUsd: number;
  volumeH1Usd: number;
  volumeH24Usd: number;
  fdvUsd: number;
  hoursAgo: number;
  buysH1: number;
  sellsH1: number;
  buysH24: number;
  sellsH24: number;
  gtScore: number;
  holdersCount: number;
  mintAuthorityDisabled: boolean;
  freezeAuthorityDisabled: boolean;
}

const MOCK_SEEDS: SeedPool[] = [
  {
    poolAddress: '58oQChx4yWmvKdwLLZzBi4ChoCc2fqCUWBkwMihLYQo2',
    tokenAddress: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm',
    symbol: 'WIF',
    name: 'dogwifhat (Mock)',
    dex: 'raydium',
    priceUsd: 1.84,
    priceChangeH1: 14.2,
    priceChangeH24: 29.8,
    liquidityUsd: 4200000,
    volumeH1Usd: 6850000,
    volumeH24Usd: 49200000,
    fdvUsd: 18400000,
    hoursAgo: 24 * 120,
    buysH1: 1420,
    sellsH1: 890,
    buysH24: 18400,
    sellsH24: 13200,
    gtScore: 88,
    holdersCount: 184200,
    mintAuthorityDisabled: true,
    freezeAuthorityDisabled: true,
  },
  {
    poolAddress: '7qbRF6YsyGuLUVs6Y1q64bdVrfe4ZcUUz1JRdoVNUJnm',
    tokenAddress: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
    symbol: 'BONK',
    name: 'Bonk (Mock)',
    dex: 'orca',
    priceUsd: 0.0000284,
    priceChangeH1: 9.7,
    priceChangeH24: 22.1,
    liquidityUsd: 3150000,
    volumeH1Usd: 3890000,
    volumeH24Usd: 28100000,
    fdvUsd: 21000000,
    hoursAgo: 24 * 365,
    buysH1: 980,
    sellsH1: 640,
    buysH24: 14900,
    sellsH24: 11200,
    gtScore: 91,
    holdersCount: 742000,
    mintAuthorityDisabled: true,
    freezeAuthorityDisabled: true,
  },
  {
    poolAddress: '9W959DqEETiGZocYWCQPaJ6sBmUzgfxXfqGeTEdp3aQP',
    tokenAddress: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
    symbol: 'JUP',
    name: 'Jupiter (Mock)',
    dex: 'meteora',
    priceUsd: 0.94,
    priceChangeH1: 6.4,
    priceChangeH24: 11.8,
    liquidityUsd: 5400000,
    volumeH1Usd: 4320000,
    volumeH24Usd: 31200000,
    fdvUsd: 32000000,
    hoursAgo: 24 * 180,
    buysH1: 870,
    sellsH1: 540,
    buysH24: 11200,
    sellsH24: 8100,
    gtScore: 94,
    holdersCount: 512000,
    mintAuthorityDisabled: true,
    freezeAuthorityDisabled: true,
  },
  {
    poolAddress: '2QdhepnKRTLjjSqPL1PtKNwqrUkoLee5Gqs8bvZhRdMv',
    tokenAddress: 'HeLp6NuQkmYB4pYWo2zYs22mESHXPQYzXbB8n4V98jwC',
    symbol: 'AI16Z',
    name: 'ai16z (Mock)',
    dex: 'raydium',
    priceUsd: 0.412,
    priceChangeH1: 31.8,
    priceChangeH24: 67.5,
    liquidityUsd: 195000,
    volumeH1Usd: 492000,
    volumeH24Usd: 2840000,
    fdvUsd: 1650000,
    hoursAgo: 36,
    buysH1: 645,
    sellsH1: 310,
    buysH24: 5200,
    sellsH24: 3100,
    gtScore: 73,
    holdersCount: 14800,
    mintAuthorityDisabled: true,
    freezeAuthorityDisabled: true,
  },
  {
    poolAddress: '8sLbNZoA1cfnvMJLPfp98ZLAnFSYCFApfJKMbiXNLwxj',
    tokenAddress: '9BB6NFEcjBCtnNLFko2FqVQBq8HHM13kCyYcdQbgpump',
    symbol: 'FART',
    name: 'Long Tail Micro (Mock)',
    dex: 'pumpswap',
    priceUsd: 0.0182,
    priceChangeH1: 74.5,
    priceChangeH24: 185.0,
    liquidityUsd: 48000,
    volumeH1Usd: 196000,
    volumeH24Usd: 820000,
    fdvUsd: 980000,
    hoursAgo: 7,
    buysH1: 492,
    sellsH1: 215,
    buysH24: 2840,
    sellsH24: 1620,
    gtScore: 54,
    holdersCount: 2340,
    mintAuthorityDisabled: true,
    freezeAuthorityDisabled: false,
  },
  {
    poolAddress: '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R',
    tokenAddress: '7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr',
    symbol: 'POPCAT',
    name: 'Popcat (Mock)',
    dex: 'raydium',
    priceUsd: 0.56,
    priceChangeH1: -4.2,
    priceChangeH24: 8.1,
    liquidityUsd: 980000,
    volumeH1Usd: 620000,
    volumeH24Usd: 5400000,
    fdvUsd: 5800000,
    hoursAgo: 24 * 90,
    buysH1: 310,
    sellsH1: 380,
    buysH24: 4100,
    sellsH24: 4400,
    gtScore: 86,
    holdersCount: 89400,
    mintAuthorityDisabled: true,
    freezeAuthorityDisabled: true,
  },
];

function toRadarItem(seed: SeedPool): RadarItem {
  const createdAt = new Date(Date.now() - seed.hoursAgo * 3600_000).toISOString();
  const anomalyRatio = computeAnomalyRatio(seed.volumeH1Usd, seed.liquidityUsd);
  const score = computeHealthScore({
    liquidityUsd: seed.liquidityUsd,
    fdvUsd: seed.fdvUsd,
    buysCount: seed.buysH24,
    sellsCount: seed.sellsH24,
    poolAgeHours: seed.hoursAgo,
    mintAuthorityDisabled: seed.mintAuthorityDisabled,
    freezeAuthorityDisabled: seed.freezeAuthorityDisabled,
  });

  return {
    poolAddress: seed.poolAddress,
    tokenAddress: seed.tokenAddress,
    symbol: seed.symbol,
    name: seed.name,
    logoUrl: null,
    dex: seed.dex,
    priceUsd: seed.priceUsd,
    priceChangeH1: seed.priceChangeH1,
    priceChangeH24: seed.priceChangeH24,
    liquidityUsd: seed.liquidityUsd,
    volumeH1Usd: seed.volumeH1Usd,
    volumeH24Usd: seed.volumeH24Usd,
    fdvUsd: seed.fdvUsd,
    anomalyRatio,
    poolCreatedAt: createdAt,
    buysH1: seed.buysH1,
    sellsH1: seed.sellsH1,
    buysH24: seed.buysH24,
    sellsH24: seed.sellsH24,
    quickHealthScore: score.total,
    quickHealthLabel: score.label,
  };
}

export function getMockRadarItems(mode: RadarMode): RadarItem[] {
  const items = MOCK_SEEDS.map(toRadarItem);
  if (mode === 'new') {
    return items.sort(
      (a, b) =>
        new Date(b.poolCreatedAt ?? 0).getTime() - new Date(a.poolCreatedAt ?? 0).getTime(),
    );
  }
  if (mode === 'trending') {
    return items.sort((a, b) => b.volumeH24Usd - a.volumeH24Usd);
  }
  return items.sort((a, b) => b.anomalyRatio - a.anomalyRatio);
}

export function getMockTokenDetail(tokenAddress: string): TokenRiskDetail {
  const seed =
    MOCK_SEEDS.find((s) => s.tokenAddress === tokenAddress) ?? {
      ...MOCK_SEEDS[4],
      tokenAddress,
    };

  const poolCreatedAt = new Date(Date.now() - seed.hoursAgo * 3600_000).toISOString();
  const healthScore = computeHealthScore({
    liquidityUsd: seed.liquidityUsd,
    fdvUsd: seed.fdvUsd,
    buysCount: seed.buysH24,
    sellsCount: seed.sellsH24,
    poolAgeHours: seed.hoursAgo,
    mintAuthorityDisabled: seed.mintAuthorityDisabled,
    freezeAuthorityDisabled: seed.freezeAuthorityDisabled,
  });

  return {
    tokenAddress: seed.tokenAddress,
    poolAddress: seed.poolAddress,
    symbol: seed.symbol,
    name: seed.name,
    logoUrl: null,
    decimals: 6,
    dex: seed.dex,
    priceUsd: seed.priceUsd,
    priceChangeH1: seed.priceChangeH1,
    priceChangeH24: seed.priceChangeH24,
    gtScore: seed.gtScore,
    holdersCount: seed.holdersCount,
    mintAuthorityDisabled: seed.mintAuthorityDisabled,
    freezeAuthorityDisabled: seed.freezeAuthorityDisabled,
    liquidityUsd: seed.liquidityUsd,
    fdvUsd: seed.fdvUsd,
    volumeH1Usd: seed.volumeH1Usd,
    volumeH24Usd: seed.volumeH24Usd,
    poolCreatedAt,
    poolAgeHours: seed.hoursAgo,
    buysH24: seed.buysH24,
    sellsH24: seed.sellsH24,
    anomalyRatio: computeAnomalyRatio(seed.volumeH1Usd, seed.liquidityUsd),
    healthScore,
    isMock: true,
    disclaimer:
      'Health score is computed by TailPulse from on-chain metrics; not financial advice or a CoinGecko rating.',
    attribution: 'Data by Coingecko API',
  };
}
