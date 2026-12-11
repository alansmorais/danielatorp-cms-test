/**
 * ============================================================================
 * DANIELA TORP & SHE ACADEMY - UNIFIED MULTI-LANGUAGE WORKSHOP CMS (v2)
 * ============================================================================
 * Spreadsheet: "Dani NO CZ COM" (1gzQMdtHZUAvDSJA8HPYLzPD26WD1104bMwKxhjLzc6I)
 * Default Tab: "Workshop Database v2" (safe sandbox tab — live tabs untouched)
 *
 * Web App Endpoints:
 *   GET <WEB_APP_URL>                       -> Renders Dashboard.html CMS UI
 *   GET <WEB_APP_URL>?api=json              -> Full JSON API (backward-compatible)
 *       Returns:
 *         {
 *           version: 2,
 *           updatedAt: "...",
 *           NO: [{ text, url, slug, ... }],   // Upcoming dates (legacy format)
 *           CZ: [...],
 *           EN: [...],
 *           SHE: [...],
 *           workshops: {                      // Full workshop details per brand
 *             NO: [{ id, slug, title, subtitle, fullDescription, bullets, ... }],
 *             CZ: [...],
 *             EN: [...],
 *             SHE: [...]
 *           }
 *         }
 *   GET <WEB_APP_URL>?api=workshops&lang=NO -> Full workshops for one brand
 * ============================================================================
 */

const SPREADSHEET_ID = '1gzQMdtHZUAvDSJA8HPYLzPD26WD1104bMwKxhjLzc6I';
const DB_SHEET_NAME = 'Workshop Database v2';
const LEGACY_SHEET_NAME = 'Workshop Database';
const DRIVE_FOLDER_NAME = 'Daniela Torp CMS Images';
const SUPPORTED_BRANDS = ['NO', 'CZ', 'EN', 'SHE'];

const HEADERS = [
  'Brand',
  'Status',
  'ShowInDates',
  'Slug',
  'Title',
  'Tag',
  'Subtitle',
  'Date',
  'Timing',
  'Location',
  'Price',
  'PriceNote',
  'ShortDescription',
  'FullDescription',
  'Quote',
  'BulletsTitle',
  'Bullets',
  'TargetAudience',
  'WhatToBring',
  'Catering',
  'Hosts',
  'DaysProgram',
  'Testimonials',
  'ImageURL',
  'HeroImageURL',
  'PageURL',
  'RegistrationURL',
  'UpdatedAt'
];

// ----------------------------------------------------------------------------
// HTTP ENTRYPOINT
// ----------------------------------------------------------------------------

function doGet(e) {
  const params = (e && e.parameter) || {};
  const apiMode = String(params.api || '').toLowerCase();

  if (apiMode === 'json' || apiMode === 'workshops') {
    const includeDrafts = params.includeDrafts === '1' || params.includeDrafts === 'true';
    const langFilter = String(params.lang || '').trim().toUpperCase();
    const payload = buildPublicPayload(includeDrafts, langFilter);

    return ContentService
      .createTextOutput(JSON.stringify(payload))
      .setMimeType(ContentService.MimeType.JSON);
  }

  return HtmlService
    .createHtmlOutputFromFile('Dashboard')
    .setTitle('Daniela Torp & SHE Academy – Workshop CMS')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// ----------------------------------------------------------------------------
// SPREADSHEET HELPERS
// ----------------------------------------------------------------------------

function getSpreadsheet() {
  try {
    const active = SpreadsheetApp.getActiveSpreadsheet();
    if (active) return active;
  } catch (err) {
    // Standalone script fallback
  }
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

function getOrCreateDbSheet() {
  const ss = getSpreadsheet();
  let sheet = ss.getSheetByName(DB_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(DB_SHEET_NAME);
  }

  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.getRange(1, 1, 1, HEADERS.length)
      .setFontWeight('bold')
      .setBackground('#ee5a7a')
      .setFontColor('#ffffff');
    sheet.setFrozenRows(1);
    sheet.setFrozenColumns(1);
  }
  return sheet;
}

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
    .map(function (line) { return line.trim(); })
    .filter(function (line) { return line.length > 0; });
}

