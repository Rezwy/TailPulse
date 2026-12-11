import {
  CORS_HEADERS,
  corsOptionsResponse,
  errorResponse,
  parseJsonBody,
} from '../src/http.ts';

export type SolanaNetwork = 'mainnet' | 'devnet';

const ALLOWED_RPC_METHODS = new Set([
  'getBalance',
  'getLatestBlockhash',
  'sendTransaction',
  'getSignatureStatuses',
  'getTransaction',
  'getAccountInfo',
  'getMultipleAccounts',
  'getTokenAccountsByOwner',
  'simulateTransaction',
  'getSlot',
  'getBlockHeight',
  'getFeeForMessage',
]);

interface JsonRpcBody {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: unknown[];
}

export function resolveRpcEndpoint(network: SolanaNetwork): string {
  const heliusKey = process.env.HELIUS_API_KEY?.trim();
  if (heliusKey) {
    return network === 'devnet'
      ? `https://devnet.helius-rpc.com/?api-key=${heliusKey}`
      : `https://mainnet.helius-rpc.com/?api-key=${heliusKey}`;
  }

  return network === 'devnet'
    ? 'https://api.devnet.solana.com'
    : 'https://api.mainnet-beta.solana.com';
}

export function isRpcMethodAllowed(method: string, network: SolanaNetwork): boolean {
  if (ALLOWED_RPC_METHODS.has(method)) return true;
  if (network === 'devnet' && method === 'requestAirdrop') return true;
  return false;
}

export async function OPTIONS(): Promise<Response> {
  return corsOptionsResponse();
}

export async function POST(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const networkParam = url.searchParams.get('network');
    const network: SolanaNetwork = networkParam === 'devnet' ? 'devnet' : 'mainnet';

    const body = await parseJsonBody<JsonRpcBody>(request);
    if (!body || typeof body.method !== 'string') {
      return errorResponse('Invalid JSON-RPC payload', 400);
    }

    if (!isRpcMethodAllowed(body.method, network)) {
      return errorResponse(`RPC method "${body.method}" is not allowed`, 403);
    }

    const upstreamUrl = resolveRpcEndpoint(network);
    const upstreamRes = await fetch(upstreamUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: body.jsonrpc ?? '2.0',
        id: body.id ?? 1,
        method: body.method,
        params: Array.isArray(body.params) ? body.params : [],
      }),
    });

    const payloadText = await upstreamRes.text();
    return new Response(payloadText, {
      status: upstreamRes.status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        ...CORS_HEADERS,
      },
    });
  } catch (err) {
    console.error('[api/rpc] failed:', err);
    return errorResponse(
      'Solana RPC proxy error',
      502,
      err instanceof Error ? err.message : 'Unknown RPC error',
    );
  }
}
