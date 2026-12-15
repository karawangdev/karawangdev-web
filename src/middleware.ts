import { defineMiddleware } from 'astro:middleware';
import { handleWellKnownRequest, PUBLIC_DISCOVERY_LINK_HEADER } from './lib/agentDiscovery';
import { setReferralCookie } from './lib/auth';
import { applyEdgeSecurityGuard } from './lib/rate-limit';
import { REDIRECT_TO_PRIMARY_HOSTS, SITE_DOMAIN } from './lib/site';

const CACHEABLE_HTML_EXACT = new Set([
  '/',
  '/manifesto',
  '/showcase',
  '/leaderboard',
  '/events',
  '/milestones',
  '/tree',
  '/coc',
  '/privacy',
  '/terms',
]);

const CACHEABLE_MACHINE_EXACT = new Set([
  '/sitemap.xml',
  '/llms.txt',
  '/llms-full.txt',
  '/openapi.json',
  '/api/v1/community.json',
  '/.well-known/agent-card.json',
  '/.well-known/security.txt',
]);

const NON_HTML_CSP =
  "default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'; style-src 'unsafe-inline'";

const INLINE_SCRIPT_RE = /<script(?:\s+([^>]*))?>([\s\S]*?)<\/script>/gi;
const textEncoder = new TextEncoder();

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

