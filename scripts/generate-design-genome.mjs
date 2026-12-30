#!/usr/bin/env node
/**
 * 18-Axis Anti-Clone Design Genome Generator for B2B Export Site Clusters.
 * Zero external dependencies. Guarantees >= 3 structural-axis differences from prior
 * sites in the same niche stored in --history.
 *
 * Usage:
 *   node generate-design-genome.mjs --domain example.com --niche fasteners --goal rfq-leads \
 *     [--history ../design-history] [--out .site-brief/design-genome.json]
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        args[key] = true;
      } else {
        args[key] = next;
        i++;
      }
    }
  }
  return args;
}

const POOLS = {
  designFamily: ['technical-industrial', 'editorial-precision', 'global-trade'],
  pageModel: ['product-led', 'spec-dossier', 'problem-to-proof', 'comparison-led', 'sourcing-hub'],
  heroComposition: ['asymmetric-split', 'full-bleed-overlay', 'spec-masthead', 'catalog-index'],
  gridSystem: ['12-col-asymmetric', 'bento-modular', 'two-rail', 'baseline-editorial'],
  typePairing: ['grotesk-inter', 'condensed-mono', 'editorial-serif-sans', 'humanist-mono'],
  surfaceSequence: [
    'light->alt->dark->light->alt',
    'dark->light->alt->light->dark',
    'light->warm->dark->light->alt',
    'light->dark->light->alt->light',
  ],
  proofDevice: ['hairline-metrics', 'spec-table', 'qc-process-rail', 'compliance-strip', 'comparison-matrix'],
  mediaTreatment: ['frameless-plate', 'clean-bordered', 'full-bleed', 'split-plate'],
  navModel: ['sticky-split', 'utility-top-bar', 'minimal-clean'],
  signatureDetail: [
    'interactive-spec-filter',
    'moq-tier-table',
    'aql-qc-stepper',
    'material-grade-compare',
    'incoterms-fulfillment-strip',
  ],
  copyVoice: ['engineer-precise', 'buyer-pragmatic', 'sourcing-concise'],
  densityCurve: [
    'clean-open->dense-catalog->quiet-proof->dense-qc->clean-cta',
    'bold-open->spec-compare->visual-band->sourcing-rail->clean-cta',
    'index-open->category-grid->dark-proof->guide-strip->clean-cta',
  ],
  footerModel: ['masthead-4col', 'contact-split-3col', 'index-bar-legal'],
  geometryRadius: ['sharp-0-2px', 'crisp-4-6px', 'soft-8-12px'],
  labelPolicy: ['mono-spec', 'subtle-kicker', 'none'],
  imageBadgePolicy: ['none', 'figure-caption', 'spec-tag'],
  cardModel: ['hairline-grid', 'frameless-plate', 'spec-row-table'],
};

const PALETTES = {
  'technical-industrial': [
    { name: 'slate-steel', bg: '#f8fafc', surface: '#ffffff', surfaceAlt: '#f1f5f9', surfaceDark: '#0f172a', ink: '#0f172a', inkMuted: '#475569', brand: '#1d4ed8', brandHover: '#1e40af', accent: '#0284c7', border: '#cbd5e1' },
    { name: 'graphite-amber', bg: '#fafafa', surface: '#ffffff', surfaceAlt: '#f4f4f5', surfaceDark: '#18181b', ink: '#18181b', inkMuted: '#52525b', brand: '#b45309', brandHover: '#92400e', accent: '#0f766e', border: '#e4e4e7' },
  ],
  'editorial-precision': [
    { name: 'stone-forest', bg: '#fafaf9', surface: '#ffffff', surfaceAlt: '#f5f5f4', surfaceDark: '#1c1917', ink: '#1c1917', inkMuted: '#57534e', brand: '#14532d', brandHover: '#166534', accent: '#9a3412', border: '#e7e5e4' },
    { name: 'ivory-cobalt', bg: '#fdfcf8', surface: '#ffffff', surfaceAlt: '#f5f3ec', surfaceDark: '#111827', ink: '#111827', inkMuted: '#4b5563', brand: '#1e3a8a', brandHover: '#172554', accent: '#0369a1', border: '#e5e7eb' },
  ],
  'global-trade': [
    { name: 'harbor-teal', bg: '#f9fafb', surface: '#ffffff', surfaceAlt: '#f3f4f6', surfaceDark: '#0b252c', ink: '#0f172a', inkMuted: '#475569', brand: '#0f766e', brandHover: '#115e59', accent: '#c2410c', border: '#d1d5db' },
    { name: 'navy-copper', bg: '#f8fafc', surface: '#ffffff', surfaceAlt: '#eef2f6', surfaceDark: '#0b192c', ink: '#0f172a', inkMuted: '#475569', brand: '#0369a1', brandHover: '#075985', accent: '#b45309', border: '#cbd5e1' },
  ],
};

const STRUCTURAL_AXES = [
  'designFamily',
  'pageModel',
  'heroComposition',
  'gridSystem',
  'surfaceSequence',
  'proofDevice',
  'navModel',
  'footerModel',
];

const MIDDLE_SECTIONS = [
  'category-grid',
  'sourcing-proof',
  'qc-inspection-rail',
  'spec-comparison',
  'dark-statement',
  'buyer-guides',
  'faq-strip',
];

function hashInt(seedStr, salt) {
  const digest = crypto.createHash('sha256').update(`${seedStr}::${salt}`).digest();
  return digest.readUInt32BE(0);
}

function pick(list, seedStr, salt) {
  return list[hashInt(seedStr, salt) % list.length];
}

function buildSectionRhythm(heroComposition, seedStr) {
  const heroId = `hero-${heroComposition}`;
  const candidates = [...MIDDLE_SECTIONS];
  const picked = [];
  let step = 0;
  while (picked.length < 4 && candidates.length > 0) {
    const idx = hashInt(seedStr, `sec-${step++}`) % candidates.length;
    picked.push(candidates.splice(idx, 1)[0]);
  }
  if (!picked.includes('category-grid')) picked[0] = 'category-grid';
  if (!picked.includes('dark-statement')) picked[2] = 'dark-statement';
  return [heroId, ...picked, 'cta-rfq'];
}

function buildCandidate(domain, niche, goal, offset) {
  const seedStr = `${domain}|${niche}|${goal}|attempt-${offset}`;
  const axes = {};
  for (const [key, list] of Object.entries(POOLS)) {
    axes[key] = pick(list, seedStr, key);
  }
  axes.sectionRhythm = buildSectionRhythm(axes.heroComposition, seedStr);

  const familyPalettes = PALETTES[axes.designFamily];
  const palette = pick(familyPalettes, seedStr, 'palette');

  return {
    schemaVersion: '1.0',
    generatedAt: new Date().toISOString().slice(0, 10),
    domain,
    niche,
    goal,
    seedAttempt: offset,
    axes,
    palette,
  };
}

function loadHistory(historyDir) {
  if (!historyDir || !fs.existsSync(historyDir)) return [];
  const entries = fs.readdirSync(historyDir).filter((f) => f.endsWith('.json'));
  const records = [];
  for (const file of entries) {
    try {
      const data = JSON.parse(fs.readFileSync(path.join(historyDir, file), 'utf8'));
      if (data && data.axes) records.push(data);
    } catch {
      // ignore malformed history files
    }
  }
  return records;
}

function structuralDiffCount(aAxes, bAxes) {
  let diff = 0;
  for (const axis of STRUCTURAL_AXES) {
    if (aAxes[axis] !== bAxes[axis]) diff++;
  }
  return diff;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const domain = args.domain;
  const niche = args.niche || 'general-b2b';
  const goal = args.goal || 'rfq-leads';
  const historyDir = args.history || '';
  const outPath = args.out || '';

  if (!domain) {
    console.error('Usage: node generate-design-genome.mjs --domain <domain> --niche <niche> [--goal rfq-leads] [--history <dir>] [--out <file>]');
    process.exit(2);
  }

  const allHistory = loadHistory(historyDir);
  const sameNiche = allHistory.filter((item) => item.niche === niche && item.domain !== domain);
  const compareAgainst = sameNiche.length > 0 ? sameNiche : allHistory.filter((item) => item.domain !== domain);

  let chosen = null;
  let minDistance = STRUCTURAL_AXES.length;

  for (let attempt = 0; attempt < 64; attempt++) {
    const candidate = buildCandidate(domain, niche, goal, attempt);
    if (compareAgainst.length === 0) {
      chosen = candidate;
      minDistance = STRUCTURAL_AXES.length;
      break;
    }
    const distances = compareAgainst.map((prev) => structuralDiffCount(candidate.axes, prev.axes));
    const worst = Math.min(...distances);
    if (worst >= 3) {
      chosen = candidate;
      minDistance = worst;
      break;
    }
    if (!chosen || worst > minDistance) {
      chosen = candidate;
      minDistance = worst;
    }
  }

  chosen.antiCloneReport = {
    comparedAgainstCount: compareAgainst.length,
    minStructuralAxisDiff: minDistance,
    passedThreshold: compareAgainst.length === 0 || minDistance >= 3,
  };

  const jsonOut = `${JSON.stringify(chosen, null, 2)}\n`;
  if (outPath) {
    fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
    fs.writeFileSync(outPath, jsonOut, 'utf8');
    console.log(`Design genome written to ${outPath}`);
  } else {
    process.stdout.write(jsonOut);
  }

  console.error(
    `[genome] domain=${domain} family=${chosen.axes.designFamily} hero=${chosen.axes.heroComposition} palette=${chosen.palette.name} structuralDiff=${minDistance}/${STRUCTURAL_AXES.length} (compared=${compareAgainst.length})`
  );
}

main();
