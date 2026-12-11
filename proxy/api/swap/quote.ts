import {
  corsOptionsResponse,
  errorResponse,
  jsonResponse,
  parseJsonBody,
} from '../../src/http.ts';
import type { SwapQuoteRequest } from '../../src/types.ts';

const WSOL_MINT = 'So11111111111111111111111111111111111111112';
const BASE58_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

function getJupiterConfig(): { baseUrl: string; headers: Record<string, string> } {
  const apiKey = process.env.JUPITER_API_KEY?.trim();
  const baseUrl = apiKey ? 'https://api.jup.ag/swap/v1' : 'https://lite-api.jup.ag/swap/v1';
  const headers: Record<string, string> = { accept: 'application/json' };
  if (apiKey) headers['x-api-key'] = apiKey;
  return { baseUrl, headers };
}

export async function OPTIONS(): Promise<Response> {
  return corsOptionsResponse();
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = await parseJsonBody<SwapQuoteRequest>(request);
    if (!body) {
      return errorResponse('Invalid JSON body', 400);
    }

    const inputMint = body.inputMint?.trim() || WSOL_MINT;
    const outputMint = body.outputMint?.trim() || '';
    const amountLamports = String(body.amountLamports ?? '').trim();
    const rawSlippage = Number(body.slippageBps ?? 150);
    const slippageBps = Number.isFinite(rawSlippage)
      ? Math.max(10, Math.min(2500, Math.round(rawSlippage)))
      : 150;

    if (!BASE58_RE.test(inputMint) || !BASE58_RE.test(outputMint)) {
      return errorResponse('Invalid inputMint or outputMint', 400);
    }

    if (!/^\d+$/.test(amountLamports) || BigInt(amountLamports) <= 0n) {
      return errorResponse('amountLamports must be a positive integer string', 400);
    }

    const { baseUrl, headers } = getJupiterConfig();
    const params = new URLSearchParams({
      inputMint,
      outputMint,
      amount: amountLamports,
      slippageBps: String(slippageBps),
    });

    const res = await fetch(`${baseUrl}/quote?${params.toString()}`, { headers });
    const data = await res.json().catch(() => null);

    if (!res.ok || !data) {
      return errorResponse(
        'Jupiter quote request failed',
        res.status >= 400 ? res.status : 502,
        typeof data === 'object' && data && 'error' in data ? String(data.error) : undefined,
      );
    }

    return jsonResponse({
      quoteResponse: data,
      outAmount: String((data as Record<string, unknown>).outAmount ?? '0'),
      priceImpactPct: String((data as Record<string, unknown>).priceImpactPct ?? '0'),
      slippageBps,
    });
  } catch (err) {
    console.error('[api/swap/quote] failed:', err);
    return errorResponse(
      'Failed to fetch Jupiter swap quote',
      502,
      err instanceof Error ? err.message : 'Unknown error',
    );
  }
}
