import { Platform } from 'react-native';
import type {
  RadarMode,
  RadarResponse,
  SwapQuoteResponse,
  SwapTxResponse,
  TokenRiskDetail,
} from './types';

export function getProxyBaseUrl(): string {
  const raw = process.env.EXPO_PUBLIC_PROXY_URL?.trim();
  if (!raw) {
    return Platform.OS === 'web'
      ? 'http://localhost:3001'
      : 'https://tailpulse-proxy.vercel.app';
  }
  return raw.replace(/\/+$/, '');
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${getProxyBaseUrl()}${path}`;
  const res = await fetch(url, {
    ...init,
    headers: {
      accept: 'application/json',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers ?? {}),
    },
  });

  const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  if (!res.ok) {
    const msg =
      (data && (typeof data.details === 'string' ? data.details : data.error)) ||
      `HTTP ${res.status}`;
    throw new Error(String(msg));
  }

  return data as T;
}

export function fetchRadar(mode: RadarMode): Promise<RadarResponse> {
  return requestJson<RadarResponse>(`/api/radar?mode=${encodeURIComponent(mode)}`);
}

export function fetchTokenDetail(address: string): Promise<TokenRiskDetail> {
  return requestJson<TokenRiskDetail>(`/api/token/${encodeURIComponent(address)}`);
}

export function fetchSwapQuote(params: {
  outputMint: string;
  amountLamports: string;
  slippageBps?: number;
}): Promise<SwapQuoteResponse> {
  return requestJson<SwapQuoteResponse>('/api/swap/quote', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export function fetchSwapTransaction(params: {
  quoteResponse: Record<string, unknown>;
  userPublicKey: string;
}): Promise<SwapTxResponse> {
  return requestJson<SwapTxResponse>('/api/swap/tx', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}
