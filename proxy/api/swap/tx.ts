import {
  corsOptionsResponse,
  errorResponse,
  jsonResponse,
  parseJsonBody,
} from '../../src/http.ts';
import type { SwapTxRequest } from '../../src/types.ts';

const BASE58_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

function getJupiterConfig(): { baseUrl: string; headers: Record<string, string> } {
  const apiKey = process.env.JUPITER_API_KEY?.trim();
  const baseUrl = apiKey ? 'https://api.jup.ag/swap/v1' : 'https://lite-api.jup.ag/swap/v1';
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    accept: 'application/json',
  };
  if (apiKey) headers['x-api-key'] = apiKey;
  return { baseUrl, headers };
}

export async function OPTIONS(): Promise<Response> {
  return corsOptionsResponse();
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = await parseJsonBody<SwapTxRequest>(request);
    if (!body) {
      return errorResponse('Invalid JSON body', 400);
    }

    const userPublicKey = body.userPublicKey?.trim() || '';
    if (!BASE58_RE.test(userPublicKey)) {
      return errorResponse('Invalid userPublicKey', 400);
    }

    if (!body.quoteResponse || typeof body.quoteResponse !== 'object') {
      return errorResponse('quoteResponse is required', 400);
    }

    const { baseUrl, headers } = getJupiterConfig();
    const res = await fetch(`${baseUrl}/swap`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        quoteResponse: body.quoteResponse,
        userPublicKey,
        wrapAndUnwrapSol: true,
        dynamicComputeUnitLimit: true,
        prioritizationFeeLamports: 'auto',
      }),
    });

    const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    if (!res.ok || !data || typeof data.swapTransaction !== 'string') {
      return errorResponse(
        'Jupiter swap transaction build failed',
        res.status >= 400 ? res.status : 502,
        data && 'error' in data ? String(data.error) : undefined,
      );
    }

    return jsonResponse({
      swapTransaction: data.swapTransaction,
      lastValidBlockHeight: data.lastValidBlockHeight ?? null,
    });
  } catch (err) {
    console.error('[api/swap/tx] failed:', err);
    return errorResponse(
      'Failed to build swap transaction',
      502,
      err instanceof Error ? err.message : 'Unknown error',
    );
  }
}
