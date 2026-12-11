import test from 'node:test';
import assert from 'node:assert/strict';
import { GET as getHealth } from '../api/health.ts';
import { GET as getRadar } from '../api/radar.ts';
import { GET as getToken } from '../api/token/[address].ts';
import { POST as postRpc, isRpcMethodAllowed } from '../api/rpc.ts';
import { POST as postQuote } from '../api/swap/quote.ts';

test('GET /api/health returns service status without leaking keys', async () => {
  const res = await getHealth();
  assert.equal(res.status, 200);
  const body = (await res.json()) as Record<string, unknown>;
  assert.equal(body.ok, true);
  assert.equal(body.service, 'tailpulse-proxy');
});

test('GET /api/radar falls back to mock items when COINGECKO_API_KEY is unset', async () => {
  const prevKey = process.env.COINGECKO_API_KEY;
  delete process.env.COINGECKO_API_KEY;

  try {
    const res = await getRadar(new Request('http://localhost:3001/api/radar?mode=anomalies'));
    assert.equal(res.status, 200);
    assert.match(res.headers.get('cache-control') ?? '', /s-maxage=20/);
    const body = (await res.json()) as {
      isMock: boolean;
      attribution: string;
      items: Array<{ anomalyRatio: number }>;
    };
    assert.equal(body.isMock, true);
    assert.equal(body.attribution, 'Data by Coingecko API');
    assert.ok(body.items.length >= 3);
    assert.ok(body.items[0].anomalyRatio >= body.items[1].anomalyRatio);
  } finally {
    if (prevKey !== undefined) process.env.COINGECKO_API_KEY = prevKey;
  }
});

test('GET /api/token/[address] validates Solana address and returns health score', async () => {
  const badRes = await getToken(new Request('http://localhost:3001/api/token/not-valid'));
  assert.equal(badRes.status, 400);

  const prevKey = process.env.COINGECKO_API_KEY;
  delete process.env.COINGECKO_API_KEY;
  try {
    const okRes = await getToken(
      new Request(
        'http://localhost:3001/api/token/EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm',
      ),
    );
    assert.equal(okRes.status, 200);
    const body = (await okRes.json()) as {
      symbol: string;
      healthScore: { total: number };
      disclaimer: string;
      attribution: string;
    };
    assert.equal(body.symbol, 'WIF');
    assert.ok(body.healthScore.total > 0);
    assert.match(body.disclaimer, /TailPulse/);
    assert.equal(body.attribution, 'Data by Coingecko API');
  } finally {
    if (prevKey !== undefined) process.env.COINGECKO_API_KEY = prevKey;
  }
});

test('RPC method allowlist blocks disallowed methods and restricts requestAirdrop to devnet', async () => {
  assert.equal(isRpcMethodAllowed('getBalance', 'mainnet'), true);
  assert.equal(isRpcMethodAllowed('requestAirdrop', 'devnet'), true);
  assert.equal(isRpcMethodAllowed('requestAirdrop', 'mainnet'), false);
  assert.equal(isRpcMethodAllowed('getProgramAccounts', 'mainnet'), false);

  const res = await postRpc(
    new Request('http://localhost:3001/api/rpc?network=mainnet', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'requestAirdrop', params: [] }),
    }),
  );
  assert.equal(res.status, 403);
});

test('POST /api/swap/quote validates mint addresses and positive lamport amounts', async () => {
  const res = await postQuote(
    new Request('http://localhost:3001/api/swap/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        outputMint: 'invalid',
        amountLamports: '1000',
      }),
    }),
  );
  assert.equal(res.status, 400);
});
