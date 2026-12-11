/**
 * Generates public/cms-v2-snapshot.json from the Google Sheet "Workshop Database v2"
 * in the exact JSON format served by apps-script-cms/Code.gs (?api=json).
 *
 * Used for sandbox testing before deploying Code.gs v2 to Google Apps Script,
 * and as a fast fallback if Apps Script is temporarily unreachable.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const SPREADSHEET_ID = process.env.CMS_SPREADSHEET_ID || '1gzQMdtHZUAvDSJA8HPYLzPD26WD1104bMwKxhjLzc6I';
const SHEET_RANGE = "'Workshop Database v2'!A1:AB200";
const SUPPORTED_BRANDS = ['NO', 'CZ', 'EN', 'SHE'];

function slugify(input) {
  return String(input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/æ/gi, 'ae')
    .replace(/ø/gi, 'o')
    .replace(/å/gi, 'a')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function splitLines(text) {
  return String(text || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function splitParagraphs(text) {
  return String(text || '')
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function parsePipePairs(text, firstKey, secondKey) {
  return splitLines(text)
    .map((line) => {
      const parts = line.split('|');
      return {
        [firstKey]: (parts[0] || '').trim(),
        [secondKey]: parts.slice(1).join('|').trim(),
      };
    })
    .filter((item) => item[firstKey] || item[secondKey]);
}

function parseBool(value, defaultValue = true) {
  const str = String(value ?? '').trim().toLowerCase();
  if (!str) return defaultValue;
  return str === 'true' || str === '1' || str === 'yes';
}

function buildDateLabel(w) {
  const base = [w.date, w.title].filter(Boolean).join(' - ');
  if (w.price && !base.includes(w.price)) {
    return base ? `${base} (${w.price})` : w.price;
  }
  return base || w.title;
}

export function rowsToCmsPayload(rows) {
  const payload = {
    version: 2,
    updatedAt: new Date().toISOString(),
    NO: [],
    CZ: [],
    EN: [],
    SHE: [],
    workshops: { NO: [], CZ: [], EN: [], SHE: [] },
  };

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i] || [];
    if (!row.some((cell) => String(cell ?? '').trim() !== '')) continue;

    const brand = String(row[0] || 'NO').trim().toUpperCase();
    if (!SUPPORTED_BRANDS.includes(brand)) continue;

    const status = String(row[1] || 'published').trim().toLowerCase() || 'published';
    if (status !== 'published') continue;

    const showInDates = parseBool(row[2], true);
    const title = String(row[4] || '').trim();
    const slug = String(row[3] || '').trim() || slugify(title) || `workshop-${i + 1}`;
    const imageUrl = String(row[23] || '').trim();
    const heroImageUrl = String(row[24] || '').trim() || imageUrl;
    const pageUrl = String(row[25] || '').trim();

    const workshop = {
      rowIndex: i + 1,
      id: slug,
      brand,
      status,
      showInDates,
      slug,
      title,
      tag: String(row[5] || '').trim(),
      subtitle: String(row[6] || '').trim(),
      date: String(row[7] || '').trim(),
      timing: String(row[8] || '').trim(),
      location: String(row[9] || '').trim(),
      price: String(row[10] || '').trim(),
      priceNote: String(row[11] || '').trim(),
      shortDescription: String(row[12] || '').trim(),
      fullDescription: splitParagraphs(row[13]),
      quote: String(row[14] || '').trim(),
      bulletsTitle: String(row[15] || '').trim(),
      bullets: splitLines(row[16]),
      targetAudience: splitLines(row[17]),
      whatToBring: splitLines(row[18]),
      catering: String(row[19] || '').trim(),
      hosts: String(row[20] || '').trim(),
      daysProgram: parsePipePairs(row[21], 'title', 'desc'),
      testimonials: parsePipePairs(row[22], 'quote', 'author'),
      imageUrl,
      heroImageUrl,
      pageUrl,
      registrationUrl: String(row[26] || '').trim(),
      updatedAt: String(row[27] || '').trim(),
    };

    payload.workshops[brand].push(workshop);

    if (showInDates) {
      payload[brand].push({
        text: buildDateLabel(workshop),
        url: pageUrl || `/workshops/${slug}`,
        slug,
        title,
        date: workshop.date,
        price: workshop.price,
        location: workshop.location,
        imageUrl,
      });
    }
  }

  return payload;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const raw = execFileSync('gsheets', ['readonly', 'read', SPREADSHEET_ID, SHEET_RANGE, '--json'], {
    encoding: 'utf8',
  });
  const parsed = JSON.parse(raw);
  const rows = Array.isArray(parsed) ? parsed : parsed.values || [];
  const payload = rowsToCmsPayload(rows);
  const outPath = path.resolve(process.cwd(), 'public/cms-v2-snapshot.json');
  fs.writeFileSync(outPath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  console.log(
    `Synced Workshop Database v2 snapshot -> ${outPath} (NO:${payload.workshops.NO.length}, CZ:${payload.workshops.CZ.length}, EN:${payload.workshops.EN.length}, SHE:${payload.workshops.SHE.length})`
  );
}
