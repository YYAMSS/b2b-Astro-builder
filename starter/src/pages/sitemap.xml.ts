import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import siteConfig from '../../site.config.mjs';

export const GET: APIRoute = async () => {
  const origin = siteConfig.siteUrl.replace(/\/+$/, '');
  const categories = await getCollection('categories');
  const products = await getCollection('products');
  const guides = await getCollection('guides');

  // Indexable routes only — explicitly excludes /thank-you/ and /404.html
  const urls = [
    '/',
    '/products/',
    '/sourcing-capabilities/',
    '/quality-inspection/',
    '/guides/',
    '/about/',
    '/contact/',
    '/privacy-policy/',
    '/terms/',
    ...categories.map((c) => `/products/${c.data.slug}/`),
    ...products.map((p) => `/products/${p.data.category}/${p.data.slug}/`),
    ...guides.map((g) => `/guides/${g.data.slug}/`),
  ];

  const uniqueUrls = [...new Set(urls)];
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...uniqueUrls.map((u) => `  <url><loc>${origin}${u}</loc></url>`),
    '</urlset>',
    '',
  ].join('\n');

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
