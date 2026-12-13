import type { RadarItem, RadarMode, RadarResponse, TokenRiskDetail } from './types.js';
import { computeAnomalyRatio, computeHealthScore } from './scoring.js';
import { getMockRadarItems, getMockTokenDetail } from './mock-data.js';

const COINGECKO_BASE_URL = 'https://pro-api.coingecko.com/api/v3';
const ATTRIBUTION = 'Data by Coingecko API';
const DISCLAIMER =
  'Health score is computed by TailPulse from on-chain metrics; not financial advice or a CoinGecko rating.';

interface CgIncludedItem {
  id: string;
  type: string;
  attributes?: {
    address?: string;
    name?: string;
    symbol?: string;
    image_url?: string | null;
  };
}

interface CgPoolItem {
  id: string;
  type: string;
  attributes?: {
    address?: string;
    name?: string;
    base_token_price_usd?: string | number | null;
    fdv_usd?: string | number | null;
    market_cap_usd?: string | number | null;
    reserve_in_usd?: string | number | null;
    pool_created_at?: string | null;
    price_change_percentage?: {
      h1?: string | number | null;
      h24?: string | number | null;
    };
    transactions?: {
      h1?: { buys?: number; sells?: number };
      h24?: { buys?: number; sells?: number };
    };
    volume_usd?: {
      h1?: string | number | null;
      h24?: string | number | null;
    };
  };
  relationships?: {
    base_token?: { data?: { id?: string } };
    dex?: { data?: { id?: string } };
  };
}

interface CgPoolsPayload {
  data?: CgPoolItem[];
  included?: CgIncludedItem[];
}

interface CgTokenInfoPayload {
  data?: {
    attributes?: {
      address?: string;
      name?: string;
      symbol?: string;
      decimals?: number | string | null;
      image_url?: string | null;
      gt_score?: number | string | null;
      holders?: { count?: number | string | null } | null;
      mint_authority?: string | boolean | null;
      freeze_authority?: string | boolean | null;
    };
  };
}

function toNum(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function toNullableNum(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function stripNetworkPrefix(id?: string): string {
  if (!id) return '';
  return id.startsWith('solana_') ? id.slice('solana_'.length) : id;
}

function parseAuthorityDisabled(value: unknown): boolean | null {
  if (value === null || value === false) return true;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === '' || normalized === 'no' || normalized === 'none' || normalized === 'null') {
      return true;
    }
    return false;
  }
  if (value === true) return false;
  return null;
}

function hoursSince(isoDate: string | null): number | null {
  if (!isoDate) return null;
  const ts = Date.parse(isoDate);
  if (Number.isNaN(ts)) return null;
  return Math.max(0, Math.round((Date.now() - ts) / 3600_000));
}

async function fetchCoingecko<T>(path: string, apiKey: string): Promise<T> {
  const res = await fetch(`${COINGECKO_BASE_URL}${path}`, {
    headers: {
      accept: 'application/json',
      'x-cg-pro-api-key': apiKey,
    },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`CoinGecko API ${res.status}: ${text.slice(0, 180)}`);
  }

  return (await res.json()) as T;
}

