export const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export const EDGE_CACHE_HEADER = 'public, s-maxage=20, stale-while-revalidate=40';

/**
 * Builds a JSON HTTP response with CORS headers and optional extra headers.
 */
export function jsonResponse(
  data: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
      ...extraHeaders,
    },
  });
}

/**
 * Handles CORS preflight OPTIONS requests consistently across all endpoints.
 */
export function corsOptionsResponse(): Response {
  return new Response(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}

/**
 * Returns a structured JSON error payload without leaking sensitive internals.
 */
export function errorResponse(message: string, status = 400, details?: string): Response {
  return jsonResponse(
    {
      error: message,
      ...(details ? { details } : {}),
    },
    status,
  );
}

/**
 * Reads and validates a JSON request body safely.
 */
export async function parseJsonBody<T>(request: Request): Promise<T | null> {
  try {
    const body = await request.json();
    if (!body || typeof body !== 'object') return null;
    return body as T;
  } catch {
    return null;
  }
}
