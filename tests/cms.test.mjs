import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { rowsToCmsPayload } from '../scripts/sync-cms-snapshot.mjs';

const HEADERS = [
  'Brand', 'Status', 'ShowInDates', 'Slug', 'Title', 'Tag', 'Subtitle',
  'Date', 'Timing', 'Location', 'Price', 'PriceNote', 'ShortDescription',
  'FullDescription', 'Quote', 'BulletsTitle', 'Bullets', 'TargetAudience',
  'WhatToBring', 'Catering', 'Hosts', 'DaysProgram', 'Testimonials',
  'ImageURL', 'HeroImageURL', 'PageURL', 'RegistrationURL', 'UpdatedAt'
];

test('rowsToCmsPayload parses full workshop details across NO, CZ, EN, SHE and hides drafts', () => {
  const rows = [
    HEADERS,
    [
      'NO', 'published', 'TRUE', 'ny-workshop-oslo', 'Ny Workshop Oslo', 'Helg',
      'Undertekst', '10.08.2027', '10:00-18:00', 'Oslo', '3 000 NOK', 'Depositum 50%',
      'Kort beskrivelse', 'Avsnitt 1\n\nAvsnitt 2', 'Et sitat', 'Du lærer:',
      'Punkt 1\nPunkt 2', 'Kvinner\nPar', 'Vannflaske\nNotatbok', 'Te og frukt',
      'Daniela Torp', 'Dag 1 | Intro\nDag 2 | Praksis', 'Fantastisk! | Anna',
      '/images/1.jpg', '/images/2.jpg', '', 'https://example.com/register', '2026-12-10T00:00:00Z'
    ],
    [
      'NO', 'draft', 'TRUE', 'utkast-workshop', 'Skjult Utkast', 'Draft',
      '', '12.08.2027', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''
    ],
    [
      'CZ', 'published', 'FALSE', 'praha-workshop', 'Praha Workshop', 'CZ',
      'Podtitul', '15.08.2027', '10-17', 'Praha', '4 500 Kč', '', 'Krátký popis',
      'Odstavec 1', '', '', 'Bod A', '', '', '', '', '', '', '', '', '', '', ''
    ]
  ];

  const payload = rowsToCmsPayload(rows);
  assert.equal(payload.version, 2);
  assert.equal(payload.workshops.NO.length, 1, 'Draft workshops must not be published');
  assert.equal(payload.NO.length, 1, 'Published workshop with ShowInDates=TRUE must appear in dates');
  assert.equal(payload.NO[0].url, '/workshops/ny-workshop-oslo');
  assert.match(payload.NO[0].text, /10\.08\.2027 - Ny Workshop Oslo \(3 000 NOK\)/);

  const noW = payload.workshops.NO[0];
  assert.deepEqual(noW.fullDescription, ['Avsnitt 1', 'Avsnitt 2']);
  assert.deepEqual(noW.bullets, ['Punkt 1', 'Punkt 2']);
  assert.deepEqual(noW.daysProgram, [
    { title: 'Dag 1', desc: 'Intro' },
    { title: 'Dag 2', desc: 'Praksis' }
  ]);
  assert.deepEqual(noW.testimonials, [{ quote: 'Fantastisk!', author: 'Anna' }]);
  assert.equal(noW.registrationUrl, 'https://example.com/register');

  assert.equal(payload.workshops.CZ.length, 1);
  assert.equal(payload.CZ.length, 0, 'ShowInDates=FALSE must exclude item from dates banner');
});

test('generated public/cms-v2-snapshot.json contains all 4 languages from Workshop Database v2', () => {
  const snapPath = path.resolve(process.cwd(), 'public/cms-v2-snapshot.json');
  assert.ok(fs.existsSync(snapPath), 'cms-v2-snapshot.json should exist');
  const snap = JSON.parse(fs.readFileSync(snapPath, 'utf8'));
  assert.equal(snap.version, 2);
  for (const brand of ['NO', 'CZ', 'EN', 'SHE']) {
    assert.ok(
      Array.isArray(snap.workshops[brand]) && snap.workshops[brand].length >= 1,
      `Expected at least 1 workshop in snapshot for ${brand}`
    );
    assert.ok(
      Array.isArray(snap[brand]) && snap[brand].length >= 1,
      `Expected at least 1 upcoming date in snapshot for ${brand}`
    );
  }
});
