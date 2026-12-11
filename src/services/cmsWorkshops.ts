import { useEffect, useState } from 'react';
import { Workshop } from '../types';
import { WORKSHOPS_DATA } from '../data/workshopsData';
import { DATES_API_URL, DEFAULT_NO_DATES, LiveDateItem } from './api';
import { getAssetUrl } from './assets';

export type CmsBrand = 'NO' | 'CZ' | 'EN' | 'SHE';

export interface CmsWorkshopRecord {
  id?: string;
  brand: CmsBrand;
  status?: string;
  showInDates?: boolean;
  slug: string;
  title: string;
  tag?: string;
  subtitle?: string;
  date?: string;
  timing?: string;
  location?: string;
  price?: string;
  priceNote?: string;
  shortDescription?: string;
  fullDescription?: string[];
  quote?: string;
  bulletsTitle?: string;
  bullets?: string[];
  targetAudience?: string[];
  whatToBring?: string[];
  catering?: string;
  hosts?: string;
  daysProgram?: { title: string; desc: string }[];
  testimonials?: { quote: string; author: string }[];
  imageUrl?: string;
  heroImageUrl?: string;
  pageUrl?: string;
  registrationUrl?: string;
  updatedAt?: string;
}

export interface CmsApiPayload {
  version?: number;
  updatedAt?: string;
  NO?: LiveDateItem[];
  CZ?: LiveDateItem[];
  EN?: LiveDateItem[];
  SHE?: LiveDateItem[];
  workshops?: Partial<Record<CmsBrand, CmsWorkshopRecord[]>>;
}

const DEFAULT_CARD_IMAGE = '/images/feminine-essence.jpg';
const DEFAULT_HERO_IMAGE = '/images/web-1920---workshop.jpg';

const BRAND_STORAGE_KEY = 'danielatorp_cms_test_brand';
const BRAND_CHANGE_EVENT = 'danielatorp-cms-brand-change';

export function getActiveCmsBrand(): CmsBrand {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get('cmsBrand')?.toUpperCase();
    if (fromQuery === 'NO' || fromQuery === 'CZ' || fromQuery === 'EN' || fromQuery === 'SHE') {
      return fromQuery;
    }
    const stored = window.localStorage.getItem(BRAND_STORAGE_KEY)?.toUpperCase();
    if (stored === 'NO' || stored === 'CZ' || stored === 'EN' || stored === 'SHE') {
      return stored;
    }
  }
  const envBrand = (import.meta.env.VITE_CMS_BRAND || 'NO').toUpperCase();
  if (envBrand === 'NO' || envBrand === 'CZ' || envBrand === 'EN' || envBrand === 'SHE') {
    return envBrand;
  }
  return 'NO';
}

export function setActiveCmsBrand(brand: CmsBrand): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(BRAND_STORAGE_KEY, brand);
  window.dispatchEvent(new CustomEvent(BRAND_CHANGE_EVENT, { detail: brand }));
}

export function useActiveCmsBrand(): [CmsBrand, (brand: CmsBrand) => void] {
  const [brand, setBrandState] = useState<CmsBrand>(getActiveCmsBrand);

  useEffect(() => {
    const handler = (event: Event) => {
      const next = (event as CustomEvent<CmsBrand>).detail;
      if (next) setBrandState(next);
    };
    window.addEventListener(BRAND_CHANGE_EVENT, handler);
    return () => window.removeEventListener(BRAND_CHANGE_EVENT, handler);
  }, []);

  const updateBrand = (next: CmsBrand) => {
    setActiveCmsBrand(next);
    setBrandState(next);
  };

  return [brand, updateBrand];
}

function resolveImage(url?: string, fallbackPath = DEFAULT_CARD_IMAGE): string {
  const cleaned = String(url || '').trim();
  if (!cleaned) return getAssetUrl(fallbackPath);
  if (/^(https?:|data:)/i.test(cleaned)) return cleaned;
  return getAssetUrl(cleaned);
}

