import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const categories = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/categories' }),
  schema: z.object({
    slug: z.string(),
    title: z.string(),
    description: z.string(),
    geoSummary: z.string(),
    standardRange: z.string(),
    moqSummary: z.string(),
    order: z.number().default(10),
  }),
});

const products = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/products' }),
  schema: z.object({
    slug: z.string(),
    category: z.string(),
    sku: z.string(),
    title: z.string(),
    description: z.string(),
    geoSummary: z.string(),
    material: z.string(),
    standard: z.string(),
    moq: z.string(),
    leadTime: z.string(),
    packaging: z.string().default('Export cartons with palletization'),
    specs: z.array(
      z.object({
        parameter: z.string(),
        value: z.string(),
      })
    ),
    faqs: z
      .array(
        z.object({
          question: z.string(),
          answer: z.string(),
        })
      )
      .default([]),
    order: z.number().default(10),
  }),
});

const guides = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/guides' }),
  schema: z.object({
    slug: z.string(),
    title: z.string(),
    description: z.string(),
    geoSummary: z.string(),
    guideType: z.enum(['comparison', 'selection', 'sourcing', 'standards']).default('selection'),
    publishedDate: z.string(),
    updatedDate: z.string(),
    relatedCategory: z.string().optional(),
  }),
});

export const collections = { categories, products, guides };