async function computeInlineScriptHashes(html: string): Promise<string[]> {
  const hashes = new Set<string>();
  INLINE_SCRIPT_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = INLINE_SCRIPT_RE.exec(html)) !== null) {
    const attrs = match[1] || '';
    const body = match[2] || '';
    if (!/\S/.test(body)) continue;
    if (/\bsrc\s*=/i.test(attrs)) continue;
    if (/\btype\s*=\s*["']?application\/(?:ld\+json|json)["']?/i.test(attrs)) continue;
    const digest = await crypto.subtle.digest('SHA-256', textEncoder.encode(body));
    hashes.add(`'sha256-${bytesToBase64(new Uint8Array(digest))}'`);
  }
  return Array.from(hashes);
}

function buildHtmlCsp(pathname: string, scriptHashes: string[]): string {
  const isProjectPage = pathname.startsWith('/p/');
  const isEventsPage = pathname === '/events' || pathname.startsWith('/events/');
  const scriptSources = ["'self'", ...scriptHashes];
  if (isProjectPage) {
    scriptSources.push('https://cdn.jsdelivr.net/npm/');
  }

  const connectSources = ["'self'", 'https://api.github.com'];
  if (isProjectPage) {
    connectSources.push('https://cdn.jsdelivr.net');
  }

  const directives = [
    "default-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
    "object-src 'none'",
    `script-src ${scriptSources.join(' ')}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "media-src 'self' https:",
    `connect-src ${connectSources.join(' ')}`,
    "worker-src 'self' blob:",
    "manifest-src 'self'",
  ];

  if (isEventsPage) {
    directives.push('frame-src https://luma.com https://lu.ma');
  }

  directives.push('upgrade-insecure-requests');
  return directives.join('; ');
}

function getEdgeCacheTtl(pathname: string): number {
  if (CACHEABLE_MACHINE_EXACT.has(pathname)) return 300;
  if (
    CACHEABLE_HTML_EXACT.has(pathname) ||
    pathname.startsWith('/u/') ||
    pathname.startsWith('/p/') ||
    pathname.startsWith('/events/')
  ) {
    return 45;
  }
  return 0;
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { url, request } = context;
  const host = url.hostname.toLowerCase();

  if (REDIRECT_TO_PRIMARY_HOSTS.has(host)) {
    const target = new URL(url.toString());
    target.protocol = 'https:';
    target.hostname = SITE_DOMAIN;
    target.port = '';
    return Response.redirect(target.toString(), 301);
  }

  const securityGuardResponse = applyEdgeSecurityGuard(request, url);
  if (securityGuardResponse) {
    securityGuardResponse.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
    securityGuardResponse.headers.set('X-Content-Type-Options', 'nosniff');
    securityGuardResponse.headers.set('X-Frame-Options', 'SAMEORIGIN');
    securityGuardResponse.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    securityGuardResponse.headers.set('Content-Security-Policy', NON_HTML_CSP);
    return securityGuardResponse;
  }

  const refParam = url.searchParams.get('ref');
  if (refParam) {
    setReferralCookie(context.cookies, refParam, url.protocol === 'https:');
  }

  const cookieHeader = request.headers.get('cookie') || '';
  const hasPersonalState =
    cookieHeader.includes('kd_session=') ||
    cookieHeader.includes('kd_ref=') ||
    cookieHeader.includes('kd_voter_id=');

  const edgeCache =
    typeof caches !== 'undefined'
      ? (caches as CacheStorage & { default?: Cache }).default
      : undefined;
  const edgeTtl = getEdgeCacheTtl(url.pathname);
  const canUseEdgeCache = Boolean(
    edgeCache &&
      edgeTtl > 0 &&
      request.method === 'GET' &&
      host === SITE_DOMAIN &&
      !url.search &&
      !hasPersonalState
  );
  const cacheKey = canUseEdgeCache ? new Request(url.toString(), { method: 'GET' }) : null;

  if (edgeCache && cacheKey) {
    try {
      const cached = await edgeCache.match(cacheKey);
      if (cached) {
        const hitHeaders = new Headers(cached.headers);
        hitHeaders.set('X-Edge-Cache', 'HIT');
        if ((hitHeaders.get('content-type') || '').includes('text/html')) {
          hitHeaders.set('Cache-Control', 'public, max-age=0, must-revalidate');
        }
        return new Response(cached.body, {
          status: cached.status,
          statusText: cached.statusText,
          headers: hitHeaders,
        });
      }
    } catch {
      // Fall through to live SSR if Cache API lookup fails
    }
  }

  const wellKnownResponse = handleWellKnownRequest(url.pathname);
  const response = wellKnownResponse ?? (await next());
  const headers = new Headers(response.headers);

  headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'SAMEORIGIN');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  headers.set('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');

  // Advertise /llms.txt, OpenAPI spec, and Agent Card on public HTML pages for AI agent discovery.
  const contentType = headers.get('content-type') || '';
  const isHtml = contentType.includes('text/html');
  let responseBody: BodyInit | null = response.body;

  if (isHtml) {
    const html = await response.text();
    const scriptHashes = await computeInlineScriptHashes(html);
    headers.set('Content-Security-Policy', buildHtmlCsp(url.pathname, scriptHashes));
    responseBody = html;
  } else {
    headers.set('Content-Security-Policy', NON_HTML_CSP);
  }

  if (isHtml && !url.pathname.startsWith('/admin') && !url.pathname.startsWith('/api/')) {
    headers.set('Link', PUBLIC_DISCOVERY_LINK_HEADER);
  }

  // Keep *.pages.dev preview deployments out of search indexes so karawangdev.com has zero duplicate indexing.
  if (host.endsWith('.pages.dev')) {
    headers.set('X-Robots-Tag', 'noindex, nofollow');
  }

  if (hasPersonalState && isHtml && !headers.has('Cache-Control')) {
    headers.set('Cache-Control', 'private, no-store');
  }

  const shouldCacheResponse =
    Boolean(edgeCache && cacheKey) && response.status === 200 && !headers.has('set-cookie');

  if (shouldCacheResponse) {
    headers.set('X-Edge-Cache', 'MISS');
  }

  const outResponse = new Response(responseBody, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });

  if (shouldCacheResponse && edgeCache && cacheKey) {
    try {
      const cacheHeaders = new Headers(outResponse.headers);
      cacheHeaders.set(
        'Cache-Control',
        `public, max-age=${edgeTtl}, stale-while-revalidate=${edgeTtl * 4}`
      );
      const cacheEntry =
        typeof responseBody === 'string'
          ? new Response(responseBody, {
              status: 200,
              headers: cacheHeaders,
            })
          : new Response(outResponse.clone().body, {
              status: 200,
              headers: cacheHeaders,
            });
      const runtimeCtx = (
        context.locals.runtime as { ctx?: { waitUntil?: (p: Promise<unknown>) => void } } | undefined
      )?.ctx;
      const putPromise = edgeCache.put(cacheKey, cacheEntry).catch(() => {});
      if (runtimeCtx?.waitUntil) {
        runtimeCtx.waitUntil(putPromise);
      } else {
        await putPromise;
      }
      if (isHtml) {
        outResponse.headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
      }
    } catch {
      // Ignore cache write errors so live response always succeeds
    }
  }

  return outResponse;
});
