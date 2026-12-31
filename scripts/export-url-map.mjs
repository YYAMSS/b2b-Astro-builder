#!/usr/bin/env node
/**
 * export-url-map.mjs
 * Scans a built Astro static `dist/` directory and exports every route's
 * locale group, H1, incoming text anchors, clickable image links, and rendered images.
 *
 * Usage:
 *   node export-url-map.mjs dist [--out .site-brief/url-map.json] [--markdown .site-brief/url-map.md]
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const distDir = path.resolve(args[0] && !args[0].startsWith('--') ? args[0] : 'dist');
const outIdx = args.indexOf('--out');
const mdIdx = args.indexOf('--markdown');
const jsonOut = outIdx >= 0 ? path.resolve(args[outIdx + 1]) : null;
const mdOut = mdIdx >= 0 ? path.resolve(args[mdIdx + 1]) : null;

if (!fs.existsSync(distDir)) {
  console.error(`ERR Build directory not found: ${distDir}`);
  process.exit(1);
}

const htmlFiles = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.html')) htmlFiles.push(full);
  }
}
walk(distDir);

const LANG_SWITCH_LABELS = new Set([
  'en', 'de', 'zh', 'fr', 'es', 'it', 'nl', 'ja', 'ko', 'pt', 'ar',
  'english', 'deutsch', 'chinese', '中文镜像', '中文', 'français', 'español',
]);

function cleanImgName(src) {
  return src
    .replace(/^\/_astro\//, '')
    .replace(/\.[A-Za-z0-9_-]+\.(webp|jpg|jpeg|png|svg|avif)$/i, '.$1');
}

function detectLocale(route) {
  const m = route.match(/^\/([a-z]{2})\//);
  return m ? m[1] : 'default';
}

const incoming = new Map();
const pageInfo = new Map();

for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf8');
  let route = '/' + path.relative(distDir, file).replace(/\\/g, '/').replace(/index\.html$/, '');
  if (route === '/404.html') continue;

  const h1 = (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const imgs = [];
  for (const m of html.matchAll(/<img\b([^>]*)>/gi)) {
    const attrs = m[1];
    const src = attrs.match(/src="([^"]+)"/i)?.[1] || '';
    if (src) imgs.push(cleanImgName(src));
  }

  pageInfo.set(route, { h1, pageImgs: [...new Set(imgs)] });

  for (const m of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const attrs = m[1];
    const inner = m[2];
    const rawHref = attrs.match(/href="([^"]+)"/i)?.[1] || '';
    if (!rawHref.startsWith('/') || rawHref.startsWith('//')) continue;

    const cleanHref = rawHref.split('#')[0].split('?')[0];
    const target = cleanHref.endsWith('/') ? cleanHref : `${cleanHref}/`;

    const hasImg = /<img\b/i.test(inner);
    const imgSrc = inner.match(/<img[^>]*src="([^"]+)"/i)?.[1] || '';
    const aria = attrs.match(/aria-label="([^"]+)"/i)?.[1] || '';
    const text = inner
      .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (!incoming.has(target)) {
      incoming.set(target, { texts: new Set(), imgLinks: new Set() });
    }
    const bucket = incoming.get(target);
    if (hasImg) {
      bucket.imgLinks.add(`${cleanImgName(imgSrc)}${aria ? ` (${aria})` : ''}`);
    } else if (text && !LANG_SWITCH_LABELS.has(text.toLowerCase())) {
      bucket.texts.add(text);
    }
  }
}

const routes = [...pageInfo.keys()].sort();
const counts = { total: routes.length };
const pages = {};

for (const r of routes) {
  const loc = detectLocale(r);
  counts[loc] = (counts[loc] || 0) + 1;
  const info = pageInfo.get(r);
  const inc = incoming.get(r) || { texts: new Set(), imgLinks: new Set() };
  pages[r] = {
    locale: loc,
    depth: r === '/' ? 0 : r.replace(/^\/|\/$/g, '').split('/').length,
    h1: info.h1,
    anchors: [...inc.texts],
    imgLinks: [...inc.imgLinks],
    pageImgs: info.pageImgs,
  };
}

const payload = { generatedAt: new Date().toISOString(), distDir, counts, pages };

if (jsonOut) {
  fs.mkdirSync(path.dirname(jsonOut), { recursive: true });
  fs.writeFileSync(jsonOut, JSON.stringify(payload, null, 2), 'utf8');
}

if (mdOut) {
  const lines = [
    '# Static Site URL Hierarchy, Anchors & Images',
    '',
    `Total routes (excluding \`/404.html\`): **${counts.total}**`,
    '',
    '| Locale | Depth | URL | H1 | Incoming Text Anchors | Image Links / Page Images |',
    '| :--- | :---: | :--- | :--- | :--- | :--- |',
  ];
  for (const r of routes) {
    const p = pages[r];
    const esc = (s) => String(s || '').replace(/\|/g, '\\|');
    const anchors = p.anchors.slice(0, 4).map(esc).join(' · ') || '—';
    const media = [...p.imgLinks.map((x) => `[img-link] ${x}`), ...p.pageImgs].slice(0, 4).map(esc).join(', ') || '—';
    lines.push(`| ${p.locale} | L${p.depth} | \`${r}\` | ${esc(p.h1)} | ${anchors} | ${media} |`);
  }
  lines.push('');
  fs.mkdirSync(path.dirname(mdOut), { recursive: true });
  fs.writeFileSync(mdOut, lines.join('\n'), 'utf8');
}

console.log('OK  Exported URL map:', counts);
if (jsonOut) console.log(`    JSON -> ${jsonOut}`);
if (mdOut) console.log(`    MD   -> ${mdOut}`);
