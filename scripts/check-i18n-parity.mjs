#!/usr/bin/env node
/**
 * check-i18n-parity.mjs
 * Enforces strict 1-to-1 structural & translation parity across locales (default: en, de, zh)
 * in Astro Content Collections (src/content/{categories,products,guides}/*.md) and
 * multilingual UI copy registries (src/data/site-copy*.ts).
 *
 * Usage:
 *   node check-i18n-parity.mjs [--root .] [--locales en,de,zh]
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const args = process.argv.slice(2);
const rootIdx = args.indexOf('--root');
const locIdx = args.indexOf('--locales');
const ROOT = path.resolve(rootIdx >= 0 ? args[rootIdx + 1] : process.cwd());
const locales = (locIdx >= 0 ? args[locIdx + 1] : 'en,de,zh')
  .split(',')
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);
const extraLocales = locales.filter((l) => l !== 'en');

const requireFromRoot = createRequire(path.join(ROOT, 'package.json'));
let yaml;
try {
  yaml = requireFromRoot('js-yaml');
} catch {
  console.error('ERR check-i18n-parity.mjs requires "js-yaml" in the project node_modules (included with Astro).');
  process.exit(1);
}

const errors = [];
const fail = (msg) => errors.push(msg);

function readFrontmatter(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) {
    fail(`${path.relative(ROOT, filePath)}: missing YAML frontmatter`);
    return null;
  }
  try {
    return yaml.load(match[1]);
  } catch (err) {
    fail(`${path.relative(ROOT, filePath)}: invalid YAML frontmatter (${err.message})`);
    return null;
  }
}

function cap(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function localeField(loc, baseField) {
  return loc === 'en' ? baseField : `${loc}${cap(baseField)}`;
}

function requireLocalizedStrings(obj, baseFields, rel) {
  for (const base of baseFields) {
    if (!(base in obj)) continue;
    for (const loc of locales) {
      const key = localeField(loc, base);
      const val = obj?.[key];
      if (typeof val !== 'string' || !val.trim()) {
        fail(`${rel}: missing or empty string field "${key}"`);
      }
    }
  }
}

function checkSectionParity(data, rel) {
  const enSecs = data.enSections;
  if (!Array.isArray(enSecs)) return;
  if (enSecs.length === 0) {
    fail(`${rel}: enSections cannot be empty`);
    return;
  }
  for (const loc of extraLocales) {
    const key = `${loc}Sections`;
    const locSecs = data[key];
    if (!Array.isArray(locSecs)) {
      fail(`${rel}: missing array "${key}"`);
      continue;
    }
    if (locSecs.length !== enSecs.length) {
      fail(`${rel}: section count mismatch (enSections=${enSecs.length}, ${key}=${locSecs.length})`);
      continue;
    }
    for (let i = 0; i < enSecs.length; i++) {
      const e = enSecs[i];
      const o = locSecs[i];
      if (!o?.heading || !String(o.heading).trim()) {
        fail(`${rel} ${key}[${i}]: missing heading`);
      }
      if ((e.paragraphs || []).length !== (o.paragraphs || []).length) {
        fail(`${rel} section[${i}] paragraph count mismatch (en vs ${loc})`);
      }
      if ((e.bullets || []).length !== (o.bullets || []).length) {
        fail(`${rel} section[${i}] bullet count mismatch (en vs ${loc})`);
      }
      if (Boolean(e.table) !== Boolean(o.table)) {
        fail(`${rel} section[${i}] table presence mismatch (en vs ${loc})`);
      } else if (e.table && (e.table.rows || []).length !== (o.table.rows || []).length) {
        fail(`${rel} section[${i}] table row count mismatch (en vs ${loc})`);
      }
    }
  }
}

const localizedSlugRegistry = new Map();
function checkUniqueLocalizedSlugs(data, rel) {
  for (const loc of extraLocales) {
    const slugKey = `${loc}Slug`;
    const val = data?.[slugKey];
    if (!val) continue;
    const mapKey = `${loc}:${val}`;
    if (localizedSlugRegistry.has(mapKey)) {
      fail(`Duplicate ${slugKey} "${val}" between ${localizedSlugRegistry.get(mapKey)} and ${rel}`);
    }
    localizedSlugRegistry.set(mapKey, rel);
  }
}

function scanCollection(collectionName, baseStringFields, baseArrayFields = []) {
  const dir = path.join(ROOT, 'src/content', collectionName);
  if (!fs.existsSync(dir)) return 0;
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md'));
  for (const file of files) {
    const full = path.join(dir, file);
    const rel = path.relative(ROOT, full);
    const data = readFrontmatter(full);
    if (!data) continue;
    requireLocalizedStrings(data, baseStringFields, rel);
    checkUniqueLocalizedSlugs(data, rel);
    checkSectionParity(data, rel);

    for (const arrBase of baseArrayFields) {
      const enArr = data[arrBase];
      if (!Array.isArray(enArr)) continue;
      for (const loc of extraLocales) {
        const locKey = localeField(loc, arrBase);
        const locArr = data[locKey];
        if (!Array.isArray(locArr) || locArr.length !== enArr.length) {
          fail(`${rel}: ${arrBase}/${locKey} array length mismatch (en=${enArr.length}, ${loc}=${Array.isArray(locArr) ? locArr.length : 'missing'})`);
        }
      }
    }
  }
  return files.length;
}

const catCount = scanCollection('categories', ['title', 'description', 'geoSummary', 'constructionType', 'standardRange', 'moqSummary']);
const prodCount = scanCollection(
  'products',
  ['title', 'seoTitle', 'description', 'geoSummary', 'material', 'standard', 'moq', 'leadTime', 'packaging', 'targetBuyers', 'auUkNote'],
  ['specs', 'customOptions', 'faqs'],
);
const guideCount = scanCollection('guides', ['title', 'seoTitle', 'description', 'geoSummary']);

// Scan src/data/site-copy*.ts for empty locale strings
const dataDir = path.join(ROOT, 'src/data');
if (fs.existsSync(dataDir)) {
  const copyFiles = fs.readdirSync(dataDir).filter((f) => /^site-copy.*\.ts$/.test(f));
  const locPattern = new RegExp(`\\b(${locales.join('|')}):\\s*['"\`]\\s*['"\`]`, 'g');
  for (const f of copyFiles) {
    const full = path.join(dataDir, f);
    const src = fs.readFileSync(full, 'utf8');
    const emptyMatches = src.match(locPattern);
    if (emptyMatches) {
      fail(`src/data/${f}: found ${emptyMatches.length} empty locale string(s): ${emptyMatches.join(', ')}`);
    }
  }
}

if (errors.length > 0) {
  console.error(`i18n parity check FAILED (${errors.length} issue(s)):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(
  `i18n parity check PASSED (${locales.join(' / ').toUpperCase()}): ${catCount} categories, ${prodCount} products, ${guideCount} guides, and UI copy registries are 1-to-1 aligned.`,
);