export function cmsRecordToWorkshop(record: CmsWorkshopRecord): Workshop {
  const slug = record.slug.trim();
  const cardImage = resolveImage(record.imageUrl, DEFAULT_CARD_IMAGE);
  const heroImage = resolveImage(record.heroImageUrl || record.imageUrl, DEFAULT_HERO_IMAGE);
  const fullDesc =
    Array.isArray(record.fullDescription) && record.fullDescription.length > 0
      ? record.fullDescription
      : record.shortDescription
        ? [record.shortDescription]
        : [];

  return {
    id: record.id || slug,
    slug,
    brand: record.brand,
    title: record.title,
    tag: record.tag || 'Workshop',
    subtitle: record.subtitle || record.date || '',
    shortDescription: record.shortDescription || fullDesc[0] || record.subtitle || '',
    fullDescription: fullDesc,
    heroImage,
    cardImage,
    quote: record.quote || undefined,
    bulletsTitle: record.bulletsTitle || undefined,
    bullets: record.bullets && record.bullets.length > 0 ? record.bullets : undefined,
    targetAudience:
      record.targetAudience && record.targetAudience.length > 0 ? record.targetAudience : undefined,
    daysProgram:
      record.daysProgram && record.daysProgram.length > 0 ? record.daysProgram : undefined,
    date: record.date || undefined,
    location: record.location || 'Mer informasjon kommer',
    timing: record.timing || record.date || 'Tidspunkt annonseres',
    whatToBring:
      record.whatToBring && record.whatToBring.length > 0 ? record.whatToBring : undefined,
    catering: record.catering || undefined,
    priceNOK: record.price || undefined,
    priceCZK: record.price || '',
    priceNote: record.priceNote || undefined,
    testimonials:
      record.testimonials && record.testimonials.length > 0 ? record.testimonials : undefined,
    hosts: record.hosts || undefined,
    pageUrl: record.pageUrl || undefined,
    registrationUrl: record.registrationUrl || undefined,
    showInDates: record.showInDates !== false,
    source: 'cms',
  };
}

export function mergeWorkshopsForBrand(
  brand: CmsBrand,
  cmsRecords: CmsWorkshopRecord[],
  staticWorkshops: Workshop[] = WORKSHOPS_DATA
): Workshop[] {
  const published = cmsRecords.filter((r) => (r.status || 'published').toLowerCase() === 'published');

  if (brand !== 'NO') {
    return published.map(cmsRecordToWorkshop);
  }

  const staticBySlug = new Map<string, Workshop>();
  staticWorkshops.forEach((w) => {
    staticBySlug.set(w.slug.toLowerCase(), { ...w, source: 'static' });
  });

  const newFromCms: Workshop[] = [];

  published.forEach((record) => {
    const mapped = cmsRecordToWorkshop(record);
    const key = mapped.slug.toLowerCase();
    const existing = staticBySlug.get(key);

    if (existing) {
      staticBySlug.set(key, {
        ...existing,
        title: record.title || existing.title,
        tag: record.tag || existing.tag,
        subtitle: record.subtitle || existing.subtitle,
        shortDescription: record.shortDescription || existing.shortDescription,
        fullDescription:
          record.fullDescription && record.fullDescription.length > 0
            ? record.fullDescription
            : existing.fullDescription,
        heroImage: record.heroImageUrl ? mapped.heroImage : existing.heroImage,
        cardImage: record.imageUrl ? mapped.cardImage : existing.cardImage,
        quote: record.quote || existing.quote,
        bulletsTitle: record.bulletsTitle || existing.bulletsTitle,
        bullets: record.bullets && record.bullets.length > 0 ? record.bullets : existing.bullets,
        targetAudience:
          record.targetAudience && record.targetAudience.length > 0
            ? record.targetAudience
            : existing.targetAudience,
        daysProgram:
          record.daysProgram && record.daysProgram.length > 0
            ? record.daysProgram
            : existing.daysProgram,
        date: record.date || existing.date,
        location: record.location || existing.location,
        timing: record.timing || existing.timing,
        whatToBring:
          record.whatToBring && record.whatToBring.length > 0
            ? record.whatToBring
            : existing.whatToBring,
        catering: record.catering || existing.catering,
        priceNOK: record.price || existing.priceNOK,
        priceNote: record.priceNote || existing.priceNote,
        testimonials:
          record.testimonials && record.testimonials.length > 0
            ? record.testimonials
            : existing.testimonials,
        hosts: record.hosts || existing.hosts,
        pageUrl: record.pageUrl || existing.pageUrl,
        registrationUrl: record.registrationUrl || existing.registrationUrl,
        showInDates: record.showInDates !== false,
        source: 'cms',
      });
    } else {
      newFromCms.push(mapped);
    }
  });

  return [...newFromCms, ...Array.from(staticBySlug.values())];
}

export function buildDatesFromCms(
  brand: CmsBrand,
  payload: CmsApiPayload | null
): LiveDateItem[] {
  const fromBrandArray = payload?.[brand];
  if (Array.isArray(fromBrandArray) && fromBrandArray.length > 0) {
    return fromBrandArray
      .map((item: any) => {
        if (typeof item === 'string') return { text: item.trim(), url: '' };
        return {
          text: String(item?.text || item?.title || '').trim(),
          url: String(item?.url || item?.pageUrl || (item?.slug ? `/workshops/${item.slug}` : '')).trim(),
        };
      })
      .filter((item) => item.text.length > 0);
  }

  const cmsList = payload?.workshops?.[brand] || [];
  const derived = cmsList
    .filter((w) => (w.status || 'published') === 'published' && w.showInDates !== false)
    .map((w) => {
      const label = [w.date, w.title].filter(Boolean).join(' - ');
      const withPrice = w.price && !label.includes(w.price) ? `${label} (${w.price})` : label;
      return {
        text: withPrice || w.title,
        url: w.pageUrl || `/workshops/${w.slug}`,
      };
    });

  if (derived.length > 0) return derived;
  return brand === 'NO' ? DEFAULT_NO_DATES : [];
}

