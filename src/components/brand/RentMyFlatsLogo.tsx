interface RentMyFlatsLogoProps {
  variant?: 'default' | 'inverted' | 'letterhead';
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
}

export function RentMyFlatsLogo({
  variant = 'default',
  size = 'md',
  showTagline = true,
  className = '',
}: RentMyFlatsLogoProps) {
  const isInverted = variant === 'inverted';
  const navyColor = isInverted ? '#FAF8F4' : '#0E294B';
  const greenColor = isInverted ? '#4ADE80' : '#1E8E3E';
  const subColor = isInverted ? '#C9C1B3' : '#475569';

  const iconSize = size === 'sm' ? 'w-9 h-7' : size === 'lg' ? 'w-14 h-11' : 'w-11 h-8';
  const titleClass =
    size === 'sm'
      ? 'text-[19px] leading-none'
      : size === 'lg'
      ? 'text-3xl leading-none'
      : 'text-[22px] leading-none';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        viewBox="0 0 88 58"
        className={`${iconSize} shrink-0`}
        aria-hidden="true"
        fill="none"
      >
        {/* Left Navy Roof Wing */}
        <path d="M4 34L30 11L44 23H36L30 18L13 34H4Z" fill={navyColor} />
        {/* Right Green Roof Wing + Chimney */}
        <path d="M27 12L54 34H44L27 20V12Z" fill={greenColor} />
        <rect x="42" y="12" width="6" height="12" rx="1" fill={navyColor} />
        {/* 4-pane window under roof */}
        <rect x="25" y="26" width="4.5" height="4.5" fill={navyColor} />
        <rect x="31" y="26" width="4.5" height="4.5" fill={navyColor} />
        <rect x="25" y="32" width="4.5" height="4.5" fill={navyColor} />
        <rect x="31" y="32" width="4.5" height="4.5" fill={navyColor} />
        {/* Skyline Towers on right */}
        <rect x="57" y="23" width="6" height="20" fill={navyColor} />
        <rect x="65" y="16" width="7" height="27" fill={navyColor} />
        <rect x="74" y="21" width="6" height="22" fill={navyColor} />
        <rect x="67" y="20" width="2.5" height="3" fill={isInverted ? '#0E1B2A' : '#FFFFFF'} />
        <rect x="67" y="26" width="2.5" height="3" fill={isInverted ? '#0E1B2A' : '#FFFFFF'} />
        <rect x="67" y="32" width="2.5" height="3" fill={isInverted ? '#0E1B2A' : '#FFFFFF'} />
        {/* Signature Green Wave Swoosh */}
        <path
          d="M5 50C24 41 44 43 62 48C72 51 80 48 85 44C77 53 66 56 54 52C38 47 22 46 5 52V50Z"
          fill={greenColor}
        />
      </svg>

      <span className="flex flex-col">
        <span className={`font-bold tracking-tight ${titleClass}`}>
          <span style={{ color: navyColor }}>Rent My </span>
          <span style={{ color: greenColor }}>Flats</span>
        </span>
        {showTagline && (
          <span
            className="text-[10px] font-semibold tracking-[0.04em] mt-1 whitespace-nowrap"
            style={{ color: subColor }}
          >
            Rental Flats &amp; Property Management
          </span>
        )}
      </span>
    </span>
  );
}
