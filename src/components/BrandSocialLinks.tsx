import { STORE_INFO } from '../lib/brand';

interface BrandSocialLinksProps {
  variant?: 'sidebar' | 'nota' | 'light';
}

function InstagramIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

function TikTokIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  );
}

export function BrandSocialLinks({ variant = 'sidebar' }: BrandSocialLinksProps) {
  if (variant === 'sidebar') {
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <a
          href={STORE_INFO.instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[10.5px] text-slate-300 hover:text-pink-300 transition-colors"
        >
          <InstagramIcon className="w-3 h-3 shrink-0" />
          <span>{STORE_INFO.instagramHandle}</span>
        </a>
        <a
          href={STORE_INFO.tiktokUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[10.5px] text-slate-300 hover:text-sky-300 transition-colors"
        >
          <TikTokIcon className="w-3 h-3 shrink-0" />
          <span>{STORE_INFO.tiktokHandle}</span>
        </a>
      </div>
    );
  }

  if (variant === 'nota') {
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-600">
        <a
          href={STORE_INFO.instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 hover:text-slate-900"
        >
          <InstagramIcon className="w-3 h-3 shrink-0" />
          <span>IG: {STORE_INFO.instagramHandle}</span>
        </a>
        <a
          href={STORE_INFO.tiktokUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 hover:text-slate-900"
        >
          <TikTokIcon className="w-3 h-3 shrink-0" />
          <span>TikTok: {STORE_INFO.tiktokHandle}</span>
        </a>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-slate-600">
      <a
        href={STORE_INFO.instagramUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 hover:text-pink-700 transition-colors"
      >
        <InstagramIcon className="w-3.5 h-3.5 shrink-0" />
        <span>Instagram {STORE_INFO.instagramHandle}</span>
      </a>
      <a
        href={STORE_INFO.tiktokUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 hover:text-slate-900 transition-colors"
      >
        <TikTokIcon className="w-3.5 h-3.5 shrink-0" />
        <span>TikTok {STORE_INFO.tiktokHandle}</span>
      </a>
    </div>
  );
}
