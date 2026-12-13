import http from 'node:http';
import * as healthHandler from '../api/health.js';
import * as radarHandler from '../api/radar.js';
import * as tokenHandler from '../api/token/[address].js';
import * as quoteHandler from '../api/swap/quote.js';
import * as txHandler from '../api/swap/tx.js';
import * as rpcHandler from '../api/rpc.js';
import { errorResponse } from './http.js';

type RouteModule = {
  GET?: (req: Request) => Promise<Response>;
  POST?: (req: Request) => Promise<Response>;
  OPTIONS?: (req: Request) => Promise<Response>;
};

const PORT = Number(process.env.PORT ?? 3001);

function matchRoute(pathname: string): RouteModule | null {
  if (pathname === '/api/health') return healthHandler;
  if (pathname === '/api/radar') return radarHandler;
  if (pathname.startsWith('/api/token/')) return tokenHandler;
  if (pathname === '/api/swap/quote') return quoteHandler;
  if (pathname === '/api/swap/tx') return txHandler;
  if (pathname === '/api/rpc') return rpcHandler;
  return null;
}

async function readBody(req: http.IncomingMessage): Promise<Buffer | undefined> {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    return undefined;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return chunks.length ? Buffer.concat(chunks) : undefined;
}

const server = http.createServer(async (req, res) => {
  const urlStr = `http://${req.headers.host ?? 'localhost'}${req.url ?? '/'}`;
  const url = new URL(urlStr);
  const mod = matchRoute(url.pathname);

  let webRes: Response;
  if (!mod) {
    webRes = errorResponse(`Route not found: ${url.pathname}`, 404);
  } else {
    const method = (req.method ?? 'GET').toUpperCase() as keyof RouteModule;
    const handler = mod[method];
    if (!handler) {
      webRes = errorResponse(`Method ${method} not allowed`, 405);
    } else {
      const body = await readBody(req);
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) {
        if (typeof v === 'string') headers.set(k, v);
      }
      const webReq = new Request(urlStr, {
        method,
        headers,
        body: body ? new Uint8Array(body) : undefined,
      });
      webRes = await handler(webReq);
    }
  }

  res.statusCode = webRes.status;
  webRes.headers.forEach((value, key) => res.setHeader(key, value));
  const buf = Buffer.from(await webRes.arrayBuffer());
  res.end(buf);
});

server.listen(PORT, () => {
  console.log(`TailPulse proxy listening on http://localhost:${PORT}`);
});