let cachedPayloadPromise: Promise<{ payload: CmsApiPayload | null; sourceLabel: string }> | null = null;

export async function fetchCmsPayload(forceRefresh = false): Promise<{
  payload: CmsApiPayload | null;
  sourceLabel: string;
}> {
  if (!forceRefresh && cachedPayloadPromise) {
    return cachedPayloadPromise;
  }

  cachedPayloadPromise = (async () => {
    const configuredUrl = (import.meta.env.VITE_CMS_API_URL || '').trim();
    const primaryUrl = configuredUrl || DATES_API_URL;

    // 1. Try primary Apps Script URL (if deployed with v2 Code.gs, it includes payload.workshops)
    try {
      const res = await fetch(primaryUrl);
      if (res.ok) {
        const data = (await res.json()) as CmsApiPayload;
        if (data && data.workshops && data.version && data.version >= 2) {
          return { payload: data, sourceLabel: 'Live Apps Script CMS v2' };
        }
        // If live Apps Script is still v1 (only dates, no full workshops object),
        // load our Workshop Database v2 snapshot and merge live v1 dates with v2 full workshops.
        try {
          const snapRes = await fetch(getAssetUrl('/cms-v2-snapshot.json'));
          if (snapRes.ok) {
            const snap = (await snapRes.json()) as CmsApiPayload;
            const mergedPayload: CmsApiPayload = {
              version: 2,
              updatedAt: snap.updatedAt,
              workshops: snap.workshops,
              NO: [...(snap.NO || []), ...(Array.isArray(data.NO) ? data.NO : [])],
              CZ: [...(snap.CZ || []), ...(Array.isArray(data.CZ) ? data.CZ : [])],
              EN: [...(snap.EN || []), ...(Array.isArray(data.EN) ? data.EN : [])],
              SHE: [...(snap.SHE || []), ...(Array.isArray(data.SHE) ? data.SHE : [])],
            };
            return {
              payload: mergedPayload,
              sourceLabel: 'Workshop Database v2 Snapshot + Live v1 Dates',
            };
          }
        } catch {
          // Fall through to v1 payload
        }
        return { payload: data, sourceLabel: 'Live Apps Script v1' };
      }
    } catch {
      // Network unavailable -> try local Workshop Database v2 snapshot
    }

    try {
      const snapRes = await fetch(getAssetUrl('/cms-v2-snapshot.json'));
      if (snapRes.ok) {
        const snap = (await snapRes.json()) as CmsApiPayload;
        return { payload: snap, sourceLabel: 'Workshop Database v2 Snapshot' };
      }
    } catch {
      // Fall back to static defaults
    }

    return { payload: null, sourceLabel: 'Static Fallback' };
  })();

  return cachedPayloadPromise;
}

export function useCmsWorkshops(overrideBrand?: CmsBrand) {
  const [activeBrand] = useActiveCmsBrand();
  const brand = overrideBrand || activeBrand;

  const [workshops, setWorkshops] = useState<Workshop[]>(() =>
    brand === 'NO' ? WORKSHOPS_DATA.map((w) => ({ ...w, source: 'static' })) : []
  );
  const [dates, setDates] = useState<LiveDateItem[]>(() => (brand === 'NO' ? DEFAULT_NO_DATES : []));
  const [loading, setLoading] = useState(true);
  const [sourceLabel, setSourceLabel] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    fetchCmsPayload()
      .then(({ payload, sourceLabel: label }) => {
        if (cancelled) return;
        const brandRecords = payload?.workshops?.[brand] || [];
        setWorkshops(mergeWorkshopsForBrand(brand, brandRecords, WORKSHOPS_DATA));
        setDates(buildDatesFromCms(brand, payload));
        setSourceLabel(label);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setWorkshops(brand === 'NO' ? WORKSHOPS_DATA : []);
        setDates(brand === 'NO' ? DEFAULT_NO_DATES : []);
        setSourceLabel('Static Fallback');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [brand]);

  const getWorkshopBySlug = (slug: string): Workshop | undefined => {
    const clean = slug.replace(/\.html$/i, '').toLowerCase();
    return workshops.find((w) => w.slug.toLowerCase() === clean || w.id.toLowerCase() === clean);
  };

  return {
    brand,
    workshops,
    dates,
    loading,
    sourceLabel,
    getWorkshopBySlug,
  };
}