function splitParagraphs(text) {
  return String(text || '')
    .split(/\r?\n\s*\r?\n/)
    .map(function (p) { return p.trim(); })
    .filter(function (p) { return p.length > 0; });
}

function parsePipePairs(text, firstKey, secondKey) {
  return splitLines(text).map(function (line) {
    const parts = line.split('|');
    const first = (parts[0] || '').trim();
    const second = parts.slice(1).join('|').trim();
    const obj = {};
    obj[firstKey] = first;
    obj[secondKey] = second;
    return obj;
  }).filter(function (item) {
    return item[firstKey] || item[secondKey];
  });
}

function parseBool(value, defaultValue) {
  if (typeof value === 'boolean') return value;
  const str = String(value === undefined || value === null ? '' : value).trim().toLowerCase();
  if (!str) return defaultValue;
  return str === 'true' || str === '1' || str === 'yes';
}

function rowToWorkshopObject(row, rowIndex) {
  const brand = String(row[0] || 'NO').trim().toUpperCase();
  const status = String(row[1] || 'published').trim().toLowerCase() || 'published';
  const showInDates = parseBool(row[2], true);
  const title = String(row[4] || '').trim();
  const rawSlug = String(row[3] || '').trim();
  const slug = rawSlug || slugify(title) || ('workshop-' + rowIndex);

  const imageUrl = String(row[23] || '').trim();
  const heroImageUrl = String(row[24] || '').trim() || imageUrl;
  const pageUrl = String(row[25] || '').trim();

  return {
    rowIndex: rowIndex,
    id: slug,
    brand: brand,
    status: status,
    showInDates: showInDates,
    slug: slug,
    title: title,
    tag: String(row[5] || '').trim(),
    subtitle: String(row[6] || '').trim(),
    date: String(row[7] || '').trim(),
    timing: String(row[8] || '').trim(),
    location: String(row[9] || '').trim(),
    price: String(row[10] || '').trim(),
    priceNote: String(row[11] || '').trim(),
    shortDescription: String(row[12] || '').trim(),
    fullDescriptionRaw: String(row[13] || '').trim(),
    fullDescription: splitParagraphs(row[13]),
    quote: String(row[14] || '').trim(),
    bulletsTitle: String(row[15] || '').trim(),
    bulletsRaw: String(row[16] || '').trim(),
    bullets: splitLines(row[16]),
    targetAudienceRaw: String(row[17] || '').trim(),
    targetAudience: splitLines(row[17]),
    whatToBringRaw: String(row[18] || '').trim(),
    whatToBring: splitLines(row[18]),
    catering: String(row[19] || '').trim(),
    hosts: String(row[20] || '').trim(),
    daysProgramRaw: String(row[21] || '').trim(),
    daysProgram: parsePipePairs(row[21], 'title', 'desc'),
    testimonialsRaw: String(row[22] || '').trim(),
    testimonials: parsePipePairs(row[22], 'quote', 'author'),
    imageUrl: imageUrl,
    heroImageUrl: heroImageUrl,
    pageUrl: pageUrl,
    registrationUrl: String(row[26] || '').trim(),
    updatedAt: String(row[27] || '').trim()
  };
}

