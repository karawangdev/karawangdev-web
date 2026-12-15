const BUCKETS = new Map<string, { start: number; count: number }>();

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

const SCANNER_PREFIXES = [
  '/.env',
  '/.git',
  '/.aws',
  '/.vscode',
  '/.ds_store',
  '/wp-admin',
  '/wp-login',
  '/wp-content',
  '/wp-includes',
  '/xmlrpc.php',
  '/phpmyadmin',
  '/pma',
  '/phpinfo',
  '/cgi-bin',
  '/.htaccess',
  '/vendor/phpunit',
];

export interface RateLimitConfig {
  scope: string;
  limit: number;
  windowMs: number;
}

export function getClientIp(request: Request): string {
  const cfIp = request.headers.get('CF-Connecting-IP');
  if (cfIp && cfIp.trim()) return cfIp.trim();
  const xff = request.headers.get('X-Forwarded-For');
  if (xff && xff.trim()) return xff.split(',')[0].trim();
  return 'unknown';
}

export function isScannerProbe(pathname: string): boolean {
  const lower = pathname.toLowerCase();
  return SCANNER_PREFIXES.some((prefix) => lower === prefix || lower.startsWith(`${prefix}/`) || lower.startsWith(`${prefix}.`));
}

export function checkSlidingLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  let bucket = BUCKETS.get(key);
  if (!bucket || now - bucket.start >= windowMs) {
    bucket = { start: now, count: 0 };
    BUCKETS.set(key, bucket);
  }
  bucket.count += 1;

  if (BUCKETS.size > 10_000) {
    BUCKETS.clear();
  }

  return {
    allowed: bucket.count <= limit,
    remaining: Math.max(0, limit - bucket.count),
    retryAfter: Math.max(1, Math.ceil((bucket.start + windowMs - now) / 1000)),
  };
}

function resolveApiRatePolicy(pathname: string, method: string): RateLimitConfig | null {
  if (pathname.startsWith('/api/cron/')) return null;

  if (pathname === '/api/partners/apply' && method === 'POST') {
    return { scope: 'partners-apply', limit: 5, windowMs: 10 * 60_000 };
  }
  if (pathname === '/api/projects/upvote' && method === 'POST') {
    return { scope: 'projects-upvote', limit: 25, windowMs: 60_000 };
  }
  if (pathname.startsWith('/api/auth/')) {
    return { scope: 'auth', limit: 20, windowMs: 60_000 };
  }
  if (pathname.startsWith('/api/admin/')) {
    return { scope: 'admin', limit: 60, windowMs: 60_000 };
  }
  if (pathname.startsWith('/api/v1/')) {
    return { scope: 'v1-public', limit: 120, windowMs: 60_000 };
  }
  if (pathname.startsWith('/api/') && MUTATING_METHODS.has(method)) {
    return { scope: 'api-write', limit: 30, windowMs: 60_000 };
  }
  return null;
}

/**
 * Applies fast edge safeguards before SSR/D1 execution:
 * 1) Drops automated exploit/scanner probes early without touching D1.
 * 2) Enforces same-origin CSRF checks on mutating browser API requests.
 * 3) Enforces per-IP sliding rate limits on write, auth, admin, and public API routes.
 */
export function applyEdgeSecurityGuard(request: Request, url: URL): Response | null {
  if (isScannerProbe(url.pathname)) {
    return new Response('Not Found', {
      status: 404,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  }

  const method = request.method.toUpperCase();
  const isMutatingApi =
    url.pathname.startsWith('/api/') &&
    !url.pathname.startsWith('/api/cron/') &&
    MUTATING_METHODS.has(method);

  if (isMutatingApi) {
    const originHeader = request.headers.get('Origin');
    if (originHeader) {
      let originOk = false;
      try {
        originOk = new URL(originHeader).origin === url.origin;
      } catch {
        originOk = false;
      }
      if (!originOk) {
        return new Response(JSON.stringify({ error: 'Permintaan lintas origin (CSRF) ditolak.' }), {
          status: 403,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store',
          },
        });
      }
    }

    const fetchSite = (request.headers.get('Sec-Fetch-Site') || '').trim().toLowerCase();
    if (fetchSite === 'cross-site') {
      return new Response(JSON.stringify({ error: 'Cross-site request ditolak.' }), {
        status: 403,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      });
    }
  }

  const policy = resolveApiRatePolicy(url.pathname, method);
  if (policy) {
    const ip = getClientIp(request);
    const gate = checkSlidingLimit(`${policy.scope}:${ip}`, policy.limit, policy.windowMs);
    if (!gate.allowed) {
      return new Response(
        JSON.stringify({
          error: 'Terlalu banyak permintaan. Coba lagi beberapa saat.',
          retryAfter: gate.retryAfter,
        }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store',
            'Retry-After': String(gate.retryAfter),
            'X-RateLimit-Limit': String(policy.limit),
            'X-RateLimit-Remaining': '0',
          },
        }
      );
    }
  }

  return null;
}
