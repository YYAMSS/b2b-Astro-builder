import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import siteConfig from '../../site.config.mjs';
import { fact } from '../lib/company';

export const GET: APIRoute = async () => {
  const origin = siteConfig.siteUrl.replace(/\/+$/, '');
  const brand = fact('company.brand_name');
  const categories = await getCollection('categories');
  const products = await getCollection('products');
  const guides = await getCollection('guides');

  const lines = [
    `# ${brand}`,
    '',
    `> ${fact('company.positioning')}`,
    '',
    '## Core Pages',
    `- [Home](${origin}/): Supplier overview and product routing`,
    `- [Products Catalog](${origin}/products/): Export product categories`,
    `- [Sourcing Capabilities](${origin}/sourcing-capabilities/): Vetted partner factories & multi-SKU consolidation`,
    `- [Quality Inspection](${origin}/quality-inspection/): ${fact('qc.inspection_standard')}`,
    `- [About](${origin}/about/): ${fact('company.legal_name')} (${fact('company.location')})`,
    `- [Contact & RFQ](${origin}/contact/): Drawing-ready B2B quotation form (${fact('contact.sales_email')})`,
    '',
    '## Product Categories',
    ...categories.map((c) => `- [${c.data.title}](${origin}/products/${c.data.slug}/): ${c.data.geoSummary}`),
    '',
    '## Key Products',
    ...products.map((p) => `- [${p.data.title} (${p.data.sku})](${origin}/products/${p.data.category}/${p.data.slug}/): ${p.data.geoSummary}`),
    '',
    '## Procurement & Technical Guides',
    ...guides.map((g) => `- [${g.data.title}](${origin}/guides/${g.data.slug}/): ${g.data.geoSummary}`),
    '',
    `Full structured digest: ${origin}/llms-full.txt`,
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