function workshopDataToRow(data) {
  const brand = String(data.brand || 'NO').trim().toUpperCase();
  const status = String(data.status || 'published').trim().toLowerCase();
  const showInDates = data.showInDates === false || String(data.showInDates).toLowerCase() === 'false' ? 'FALSE' : 'TRUE';
  const title = String(data.title || '').trim();
  const slug = String(data.slug || '').trim() || slugify(title);

  return [
    brand,
    status,
    showInDates,
    slug,
    title,
    String(data.tag || '').trim(),
    String(data.subtitle || '').trim(),
    String(data.date || '').trim(),
    String(data.timing || '').trim(),
    String(data.location || '').trim(),
    String(data.price || '').trim(),
    String(data.priceNote || '').trim(),
    String(data.shortDescription || '').trim(),
    String(data.fullDescriptionRaw !== undefined ? data.fullDescriptionRaw : (data.fullDescription || '')).trim(),
    String(data.quote || '').trim(),
    String(data.bulletsTitle || '').trim(),
    String(data.bulletsRaw !== undefined ? data.bulletsRaw : (data.bullets || '')).trim(),
    String(data.targetAudienceRaw !== undefined ? data.targetAudienceRaw : (data.targetAudience || '')).trim(),
    String(data.whatToBringRaw !== undefined ? data.whatToBringRaw : (data.whatToBring || '')).trim(),
    String(data.catering || '').trim(),
    String(data.hosts || '').trim(),
    String(data.daysProgramRaw !== undefined ? data.daysProgramRaw : (data.daysProgram || '')).trim(),
    String(data.testimonialsRaw !== undefined ? data.testimonialsRaw : (data.testimonials || '')).trim(),
    String(data.imageUrl || '').trim(),
    String(data.heroImageUrl || '').trim(),
    String(data.pageUrl || '').trim(),
    String(data.registrationUrl || '').trim(),
    new Date().toISOString()
  ];
}

// ----------------------------------------------------------------------------
// PUBLIC JSON BUILDER (BACKWARD-COMPATIBLE + FULL DETAILS)
// ----------------------------------------------------------------------------

function buildDateLabel(w) {
  const parts = [];
  if (w.date) parts.push(w.date);
  if (w.title) parts.push(w.title);
  let label = parts.join(' - ');
  if (w.price && label.indexOf(w.price) === -1) {
    label = label ? (label + ' (' + w.price + ')') : w.price;
  }
  return label || w.title;
}

function buildPublicPayload(includeDrafts, langFilter) {
  const all = getWorkshops();
  const payload = {
    version: 2,
    updatedAt: new Date().toISOString(),
    NO: [],
    CZ: [],
    EN: [],
    SHE: [],
    workshops: {
      NO: [],
      CZ: [],
      EN: [],
      SHE: []
    }
  };

  all.forEach(function (w) {
    if (SUPPORTED_BRANDS.indexOf(w.brand) === -1) return;
    if (langFilter && w.brand !== langFilter) return;
    if (!includeDrafts && w.status !== 'published') return;

    payload.workshops[w.brand].push(w);

    if (w.showInDates) {
      const targetUrl = w.pageUrl || ('/workshops/' + w.slug);
      payload[w.brand].push({
        text: buildDateLabel(w),
        url: targetUrl,
        slug: w.slug,
        title: w.title,
        date: w.date,
        price: w.price,
        location: w.location,
        imageUrl: w.imageUrl
      });
    }
  });

  if (langFilter && SUPPORTED_BRANDS.indexOf(langFilter) !== -1) {
    return {
      version: 2,
      updatedAt: payload.updatedAt,
      lang: langFilter,
      dates: payload[langFilter],
      workshops: payload.workshops[langFilter]
    };
  }

  return payload;
}

// ----------------------------------------------------------------------------
// DASHBOARD SERVER FUNCTIONS (called via google.script.run)
// ----------------------------------------------------------------------------

function getWorkshops() {
  const sheet = getOrCreateDbSheet();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  const values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
  const list = [];

  for (var i = 0; i < values.length; i++) {
    const row = values[i];
    const hasContent = row.some(function (cell) { return String(cell || '').trim() !== ''; });
    if (!hasContent) continue;
    list.push(rowToWorkshopObject(row, i + 2));
  }

  return list;
}

function saveWorkshop(data) {
  const sheet = getOrCreateDbSheet();
  const rowValues = workshopDataToRow(data);
  const rowIndex = Number(data && data.rowIndex);

  if (rowIndex && rowIndex >= 2 && rowIndex <= sheet.getLastRow()) {
    sheet.getRange(rowIndex, 1, 1, HEADERS.length).setValues([rowValues]);
  } else {
    sheet.appendRow(rowValues);
  }

  return getWorkshops();
}

