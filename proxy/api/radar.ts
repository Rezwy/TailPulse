import { getRadarFeed } from '../src/coingecko.ts';
import {
  EDGE_CACHE_HEADER,
  corsOptionsResponse,
  errorResponse,
  jsonResponse,
} from '../src/http.ts';
import type { RadarMode } from '../src/types.ts';

const VALID_MODES = new Set<RadarMode>(['anomalies', 'trending', 'new']);

export async function OPTIONS(): Promise<Response> {
  return corsOptionsResponse();
}

export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const rawMode = (url.searchParams.get('mode') ?? 'anomalies') as RadarMode;
    const mode: RadarMode = VALID_MODES.has(rawMode) ? rawMode : 'anomalies';

    const payload = await getRadarFeed(mode);
    return jsonResponse(payload, 200, {
      'Cache-Control': EDGE_CACHE_HEADER,
    });
  } catch (err) {
    console.error('[api/radar] failed:', err);
    return errorResponse(
      'Failed to load Solana radar feed',
      502,
      err instanceof Error ? err.message : 'Unknown upstream error',
    );
  }
}