function mapPoolsToRadarItems(payload: CgPoolsPayload, minLiquidityUsd: number): RadarItem[] {
  const includedMap = new Map<string, CgIncludedItem>();
  for (const item of payload.included ?? []) {
    includedMap.set(item.id, item);
  }

  const seenTokens = new Set<string>();
  const items: RadarItem[] = [];

  for (const pool of payload.data ?? []) {
    const attrs = pool.attributes;
    if (!attrs?.address) continue;

    const baseId = pool.relationships?.base_token?.data?.id ?? '';
    const tokenAddress = stripNetworkPrefix(baseId);
    if (!tokenAddress || seenTokens.has(tokenAddress)) continue;

    const liquidityUsd = toNum(attrs.reserve_in_usd, 0);
    if (liquidityUsd < minLiquidityUsd) continue;

    seenTokens.add(tokenAddress);

    const includedToken = includedMap.get(baseId);
    const dexId = pool.relationships?.dex?.data?.id ?? 'solana-dex';
    const rawPairSymbol = attrs.name?.split('/')[0]?.trim() || 'TOKEN';
    const symbol = includedToken?.attributes?.symbol || rawPairSymbol;
    const name = includedToken?.attributes?.name || symbol;
    const logoUrl = includedToken?.attributes?.image_url ?? null;

    const volumeH1Usd = toNum(attrs.volume_usd?.h1, 0);
    const volumeH24Usd = toNum(attrs.volume_usd?.h24, 0);
    const fdvUsd = toNullableNum(attrs.fdv_usd) ?? toNullableNum(attrs.market_cap_usd);
    const poolCreatedAt = attrs.pool_created_at ?? null;
    const buysH1 = toNum(attrs.transactions?.h1?.buys, 0);
    const sellsH1 = toNum(attrs.transactions?.h1?.sells, 0);
    const buysH24 = toNum(attrs.transactions?.h24?.buys, 0);
    const sellsH24 = toNum(attrs.transactions?.h24?.sells, 0);

    const quickScore = computeHealthScore({
      liquidityUsd,
      fdvUsd,
      buysCount: buysH24 || buysH1,
      sellsCount: sellsH24 || sellsH1,
      poolAgeHours: hoursSince(poolCreatedAt),
      mintAuthorityDisabled: null,
      freezeAuthorityDisabled: null,
    });

    items.push({
      poolAddress: attrs.address,
      tokenAddress,
      symbol,
      name,
      logoUrl,
      dex: dexId.replace(/^solana_/, ''),
      priceUsd: toNum(attrs.base_token_price_usd, 0),
      priceChangeH1: toNum(attrs.price_change_percentage?.h1, 0),
      priceChangeH24: toNum(attrs.price_change_percentage?.h24, 0),
      liquidityUsd,
      volumeH1Usd,
      volumeH24Usd,
      fdvUsd,
      anomalyRatio: computeAnomalyRatio(volumeH1Usd, liquidityUsd),
      poolCreatedAt,
      buysH1,
      sellsH1,
      buysH24,
      sellsH24,
      quickHealthScore: quickScore.total,
      quickHealthLabel: quickScore.label,
    });
  }

  return items;
}

export async function getRadarFeed(mode: RadarMode): Promise<RadarResponse> {
  const apiKey = process.env.COINGECKO_API_KEY?.trim();
  const allowMockFallback = process.env.USE_MOCK_FALLBACK !== 'false';

  if (!apiKey && allowMockFallback) {
    return {
      updatedAt: new Date().toISOString(),
      mode,
      isMock: true,
      attribution: ATTRIBUTION,
      items: getMockRadarItems(mode),
    };
  }

  if (!apiKey) {
    throw new Error('COINGECKO_API_KEY is missing');
  }

  if (mode === 'anomalies') {
    const [megaRes, trendRes] = await Promise.allSettled([
      fetchCoingecko<CgPoolsPayload>(
        '/onchain/pools/megafilter?networks=solana&checks=good_gt_score&sort=h24_tx_count_desc&include=base_token,dex',
        apiKey,
      ),
      fetchCoingecko<CgPoolsPayload>(
        '/onchain/networks/solana/trending_pools?include=base_token,dex',
        apiKey,
      ),
    ]);

    const combinedData = [
      ...(megaRes.status === 'fulfilled' ? megaRes.value.data ?? [] : []),
      ...(trendRes.status === 'fulfilled' ? trendRes.value.data ?? [] : []),
    ];
    const combinedIncluded = [
      ...(megaRes.status === 'fulfilled' ? megaRes.value.included ?? [] : []),
      ...(trendRes.status === 'fulfilled' ? trendRes.value.included ?? [] : []),
    ];

    if (combinedData.length === 0) {
      const firstErr =
        megaRes.status === 'rejected'
          ? megaRes.reason
          : trendRes.status === 'rejected'
            ? trendRes.reason
            : new Error('No Solana pools returned by CoinGecko');
      throw firstErr instanceof Error ? firstErr : new Error(String(firstErr));
    }

    const items = mapPoolsToRadarItems(
      { data: combinedData, included: combinedIncluded },
      5000,
    ).sort((a, b) => b.anomalyRatio - a.anomalyRatio);

    return {
      updatedAt: new Date().toISOString(),
      mode,
      isMock: false,
      attribution: ATTRIBUTION,
      items: items.slice(0, 30),
    };
  }

  const endpointByMode: Record<'trending' | 'new', { path: string; minLiq: number }> = {
    trending: {
      path: '/onchain/networks/solana/trending_pools?include=base_token,dex',
      minLiq: 5000,
    },
    new: {
      path: '/onchain/networks/solana/new_pools?include=base_token,dex',
      minLiq: 1000,
    },
  };

  const target = endpointByMode[mode];
  const payload = await fetchCoingecko<CgPoolsPayload>(target.path, apiKey);
  const items = mapPoolsToRadarItems(payload, target.minLiq);

  return {
    updatedAt: new Date().toISOString(),
    mode,
    isMock: false,
    attribution: ATTRIBUTION,
    items: items.slice(0, 30),
  };
}

