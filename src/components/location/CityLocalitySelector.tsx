import { useMemo } from 'react';
import { ChevronDown, MapPin } from 'lucide-react';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { getEnabledCities, getLocalitiesForCity } from '../../utils/listingLogic';
import type { CityRecord, LocalityRecord } from '../../types';

interface CityLocalitySelectorProps {
  citySlug: string;
  localitySlug: string;
  onChange: (selection: {
    citySlug: string;
    localitySlug: string;
    city?: CityRecord;
    locality?: LocalityRecord;
  }) => void;
  allowAllCities?: boolean;
  allowAllLocalities?: boolean;
  cityLabel?: string;
  localityLabel?: string;
  layout?: 'row' | 'stack';
  idPrefix?: string;
}

export function CityLocalitySelector({
  citySlug,
  localitySlug,
  onChange,
  allowAllCities = true,
  allowAllLocalities = true,
  cityLabel = 'City',
  localityLabel = 'Locality / Area',
  layout = 'row',
  idPrefix = 'loc-filter',
}: CityLocalitySelectorProps) {
  const { cities, localities } = useSiteConfig();

  const enabledCities = useMemo(() => getEnabledCities(cities), [cities]);
  const selectedCity = useMemo(
    () => enabledCities.find((c) => c.slug === citySlug) || undefined,
    [enabledCities, citySlug]
  );

  const cityLocalities = useMemo(() => {
    if (!citySlug) return [];
    return getLocalitiesForCity(localities, citySlug, { onlyEnabled: true });
  }, [localities, citySlug]);

  const handleCityChange = (nextCitySlug: string) => {
    const nextCity = enabledCities.find((c) => c.slug === nextCitySlug);
    // Reset locality whenever city changes so cross-city pairings are impossible
    onChange({
      citySlug: nextCitySlug,
      localitySlug: '',
      city: nextCity,
      locality: undefined,
    });
  };

  const handleLocalityChange = (nextLocSlug: string) => {
    const nextLoc = cityLocalities.find((l) => l.slug === nextLocSlug);
    onChange({
      citySlug,
      localitySlug: nextLocSlug,
      city: selectedCity,
      locality: nextLoc,
    });
  };

  const containerClass =
    layout === 'row' ? 'grid grid-cols-1 sm:grid-cols-2 gap-3' : 'space-y-3';

  return (
    <div className={containerClass}>
      <div className="min-w-0">
        <label
          htmlFor={`${idPrefix}-city`}
          className="block text-xs font-medium text-[var(--muted)] mb-1.5"
        >
          {cityLabel}
        </label>
        <div className="relative">
          <MapPin
            className="w-4 h-4 text-[var(--accent)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <select
            id={`${idPrefix}-city`}
            value={citySlug}
            onChange={(e) => handleCityChange(e.target.value)}
            className="w-full min-w-0 h-11 pl-9 pr-8 rounded-[6px] border border-[var(--stone)] bg-[var(--paper-elevated)] text-sm text-[var(--ink)] appearance-none cursor-pointer truncate"
          >
            {allowAllCities && <option value="">All enabled cities</option>}
            {!allowAllCities && <option value="">Select a city…</option>}
            {enabledCities.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name} ({c.state})
              </option>
            ))}
          </select>
          <ChevronDown
            className="w-4 h-4 text-[var(--muted)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
        </div>
      </div>

      <div className="min-w-0">
        <label
          htmlFor={`${idPrefix}-locality`}
          className="block text-xs font-medium text-[var(--muted)] mb-1.5"
        >
          {localityLabel}
        </label>
        <div className="relative">
          <select
            id={`${idPrefix}-locality`}
            value={localitySlug}
            disabled={!citySlug || cityLocalities.length === 0}
            onChange={(e) => handleLocalityChange(e.target.value)}
            className="w-full min-w-0 h-11 px-3 pr-8 rounded-[6px] border border-[var(--stone)] bg-[var(--paper-elevated)] text-sm text-[var(--ink)] appearance-none cursor-pointer truncate disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {!citySlug ? (
              <option value="">Choose a city first</option>
            ) : cityLocalities.length === 0 ? (
              <option value="">No enabled localities</option>
            ) : (
              <>
                {allowAllLocalities && (
                  <option value="">All areas in {selectedCity?.name || 'city'}</option>
                )}
                {!allowAllLocalities && <option value="">Select a locality…</option>}
                {cityLocalities.map((loc) => (
                  <option key={loc.id} value={loc.slug}>
                    {loc.name}
                    {loc.postalCodes[0] ? ` (${loc.postalCodes[0]})` : ''}
                  </option>
                ))}
              </>
            )}
          </select>
          <ChevronDown
            className="w-4 h-4 text-[var(--muted)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
        </div>
      </div>
    </div>
  );
}
