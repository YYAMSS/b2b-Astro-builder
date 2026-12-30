#!/usr/bin/env node
/**
 * Facts Ledger Validator, Exporter & Built-HTML Leak Scanner.
 * Zero external dependencies.
 *
 * Usage:
 *   node check-facts.mjs <facts.json> [--export src/data/company.json] [--scan-dist dist]
 */

import fs from 'node:fs';
import path from 'node:path';

const VALID_MODELS = new Set(['trading', 'factory', 'hybrid']);
const VALID_STATUSES = new Set(['verified', 'client_confirmed', 'pending', 'conflict', 'rejected']);
const PUBLISHABLE = new Set(['verified', 'client_confirmed']);

function parseArgs(argv) {
  const result = { positional: [] };
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i];
    if (t.startsWith('--')) {
      const k = t.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        result[k] = true;
      } else {
        result[k] = next;
        i++;
      }
    } else {
      result.positional.push(t);
    }
  }
  return result;
}

function collectHtmlFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectHtmlFiles(full, out);
    else if (entry.isFile() && entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

function stripHtml(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const factsPath = args.positional[0];
  if (!factsPath) {
    console.error('Usage: node check-facts.mjs <facts.json> [--export src/data/company.json] [--scan-dist dist]');
    process.exit(2);
  }
  if (!fs.existsSync(factsPath)) {
    console.error(`FAIL: facts file not found: ${factsPath}`);
    process.exit(2);
  }

  let data;
  try {
    data = JSON.parse(fs.readFileSync(factsPath, 'utf8'));
  } catch (err) {
    console.error(`FAIL: invalid JSON in ${factsPath}: ${err.message}`);
    process.exit(2);
  }

  const errors = [];
  const warnings = [];
  const published = {};
  const blockedValues = [];
  const publishedDisplays = new Set();

  const businessModel = data.business_model || 'trading';
  if (!VALID_MODELS.has(businessModel)) {
    errors.push(`Invalid business_model "${businessModel}". Expected one of: trading, factory, hybrid.`);
  }

  const facts = data.facts;
  if (!facts || typeof facts !== 'object' || Array.isArray(facts)) {
    errors.push('Missing top-level "facts" object.');
  } else {
    const today = new Date().toISOString().slice(0, 10);
    for (const [id, entry] of Object.entries(facts)) {
      if (!entry || typeof entry !== 'object') {
        errors.push(`Fact "${id}" must be an object.`);
        continue;
      }
      if (!VALID_STATUSES.has(entry.status)) {
        errors.push(`Fact "${id}" has invalid status "${entry.status}".`);
        continue;
      }
      if (entry.status === 'conflict') {
        errors.push(`Conflict fact "${id}" must be resolved before build.`);
      }
      if (entry.expires_at && entry.expires_at < today && PUBLISHABLE.has(entry.status)) {
        warnings.push(`Fact "${id}" expired on ${entry.expires_at} — renew or mark pending.`);
      }
      if (PUBLISHABLE.has(entry.status)) {
        if (entry.value === undefined || entry.value === null || entry.value === '') {
          errors.push(`Publishable fact "${id}" has empty value.`);
          continue;
        }
        if (!entry.source) {
          warnings.push(`Publishable fact "${id}" is missing a "source" field.`);
        }
        const display = entry.display !== undefined ? String(entry.display) : String(entry.value);
        published[id] = {
          value: entry.value,
          display,
          status: entry.status,
          source: entry.source || '',
        };
        publishedDisplays.add(display.toLowerCase());
        publishedDisplays.add(String(entry.value).toLowerCase());
      } else {
        if (entry.status === 'pending') {
          warnings.push(`Pending fact "${id}" will remain hidden until verified.`);
        }
        if (entry.value && String(entry.value).trim().length >= 4) {
          blockedValues.push({ id, status: entry.status, value: String(entry.value).trim() });
        }
      }
    }
  }

  // Export clean company.json
  if (args.export && errors.length === 0) {
    const exportPayload = {
      business_model: businessModel,
      exported_at: new Date().toISOString().slice(0, 10),
      published_count: Object.keys(published).length,
      pending_ids: Object.entries(facts || {})
        .filter(([, v]) => v && v.status === 'pending')
        .map(([k]) => k),
      facts: published,
    };
    fs.mkdirSync(path.dirname(path.resolve(args.export)), { recursive: true });
    fs.writeFileSync(args.export, `${JSON.stringify(exportPayload, null, 2)}\n`, 'utf8');
    console.log(`OK  Exported ${exportPayload.published_count} verified facts -> ${args.export} (model=${businessModel})`);
  }

  // Optional built-HTML scan
  if (args['scan-dist']) {
    const distDir = args['scan-dist'];
    const htmlFiles = collectHtmlFiles(distDir);
    const claimRe = /\b(\d{2,}\+?\s*(?:years?|countries|clients|factories|employees|sqm|m²|%|hours?))\b/gi;
    for (const file of htmlFiles) {
      const rel = path.relative(distDir, file);
      const text = stripHtml(fs.readFileSync(file, 'utf8'));
      for (const blocked of blockedValues) {
        if (text.includes(blocked.value)) {
          errors.push(`Leaked ${blocked.status} fact "${blocked.id}" (${blocked.value}) in ${rel}`);
        }
      }
      const matches = text.match(claimRe) || [];
      for (const raw of new Set(matches)) {
        const lower = raw.toLowerCase();
        const matched = [...publishedDisplays].some((d) => d.includes(lower) || lower.includes(d));
        if (!matched) {
          warnings.push(`Unsourced numeric claim "${raw}" in ${rel} — verify in facts.json or remove.`);
        }
      }
    }
  }

  for (const w of warnings) console.log(`WARN ${w}`);
  for (const e of errors) console.error(`FAIL ${e}`);

  if (errors.length > 0) {
    console.error(`Facts check failed with ${errors.length} blocker(s).`);
    process.exit(1);
  }
  console.log(`OK  Facts check passed (${Object.keys(published).length} publishable, ${warnings.length} warning(s)).`);
}

main();
