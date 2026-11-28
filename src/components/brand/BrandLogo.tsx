import { useSiteConfig } from '../../context/SiteConfigContext';
import { sanitizeSafeUrl } from '../../utils/listingLogic';
import { RentMyFlatsLogo } from './RentMyFlatsLogo';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  inverted?: boolean;
  inverse?: boolean;
}

export function BrandLogo({
  size = 'md',
  showTagline = false,
  inverted = false,
  inverse = false,
}: BrandLogoProps) {
  const { settings } = useSiteConfig();
  const safeLogoUrl = sanitizeSafeUrl(settings.logoUrl);
  const isInverted = inverted || inverse;

  // If admin uploaded a custom logo, render it cleanly alongside active siteName
  if (safeLogoUrl) {
    const imgHeight = size === 'sm' ? 'h-7' : size === 'lg' ? 'h-12' : 'h-9';
    return (
      <div className="inline-flex items-center gap-2.5 select-none">
        <img
          src={safeLogoUrl}
          alt={settings.siteName}
          className={`${imgHeight} w-auto object-contain rounded-[3px]`}
        />
        <div className="leading-tight">
          <span
            className={`font-display font-semibold tracking-tight block ${
              size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg'
            } ${isInverted ? 'text-white' : 'text-[var(--ink)]'}`}
          >
            {settings.siteName}
          </span>
          {showTagline && (
            <span
              className={`block text-[11px] font-medium truncate max-w-[260px] ${
                isInverted ? 'text-white/75' : 'text-[var(--muted)]'
              }`}
            >
              {settings.tagline}
            </span>
          )}
        </div>
      </div>
    );
  }

  // Only render Rent My Flats artwork when the admin explicitly selected that brand preset
  if (settings.activeBrandPreset === 'rent_my_flats') {
    return (
      <RentMyFlatsLogo
        size={size}
        showTagline={showTagline}
        variant={isInverted ? 'inverted' : 'default'}
      />
    );
  }

  // Canonical VTB Buildings architectural monogram & editorial wordmark
  const markSize = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-12 h-12' : 'w-9 h-9';
  const titleSize =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl sm:text-[26px]' : 'text-lg';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${markSize} rounded-[4px] flex items-center justify-center shrink-0 ${
          isInverted
            ? 'bg-white text-[#0E1B2A]'
            : 'bg-[var(--ink)] text-[var(--paper)]'
        }`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 32 32" className="w-5 h-5" fill="none">
          <path
            d="M5 26V11.5L13.5 6V26M13.5 14L23 9.5V26M23 16.5L27 14.5V26M3 26H29"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="8.5" y="13" width="2" height="2" fill="var(--accent)" />
          <rect x="8.5" y="18" width="2" height="2" fill="var(--accent)" />
          <rect x="17" y="15.5" width="2.2" height="2.2" fill="var(--accent)" />
          <rect x="17" y="20" width="2.2" height="2.2" fill="var(--accent)" />
        </svg>
      </div>
      <div className="leading-none">
        <span
          className={`font-display font-semibold tracking-tight block ${titleSize} ${
            isInverted ? 'text-white' : 'text-[var(--ink)]'
          }`}
        >
          {settings.siteName}
        </span>
        {showTagline && (
          <span
            className={`block text-[11px] font-medium mt-1 truncate max-w-[260px] ${
              isInverted ? 'text-white/75' : 'text-[var(--muted)]'
            }`}
          >
            {settings.tagline}
          </span>
        )}
      </div>
    </div>
  );
}
