#!/usr/bin/env node
/**
 * Deterministic Static Site Quality Gate for b2b-Astro-builder.
 * Checks pre-rendered HTML, SEO contract, sitemap/robots/llms.txt, base pages,
 * export hygiene (CJK leaks, free emails, placeholders, mixed http, dead # links),
 * trading-company honesty, export conversion DOM markers, Tidio loader, and GDPR Consent v2.
 *
 * Usage:
 *   node validate-static-site.mjs <dist-dir> [--config site.config.mjs] [--company src/data/company.json] [--strict-launch]
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

function parseArgs(argv) {
  const res = { positional: [] };
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i];
    if (t.startsWith('--')) {
      const k = t.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        res[k] = true;
      } else {
        res[k] = next;
        i++;
      }
    } else {
      res.positional.push(t);
    }
  }
  return res;
}

function walkHtml(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkHtml(full, out);
    else if (entry.isFile() && entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

function fileToRoute(distDir, filePath) {
  const rel = path.relative(distDir, filePath).replace(/\\/g, '/');
  if (rel === 'index.html') return '/';
  if (rel === '404.html') return '/404.html';
  if (rel.endsWith('/index.html')) return `/${rel.slice(0, -'index.html'.length)}`;
  return `/${rel}`;
}

function extractFirst(html, regex) {
  const m = html.match(regex);
  return m ? m[1].trim() : '';
}

function stripVisibleText(html) {
  const body = extractFirst(html, /<body[^>]*>([\s\S]*?)<\/body>/i) || html;
  return body
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function loadOptionalConfig(configPath) {
  if (!configPath || !fs.existsSync(configPath)) return {};
  const mod = await import(pathToFileURL(path.resolve(configPath)).href);
  return mod.default || mod.siteConfig || {};
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const distDir = args.positional[0];
  if (!distDir || !fs.existsSync(distDir)) {
    console.error('Usage: node validate-static-site.mjs <dist-dir> [--config site.config.mjs] [--company src/data/company.json] [--strict-launch]');
    process.exit(2);
  }

  const config = await loadOptionalConfig(args.config || 'site.config.mjs');
  const strictLaunch = Boolean(args['strict-launch']);
  let businessModel = 'trading';
  const companyPath = args.company || 'src/data/company.json';
  if (fs.existsSync(companyPath)) {
    try {
      const company = JSON.parse(fs.readFileSync(companyPath, 'utf8'));
      if (company.business_model) businessModel = company.business_model;
    } catch {
      // ignore
    }
  }

  const errors = [];
  const warnings = [];

  const htmlFiles = walkHtml(distDir);
  if (htmlFiles.length === 0) {
    console.error(`FAIL: No HTML files found in ${distDir}`);
    process.exit(1);
  }

  // 1. Required utility files
  for (const requiredFile of ['robots.txt', 'sitemap.xml', 'llms.txt', 'llms-full.txt', '404.html']) {
    if (!fs.existsSync(path.join(distDir, requiredFile))) {
      errors.push(`Missing required built file: ${requiredFile}`);
    }
  }

  // Parse sitemap URLs
  const sitemapPath = path.join(distDir, 'sitemap.xml');
  const sitemapUrls = new Set();
  if (fs.existsSync(sitemapPath)) {
    const sm = fs.readFileSync(sitemapPath, 'utf8');
    for (const m of sm.matchAll(/<loc>([^<]+)<\/loc>/gi)) {
      const loc = m[1].trim();
      if (sitemapUrls.has(loc)) errors.push(`Duplicate URL in sitemap.xml: ${loc}`);
      if (!/^https?:\/\//.test(loc) || loc.includes('?') || loc.includes('#')) {
        errors.push(`Invalid URL in sitemap.xml: ${loc}`);
      }
      sitemapUrls.add(loc);
    }
  }

  // Required base routes
  const routes = new Map();
  for (const file of htmlFiles) {
    routes.set(fileToRoute(distDir, file), file);
  }
  const requiredRoutes = ['/', '/products/', '/about/', '/contact/', '/privacy-policy/', '/terms/', '/404.html'];
  if (config.inquiry?.enabled !== false) requiredRoutes.push('/thank-you/');
  for (const reqRoute of requiredRoutes) {
    if (!routes.has(reqRoute)) {
      errors.push(`Missing required base route: ${reqRoute}`);
    }
  }

  const seenTitles = new Map();
  const seenCanonicals = new Map();
  const indexableRoutes = new Set();
  const outboundLinks = new Map(); // route -> Set<targetRoute>
  const inboundCount = new Map(); // route -> number
  const anchorTargets = new Map(); // normalizedAnchor -> Map<targetRoute, Set<sourceRoute>>
  const genericAnchorRe = /^(click here|learn more|read more|more info|here|link|details)$/i;

  const siteOrigin = config.siteUrl ? new URL(config.siteUrl).origin : '';
  const tidioEnabled = Boolean(config.tidio?.enabled);
  const tidioKey = config.tidio?.publicKey || '';
  const tidioExclude = new Set(config.tidio?.excludePaths || ['/thank-you/', '/404.html']);
  const analyticsEnabled = Boolean(config.analytics?.ga4Id || config.analytics?.gtmId);

  function normalizeInternalRoute(href) {
    if (!href) return null;
    const clean = href.trim();
    if (clean.startsWith('#') || /^(mailto:|tel:|javascript:)/i.test(clean)) return null;
    let pathname = '';
    if (clean.startsWith('/')) {
      pathname = clean.split(/[?#]/)[0];
    } else if (siteOrigin && clean.startsWith(siteOrigin)) {
      pathname = clean.slice(siteOrigin.length).split(/[?#]/)[0] || '/';
    } else {
      return null;
    }
    if (!pathname.startsWith('/')) pathname = `/${pathname}`;
    if (pathname !== '/' && !pathname.endsWith('/') && !/\.[a-z0-9]+$/i.test(pathname)) {
      pathname = `${pathname}/`;
    }
    return pathname;
  }

  const placeholderPatterns = [
    /\blorem ipsum\b/i,
    /\bjust another wordpress site\b/i,
    /\bTODO\b/,
    /待确认/,
    /\bPENDING\b/,
    /\{\{[^}]+\}\}/,
  ];
  const freeEmailRe = /\b[\w.+-]+@(gmail\.com|qq\.com|163\.com|126\.com|hotmail\.com|yahoo\.com)\b/i;
  const tradingSelfFactoryRe = /\b(our own factory|our manufacturing plant|our cnc workshop|in-house production lines)\b/i;

  for (const [route, filePath] of routes.entries()) {
    const html = fs.readFileSync(filePath, 'utf8');
    const is404 = route === '/404.html';
    const isThankYou = route === '/thank-you/' || route.endsWith('/thank-you/');
    const robotsMeta = extractFirst(html, /<meta[^>]+name=["']robots["'][^>]+content=["']([^"']+)["']/i).toLowerCase();
    const isNoindex = is404 || robotsMeta.includes('noindex');
    const visibleText = stripVisibleText(html);

    // Full static HTML check (not empty SPA shell)
    if (visibleText.length < 80) {
      errors.push(`Route ${route} has suspiciously thin static HTML (${visibleText.length} chars) — possible SPA shell.`);
    }

    // Basic SEO metadata
    const lang = extractFirst(html, /<html[^>]+lang=["']([^"']+)["']/i);
    if (!lang) errors.push(`Route ${route} missing <html lang="...">`);

    const title = extractFirst(html, /<title>([^<]+)<\/title>/i);
    if (!title) errors.push(`Route ${route} missing <title>`);

    const desc = extractFirst(html, /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
    if (!is404 && !desc) errors.push(`Route ${route} missing meta description`);

    const h1Count = (html.match(/<h1\b/gi) || []).length;
    if (h1Count !== 1) errors.push(`Route ${route} has ${h1Count} <h1> elements (expected exactly 1).`);

    const canonical = extractFirst(html, /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i);
    if (!is404 && !canonical) errors.push(`Route ${route} missing canonical link.`);

    if (!isNoindex) {
      indexableRoutes.add(route);
      if (/<meta[^>]+name=["']keywords["']/i.test(html)) {
        warnings.push(`Route ${route} includes deprecated <meta name="keywords"> (ignored by Google and exposes keyword list).`);
      }
      if (title) {
        if (title.length > 68) {
          warnings.push(`Route ${route} <title> is ${title.length} chars (target <= 60–65 for clean SERP display).`);
        }
        if (seenTitles.has(title)) {
          errors.push(`Duplicate <title> "${title}" on ${route} and ${seenTitles.get(title)}`);
        } else {
          seenTitles.set(title, route);
        }
      }
      if (desc && desc.length > 165) {
        warnings.push(`Route ${route} meta description is ${desc.length} chars (target <= 155–160).`);
      }
      if (canonical) {
        if (seenCanonicals.has(canonical)) {
          errors.push(`Duplicate canonical "${canonical}" on ${route} and ${seenCanonicals.get(canonical)}`);
        } else {
          seenCanonicals.set(canonical, route);
        }
        if (siteOrigin && !canonical.startsWith(siteOrigin)) {
          errors.push(`Canonical on ${route} (${canonical}) does not match configured site origin (${siteOrigin}).`);
        }
        if (sitemapUrls.size > 0 && !sitemapUrls.has(canonical)) {
          errors.push(`Indexable route ${route} (${canonical}) is missing from sitemap.xml.`);
        }
      }
    } else if (canonical && sitemapUrls.has(canonical)) {
      errors.push(`Noindex route ${route} (${canonical}) must NOT appear in sitemap.xml.`);
    }

    // Collect internal link graph & anchor-text hygiene
    const routeOut = new Set();
    for (const m of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
      const attrs = m[1];
      const hrefMatch = attrs.match(/href=["']([^"']+)["']/i);
      if (!hrefMatch) continue;
      const target = normalizeInternalRoute(hrefMatch[1]);
      if (!target) continue;
      routeOut.add(target);
      if (target !== route && routes.has(target)) {
        inboundCount.set(target, (inboundCount.get(target) || 0) + 1);
      }
      const anchorText = m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      if (anchorText && genericAnchorRe.test(anchorText)) {
        warnings.push(`Generic anchor text "${anchorText}" -> ${target} on ${route}; use descriptive keywords.`);
      }
      const isRfqCta = /data-rfq-cta/i.test(attrs) || target === '/contact/';
      if (anchorText && !isRfqCta && anchorText.split(/\s+/).length >= 2 && anchorText.length <= 60) {
        const key = anchorText.toLowerCase();
        if (!anchorTargets.has(key)) anchorTargets.set(key, new Map());
        const targetMap = anchorTargets.get(key);
        if (!targetMap.has(target)) targetMap.set(target, new Set());
        targetMap.get(target).add(route);
      }
    }
    outboundLinks.set(route, routeOut);

    if (isThankYou && !robotsMeta.includes('noindex')) {
      errors.push(`Thank-you page ${route} must have <meta name="robots" content="noindex, follow">.`);
    }

    // JSON-LD syntax validation
    for (const m of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
      try {
        const parsed = JSON.parse(m[1]);
        if (!parsed['@type'] && !parsed['@graph']) {
          errors.push(`JSON-LD on ${route} missing @type or @graph.`);
        }
      } catch (err) {
        errors.push(`Invalid JSON-LD on ${route}: ${err.message}`);
      }
    }

    // Hygiene: placeholders
    for (const re of placeholderPatterns) {
      if (re.test(visibleText)) {
        errors.push(`Placeholder leak (${re}) detected on ${route}`);
      }
    }

    // Hygiene: leaked CJK on non-CJK locales
    const isCjkLocale = /^(zh|ja|ko)/i.test(lang);
    if (!isCjkLocale) {
      const cjkMatch = visibleText.match(/[\u4e00-\u9fff]+/);
      if (cjkMatch) {
        errors.push(`Leaked CJK text "${cjkMatch[0]}" on non-CJK page ${route} (lang=${lang})`);
      }
      const altCjk = html.match(/alt=["'][^"']*[\u4e00-\u9fff][^"']*["']/);
      if (altCjk) errors.push(`Leaked CJK in image alt on ${route}: ${altCjk[0]}`);
    }

    // Hygiene: free/demo emails
    const emailLeak = visibleText.match(freeEmailRe);
    if (emailLeak) {
      if (strictLaunch) errors.push(`Non-branded email "${emailLeak[0]}" found on ${route}`);
      else warnings.push(`Non-branded email "${emailLeak[0]}" found on ${route} (replace with domain email before launch)`);
    }
    if (strictLaunch && /\bexample\.com\b/i.test(html)) {
      errors.push(`Placeholder domain "example.com" still present on ${route}`);
    }

    // Hygiene: mixed http:// content in assets
    const httpAsset = html.match(/(?:src|href)=["'](http:\/\/(?!www\.w3\.org|schema\.org)[^"']+\.(?:png|jpe?g|webp|svg|css|js|pdf))["']/i);
    if (httpAsset) {
      errors.push(`Mixed-content HTTP asset "${httpAsset[1]}" on ${route}`);
    }

    // Hygiene: dead "#" links in header or footer
    const headerBlock = extractFirst(html, /<header[^>]*>([\s\S]*?)<\/header>/i);
    const footerBlock = extractFirst(html, /<footer[^>]*>([\s\S]*?)<\/footer>/i);
    if (/href=["']#["']/i.test(headerBlock)) errors.push(`Empty href="#" link in <header> on ${route}`);
    if (/href=["']#["']/i.test(footerBlock)) errors.push(`Empty href="#" link in <footer> on ${route}`);

    // Trading-company honesty check
    if (businessModel === 'trading') {
      const factoryClaim = visibleText.match(tradingSelfFactoryRe);
      if (factoryClaim) {
        errors.push(`Trading-company honesty violation on ${route}: found "${factoryClaim[0]}". Use vetted partner-factory wording instead.`);
      }
    }

    // Export conversion DOM markers
    if (!is404 && !isThankYou) {
      if (!/data-rfq-cta/i.test(html)) {
        warnings.push(`Route ${route} has no [data-rfq-cta] button/link.`);
      }
      if (route === '/') {
        const navBlock = extractFirst(html, /<nav[^>]+data-primary-nav[^>]*>([\s\S]*?)<\/nav>/i);
        if (!navBlock) {
          errors.push('Homepage missing <nav data-primary-nav>.');
        } else {
          const hrefs = [...navBlock.matchAll(/href=["']([^"']+)["']/gi)].map((m) => m[1]);
          const firstTwoHasProducts = hrefs.slice(0, 2).some((h) => /\/products\/?$/i.test(h));
          if (!firstTwoHasProducts) {
            errors.push(`Primary nav must include /products/ within its first 2 links (found: ${hrefs.slice(0, 2).join(', ')}).`);
          }
        }
      }
    }

    if (route === '/contact/' && config.inquiry?.enabled !== false) {
      if (!/data-rfq-form/i.test(html)) errors.push('/contact/ missing form[data-rfq-form].');
      if (!/enctype=["']multipart\/form-data["']/i.test(html)) errors.push('/contact/ RFQ form missing enctype="multipart/form-data" for drawing uploads.');
      if (!/name=["']attachments["']/i.test(html)) errors.push('/contact/ RFQ form missing file input name="attachments".');
      if (!/name=["']country["']/i.test(html)) errors.push('/contact/ RFQ form missing required country field.');
    }

    // Tidio live chat validation
    const tidioMatches = html.match(/code\.tidio\.co\/([a-zA-Z0-9_-]+)\.js/g) || [];
    if (!tidioEnabled) {
      if (tidioMatches.length > 0) {
        errors.push(`Tidio is disabled in config, but loader script found on ${route}: ${tidioMatches.join(', ')}`);
      }
    } else if (tidioExclude.has(route) || is404) {
      if (tidioMatches.length > 0) {
        errors.push(`Excluded route ${route} must not include Tidio loader.`);
      }
    } else {
      if (tidioMatches.length !== 1) {
        errors.push(`Route ${route} expected exactly 1 Tidio loader, found ${tidioMatches.length}.`);
      } else if (tidioKey && !tidioMatches[0].includes(`${tidioKey}.js`)) {
        errors.push(`Route ${route} Tidio loader does not match configured publicKey.`);
      }
    }

    // GDPR Cookie Consent Mode v2 check
    if (analyticsEnabled && !is404) {
      if (!/data-cookie-consent/i.test(html)) {
        errors.push(`Analytics enabled, but [data-cookie-consent] banner missing on ${route}.`);
      }
      const consentIdx = html.indexOf("consent', 'default'");
      const gtagScriptIdx = html.indexOf('googletagmanager.com');
      if (consentIdx === -1) {
        errors.push(`Analytics enabled, but Google Consent Mode v2 defaults missing on ${route}.`);
      } else if (gtagScriptIdx !== -1 && gtagScriptIdx < consentIdx) {
        errors.push(`Google tag loads BEFORE Consent Mode v2 default-denied setup on ${route}.`);
      }
    }
  }

  // Site-wide link graph audit: orphan pages, click depth (>3), and anchor-text cannibalization
  for (const route of indexableRoutes) {
    if (route !== '/' && (inboundCount.get(route) || 0) === 0) {
      errors.push(`Orphan page detected: indexable route ${route} has 0 inbound internal links.`);
    }
  }

  if (routes.has('/')) {
    const depth = new Map([['/', 0]]);
    const queue = ['/'];
    while (queue.length > 0) {
      const cur = queue.shift();
      const d = depth.get(cur);
      for (const nxt of outboundLinks.get(cur) || []) {
        if (routes.has(nxt) && !depth.has(nxt)) {
          depth.set(nxt, d + 1);
          queue.push(nxt);
        }
      }
    }
    for (const route of indexableRoutes) {
      const d = depth.get(route);
      if (d === undefined) {
        errors.push(`Unreachable indexable route from "/": ${route}`);
      } else if (d > 3) {
        warnings.push(`Route ${route} has click depth ${d} (> 3 from "/"); flatten navigation or add internal links.`);
      }
    }
  }

  for (const [anchor, targetMap] of anchorTargets.entries()) {
    if (targetMap.size > 1) {
      const targets = [...targetMap.keys()].join(', ');
      warnings.push(`Anchor-text cannibalization: "${anchor}" links to multiple targets (${targets}). Keep 1 canonical target per keyword anchor.`);
    }
  }

  for (const w of warnings) console.log(`WARN ${w}`);
  for (const e of errors) console.error(`FAIL ${e}`);

  if (errors.length > 0) {
    console.error(`\nStatic validation FAILED: ${errors.length} blocker(s), ${warnings.length} warning(s) across ${routes.size} route(s).`);
    process.exit(1);
  }
  console.log(`OK  Static validation passed across ${routes.size} route(s) (${warnings.length} warning(s), model=${businessModel}).`);
}

main();
