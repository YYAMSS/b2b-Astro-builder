import type { APIRoute } from 'astro';
import siteConfig from '../../site.config.mjs';

export const GET: APIRoute = () => {
  const origin = siteConfig.siteUrl.replace(/\/+$/, '');
  const body = siteConfig.allowIndexing
    ? `User-agent: *\nAllow: /\nDisallow: /thank-you/\n\nSitemap: ${origin}/sitemap.xml\n`
    : `User-agent: *\nDisallow: /\n`;

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