export async function getTokenRiskDetail(tokenAddress: string): Promise<TokenRiskDetail> {
  const apiKey = process.env.COINGECKO_API_KEY?.trim();
  const useMock = !apiKey && process.env.USE_MOCK_FALLBACK !== 'false';

  if (!apiKey && useMock) {
    return getMockTokenDetail(tokenAddress);
  }

  if (!apiKey) {
    throw new Error('COINGECKO_API_KEY is missing');
  }

  const [infoRes, poolsRes] = await Promise.allSettled([
    fetchCoingecko<CgTokenInfoPayload>(
      `/onchain/networks/solana/tokens/${encodeURIComponent(tokenAddress)}/info`,
      apiKey,
    ),
    fetchCoingecko<CgPoolsPayload>(
      `/onchain/networks/solana/tokens/${encodeURIComponent(tokenAddress)}/pools?include=base_token,dex&sort=h24_volume_usd_desc`,
      apiKey,
    ),
  ]);

  const infoAttrs =
    infoRes.status === 'fulfilled' ? infoRes.value.data?.attributes : undefined;
  const topPool =
    poolsRes.status === 'fulfilled' ? poolsRes.value.data?.[0] : undefined;

  if (!infoAttrs && !topPool) {
    throw new Error('Token not found on CoinGecko Solana Onchain API');
  }

  const poolAttrs = topPool?.attributes;
  const liquidityUsd = toNum(poolAttrs?.reserve_in_usd, 0);
  const fdvUsd =
    toNullableNum(poolAttrs?.fdv_usd) ?? toNullableNum(poolAttrs?.market_cap_usd);
  const volumeH1Usd = toNum(poolAttrs?.volume_usd?.h1, 0);
  const volumeH24Usd = toNum(poolAttrs?.volume_usd?.h24, 0);
  const poolCreatedAt = poolAttrs?.pool_created_at ?? null;
  const poolAgeHours = hoursSince(poolCreatedAt);
  const buysH24 = toNum(poolAttrs?.transactions?.h24?.buys, 0);
  const sellsH24 = toNum(poolAttrs?.transactions?.h24?.sells, 0);
  const mintAuthorityDisabled = parseAuthorityDisabled(infoAttrs?.mint_authority);
  const freezeAuthorityDisabled = parseAuthorityDisabled(infoAttrs?.freeze_authority);

  const healthScore = computeHealthScore({
    liquidityUsd,
    fdvUsd,
    buysCount: buysH24,
    sellsCount: sellsH24,
    poolAgeHours,
    mintAuthorityDisabled,
    freezeAuthorityDisabled,
  });

  const fallbackSymbol = poolAttrs?.name?.split('/')[0]?.trim() || 'TOKEN';
  const dex = (topPool?.relationships?.dex?.data?.id ?? 'solana-dex').replace(/^solana_/, '');

  return {
    tokenAddress,
    poolAddress: poolAttrs?.address ?? null,
    symbol: infoAttrs?.symbol || fallbackSymbol,
    name: infoAttrs?.name || infoAttrs?.symbol || fallbackSymbol,
    logoUrl: infoAttrs?.image_url ?? null,
    decimals: toNullableNum(infoAttrs?.decimals),
    dex,
    priceUsd: toNum(poolAttrs?.base_token_price_usd, 0),
    priceChangeH1: toNum(poolAttrs?.price_change_percentage?.h1, 0),
    priceChangeH24: toNum(poolAttrs?.price_change_percentage?.h24, 0),
    gtScore: toNullableNum(infoAttrs?.gt_score),
    holdersCount: toNullableNum(infoAttrs?.holders?.count),
    mintAuthorityDisabled,
    freezeAuthorityDisabled,
    liquidityUsd,
    fdvUsd,
    volumeH1Usd,
    volumeH24Usd,
    poolCreatedAt,
    poolAgeHours,
    buysH24,
    sellsH24,
    anomalyRatio: computeAnomalyRatio(volumeH1Usd, liquidityUsd),
    healthScore,
    isMock: false,
    disclaimer: DISCLAIMER,
    attribution: ATTRIBUTION,
  };
}
