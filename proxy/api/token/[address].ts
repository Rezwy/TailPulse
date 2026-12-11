import { getTokenRiskDetail } from '../../src/coingecko.ts';
import {
  EDGE_CACHE_HEADER,
  corsOptionsResponse,
  errorResponse,
  jsonResponse,
} from '../../src/http.ts';

const BASE58_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export async function OPTIONS(): Promise<Response> {
  return corsOptionsResponse();
}

export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const segments = url.pathname.split('/').filter(Boolean);
    const address = url.searchParams.get('address') ?? segments[segments.length - 1] ?? '';

    if (!BASE58_RE.test(address)) {
      return errorResponse('Invalid Solana token mint address', 400);
    }

    const detail = await getTokenRiskDetail(address);
    return jsonResponse(detail, 200, {
      'Cache-Control': EDGE_CACHE_HEADER,
    });
  } catch (err) {
    console.error('[api/token] failed:', err);
    return errorResponse(
      'Failed to load token risk detail',
      502,
      err instanceof Error ? err.message : 'Unknown upstream error',
    );
  }
}
