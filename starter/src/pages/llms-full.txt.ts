import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import siteConfig from '../../site.config.mjs';
import { fact, allFacts, businessModel } from '../lib/company';

export const GET: APIRoute = async () => {
  const origin = siteConfig.siteUrl.replace(/\/+$/, '');
  const brand = fact('company.brand_name');
  const facts = allFacts();
  const products = await getCollection('products');
  const guides = await getCollection('guides');

  const lines = [
    `# ${brand} — Full Verified Export Profile`,
    '',
    `Business Model: ${businessModel}`,
    `Website: ${origin}/`,
    '',
    '## Verified Facts',
    ...Object.entries(facts).map(([k, v]) => `- ${k}: ${v.display}`),
    '',
    '## Product Specifications',
    ...products.flatMap((p) => [
      `### ${p.data.title} (${p.data.sku})`,
      `URL: ${origin}/products/${p.data.category}/${p.data.slug}/`,
      `Summary: ${p.data.geoSummary}`,
      `Material: ${p.data.material} | Standard: ${p.data.standard} | MOQ: ${p.data.moq} | Lead Time: ${p.data.leadTime}`,
      ...p.data.specs.map((s) => `- ${s.parameter}: ${s.value}`),
      '',
    ]),
    '## Procurement Guides',
    ...guides.flatMap((g) => [
      `### ${g.data.title}`,
      `URL: ${origin}/guides/${g.data.slug}/`,
      `Answer Summary: ${g.data.geoSummary}`,
      '',
    ]),
  ];

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