function deleteWorkshop(rowIndex) {
  const sheet = getOrCreateDbSheet();
  const idx = Number(rowIndex);
  if (idx >= 2 && idx <= sheet.getLastRow()) {
    sheet.deleteRow(idx);
  }
  return getWorkshops();
}

function duplicateWorkshop(rowIndex, targetBrand) {
  const sheet = getOrCreateDbSheet();
  const idx = Number(rowIndex);
  const brand = String(targetBrand || '').trim().toUpperCase();
  if (idx < 2 || idx > sheet.getLastRow() || SUPPORTED_BRANDS.indexOf(brand) === -1) {
    return getWorkshops();
  }

  const source = sheet.getRange(idx, 1, 1, HEADERS.length).getValues()[0];
  const copy = source.slice();
  copy[0] = brand;
  copy[1] = 'draft'; // Start copied translations as draft until reviewed
  copy[3] = slugify((source[3] || source[4] || 'workshop') + '-' + brand.toLowerCase());
  copy[27] = new Date().toISOString();
  sheet.appendRow(copy);

  return getWorkshops();
}

function uploadImageToDrive(base64Data, fileName, mimeType) {
  const folders = DriveApp.getFoldersByName(DRIVE_FOLDER_NAME);
  const folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(DRIVE_FOLDER_NAME);

  const decoded = Utilities.base64Decode(base64Data);
  const safeName = (new Date().getTime()) + '_' + String(fileName || 'workshop-image.jpg').replace(/[^a-zA-Z0-9._-]/g, '_');
  const blob = Utilities.newBlob(decoded, mimeType || 'image/jpeg', safeName);
  const file = folder.createFile(blob);

  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return 'https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=w1200';
}

/**
 * Optional one-click migration helper (run from Apps Script editor when ready)
 * Copies rows from the legacy "Workshop Database" tab into "Workshop Database v2"
 * without modifying or deleting the legacy tab.
 */
function migrateLegacyWorkshopDatabase() {
  const ss = getSpreadsheet();
  const legacy = ss.getSheetByName(LEGACY_SHEET_NAME);
  if (!legacy || legacy.getLastRow() < 2) {
    throw new Error('Legacy tab "' + LEGACY_SHEET_NAME + '" not found or empty.');
  }

  const v2 = getOrCreateDbSheet();
  const existing = getWorkshops();
  const existingKeys = {};
  existing.forEach(function (w) {
    existingKeys[(w.brand + '::' + w.title).toLowerCase()] = true;
  });

  const legacyRows = legacy.getRange(2, 1, legacy.getLastRow() - 1, Math.max(7, legacy.getLastColumn())).getValues();
  const toAppend = [];

  legacyRows.forEach(function (r) {
    const brand = String(r[0] || '').trim().toUpperCase();
    const title = String(r[1] || '').trim();
    if (!brand || !title) return;
    const key = (brand + '::' + title).toLowerCase();
    if (existingKeys[key]) return;

    const pageUrl = String(r[6] || '').trim();
    const slugMatch = pageUrl.match(/\/workshops\/([^/?#]+?)(?:\.html)?\/?$/i);
    const slug = slugMatch ? decodeURIComponent(slugMatch[1]) : slugify(title);

    toAppend.push(workshopDataToRow({
      brand: brand,
      status: 'published',
      showInDates: true,
      slug: slug,
      title: title,
      date: String(r[2] || '').trim(),
      price: String(r[3] || '').trim(),
      location: String(r[4] || '').trim(),
      imageUrl: String(r[5] || '').trim(),
      pageUrl: pageUrl
    }));
  });

  if (toAppend.length > 0) {
    v2.getRange(v2.getLastRow() + 1, 1, toAppend.length, HEADERS.length).setValues(toAppend);
  }
  return 'Migrated ' + toAppend.length + ' workshops into ' + DB_SHEET_NAME;
}
