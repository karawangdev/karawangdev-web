# AGENTS.md — KarawangDev Web Standards & Benchmark Checklist

Every AI agent and contributor modifying `/Users/mac/Developer/KarawangDev/web` MUST uphold **100/100 / Grade A+** quality across all web performance, security, accessibility, and SEO/AI-discovery benchmark platforms (Google PageSpeed Insights / Lighthouse Mobile & Desktop, MDN HTTP Observatory, GTmetrix / WebPageTest, and technical SEO audits).

---

## 1. Performance & Core Web Vitals (Target: 100 Mobile & Desktop)

- **Zero Render-Blocking Requests:**
  - Never load third-party Google Fonts / Fontshare stylesheets as synchronous render-blocking `<link rel="stylesheet">`.
  - Load non-critical external CSS asynchronously using `media="print" data-async-style`, promoted to `media="all"` via a hashed inline `<script is:inline>` listener (with `<noscript>` fallback). **Never** use inline `onload="..."` HTML attributes (blocked by strict CSP).
  - Never add synchronous third-party `<script>` tags in `<head>`.
- **Zero Unused JavaScript on Content Pages:**
  - Keep pure/content pages (`/`, `/milestones`, `/changelog`, `/manifesto`, `/p/[slug]`) free of eager React hydration (`client:load` / `client:idle`).
  - Global overlays triggered on demand (such as `SecretTerminal`) MUST be lazy-imported via dynamic `import(...)` on first interaction/shortcut, never via `client:idle`.
  - Only use `client:visible` or `client:load` on interactive tool pages where the island itself IS the primary UI (`/showcase`, `/leaderboard`, `/events`, `/jobs`, `/feed`, `/settings`, `/admin`, `/onboarding`).
- **Image Optimization & Zero CLS:**
  - Every `<img>` MUST specify explicit `width` and `height` attributes matching its intrinsic aspect ratio (`Math.abs(natRatio - renRatio)` minimal).
  - Serve raster images in modern formats (`.webp` / `.avif`), sized appropriately (~1.5x–2x displayed CSS dimensions, e.g., `logo.webp` `90x56` for `45x28`).
  - Use `loading="lazy"` and `decoding="async"` on all below-the-fold images; reserve eager loading strictly for above-the-fold LCP media.
  - Keep layout shifts at `CLS = 0.000` (use `auto-rows-fr` for symmetric card grids, explicit dimensions on skeletons/embeds, and `font-display: swap`).
- **Caching & Edge TTFB:**
  - Immutable/versioned static assets (`/_astro/*`, `/favicon.ico`, logos, banners) in `public/_headers` MUST carry `Cache-Control: public, max-age=31536000` (`immutable` where fingerprinted).
  - Maintain edge caching in `src/middleware.ts` (`caches.default`) for public anonymous HTML & machine endpoints.

---

## 2. Security & MDN HTTP Observatory (Target: Grade A+, Score >= 120/100)

- **Strict Content Security Policy (CSP):**
  - SSR responses go through `src/middleware.ts`; static fallback rules live in `public/_headers`.
  - Always keep `default-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'self'`, `object-src 'none'`, `upgrade-insecure-requests`.
  - **NEVER** add `'unsafe-inline'` or `'unsafe-eval'` to `script-src`. Any inline `<script>` (including Astro island bootstrappers) MUST be validated via deterministic SHA-256 hashes computed in `src/middleware.ts` (`computeInlineScriptHashes`).
  - **NEVER** add inline event attributes (`onclick=`, `onload=`, `onerror=`, `onchange=`) to HTML/Astro markup; attach listeners inside `<script>` modules instead.
  - Scope rare page-specific CDNs (e.g., Mermaid ESM on `/p/*`) strictly to those routes in `buildHtmlCsp`, never globally on `/`.
  - Never load external `<script src="https://...">` without Subresource Integrity (`integrity="..." crossorigin="anonymous"`).
- **Mandatory Security Headers (both `src/middleware.ts` & `public/_headers`):**
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: SAMEORIGIN`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Cross-Origin-Opener-Policy: same-origin-allow-popups`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`

---

## 3. Best Practices & Accessibility (Target: 100 / 100)

- **Zero 404s & Zero Console/DevTools Issues:**
  - Always keep `public/favicon.ico` present (`200 OK`) alongside `<link rel="icon">` PNG/WebP icons so browser root favicon probes never log 404 console errors.
  - Ensure WebGL/Canvas fallbacks (`TopoShaderBackdrop.astro`, `FooterHalftoneShader.astro`) fail gracefully on software renderers without console errors or deprecated APIs.
  - Never place custom cursors below modals: keep cursor overlays above `z-[9998]` and avoid browser Top-Layer `<dialog>.showModal()` traps unless handled.
- **Accessibility:**
  - Preserve skip-to-content link, single `<h1>` per page, semantic landmarks (`<header>`, `<nav>`, `<main>`, `<footer>`), accessible `aria-label` on icon buttons, keyboard navigation (`Escape`, focus management), and WCAG AA color contrast (`>= 4.5:1`) in both light & dark modes.

---

## 4. Technical SEO & AI Search Discovery

- Every public page MUST set `<title>`, `<meta name="description">`, canonical URL (`BaseLayout.astro`), OpenGraph/Twitter meta, breadcrumbs, and valid Schema.org JSON-LD (`structuredData`).
- When adding/renaming routes, update:
  - `src/pages/sitemap.xml.ts`
  - `src/pages/llms.txt.ts` & `src/pages/llms-full.txt.ts`
  - `src/pages/api/v1/community.json.ts` (when public schema/endpoints expand)

---

## 5. Mandatory Build, Deploy & Verification Workflow

Before reporting any task in `web/` as complete:
1. Run `npm run build` (`astro check && astro build`) inside `/Users/mac/Developer/KarawangDev/web` and confirm **0 errors, 0 warnings, 0 hints**.
2. Commit and push to `origin/main` cleanly.
3. Wait for GitHub Actions `.github/workflows/deploy.yml` (`gh run watch ... --exit-status`) to succeed (`Build, Migrate D1 & Deploy to Cloudflare Pages`).
4. Verify live production endpoints (`curl -sSI https://karawangdev.com`, changed routes, `/favicon.ico`, and MDN Observatory / security headers when headers changed).
