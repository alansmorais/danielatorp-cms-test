import React from 'react';
import { CmsBrand, useActiveCmsBrand, useCmsWorkshops } from '../services/cmsWorkshops';

const BRANDS: { code: CmsBrand; label: string }[] = [
  { code: 'NO', label: '🇳🇴 NO (.no)' },
  { code: 'CZ', label: '🇨🇿 CZ (.cz)' },
  { code: 'EN', label: '🇬🇧 EN (.com)' },
  { code: 'SHE', label: '👑 SHE Academy' },
];

export const CmsSandboxBar: React.FC = () => {
  const [activeBrand, setActiveBrand] = useActiveCmsBrand();
  const { workshops, sourceLabel } = useCmsWorkshops(activeBrand);
  const cmsCount = workshops.filter((w) => w.source === 'cms').length;

  return (
    <div className="bg-neutral-900 text-white text-xs py-2 px-4 border-b border-neutral-800">
      <div className="max-w-[1180px] mx-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-[#2ecc71]" />
          <span className="font-medium tracking-wide uppercase text-[11px] text-neutral-300">
            GitHub CMS Test
          </span>
          <span className="text-neutral-400 hidden sm:inline">
            · {sourceLabel || 'Loading...'} ({cmsCount} live from GitHub)
          </span>
          <a
            href="https://alansmorais.github.io/danielatorp-cms-data/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#fda4af] hover:underline font-medium ml-1"
          >
            Open Live Dashboard ↗
          </a>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-neutral-400 mr-1">Preview site language:</span>
          {BRANDS.map((b) => (
            <button
              key={b.code}
              type="button"
              onClick={() => setActiveBrand(b.code)}
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                activeBrand === b.code
                  ? 'bg-[#ee5a7a] text-white'
                  : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
