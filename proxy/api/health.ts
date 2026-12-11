import { corsOptionsResponse, jsonResponse } from '../src/http.ts';

export async function OPTIONS(): Promise<Response> {
  return corsOptionsResponse();
}

export async function GET(): Promise<Response> {
  const coingeckoConfigured = Boolean(process.env.COINGECKO_API_KEY?.trim());
  const heliusConfigured = Boolean(process.env.HELIUS_API_KEY?.trim());
  const jupiterKeyConfigured = Boolean(process.env.JUPITER_API_KEY?.trim());

  return jsonResponse({
    ok: true,
    service: 'tailpulse-proxy',
    coingeckoConfigured,
    heliusConfigured,
    jupiterMode: jupiterKeyConfigured ? 'api.jup.ag' : 'lite-api.jup.ag',
    mockFallbackEnabled: process.env.USE_MOCK_FALLBACK !== 'false',
    timestamp: new Date().toISOString(),
  });
}
