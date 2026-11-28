import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, Search } from 'lucide-react';
import { useSiteConfig } from '../context/SiteConfigContext';
import { getEnabledCities, getLocalitiesForCity, sanitizeSafeUrl, slugify } from '../utils/listingLogic';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { SampleBadge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';

export function CitiesPage() {
  const { settings, cities, localities, usingSampleLocations, publishedListings: listings } =
    useSiteConfig();
  useDocumentTitle(
    'Active Cities & Localities',
    `Explore enabled cities and residential neighbourhoods served by ${settings.siteName}.`
  );

  const [queryText, setQueryText] = useState('');

  const enabledCities = useMemo(() => {
    const base = getEnabledCities(cities);
    const q = queryText.trim().toLowerCase();
    if (!q) return base;
    return base.filter((city) => {
      const cityAreas = getLocalitiesForCity(localities, city.slug, { onlyEnabled: true });
      return (
        city.name.toLowerCase().includes(q) ||
        city.state.toLowerCase().includes(q) ||
        cityAreas.some((a) => a.name.toLowerCase().includes(q))
      );
    });
  }, [cities, localities, queryText]);

  return (
    <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-10 lg:py-16 space-y-10">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[var(--stone)]">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
              {settings.siteName} · Location Directory
            </p>
            {usingSampleLocations && <SampleBadge label="Editable Sample Markets" />}
          </div>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-medium text-[var(--ink)]">
            Browse flats by city &amp; locality
          </h1>
          <p className="mt-3 text-base text-[var(--muted)] leading-relaxed">
            Only cities and localities actively enabled by our administrators are displayed here.
            Select a city to view its neighbourhoods and published residences.
          </p>
        </div>

        <div className="relative w-full lg:w-80">
          <Search
            className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <label htmlFor="cities-search" className="sr-only">
            Search cities or localities
          </label>
          <input
            id="cities-search"
            type="search"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Filter city or locality…"
            className="w-full h-11 pl-9 pr-3 rounded-[4px] border border-[var(--stone)] bg-[var(--paper-elevated)] text-sm text-[var(--ink)]"
          />
        </div>
      </div>

      {enabledCities.length === 0 ? (
        <EmptyState
          icon={<MapPin className="w-6 h-6" aria-hidden="true" />}
          title="No matching cities found"
          description="Try another city or locality keyword, or enable additional markets in Admin → Cities."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
          {enabledCities.map((city) => {
            const areas = getLocalitiesForCity(localities, city.slug, { onlyEnabled: true });
            const flatCount = listings.filter(
              (l) => l.status === 'published' && (l.citySlug || slugify(l.city)) === city.slug
            ).length;

            return (
              <article
                key={city.id}
                className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] overflow-hidden flex flex-col justify-between card-lift"
              >
                <div>
                  <Link
                    to={`/cities/${city.slug}`}
                    className="block relative aspect-[16/8] bg-[var(--stone)]/40 overflow-hidden"
                  >
                    <img
                      src={sanitizeSafeUrl(city.heroImageUrl) || '/images/flat-1.jpg'}
                      alt={`${city.name} skyline and residences`}
                      className="w-full h-full object-cover"
                    />
                    {city.isSample && (
                      <span className="absolute top-3 left-3 px-2 py-0.5 rounded-[3px] text-[10px] font-semibold uppercase bg-[#0E1B2A]/85 text-white">
                        Editable Sample City
                      </span>
                    )}
                  </Link>
                  <div className="p-6">
                    <div className="flex items-baseline justify-between gap-4">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
                          {city.state}, {city.country}
                        </p>
                        <h2 className="mt-1 font-display text-2xl font-medium text-[var(--ink)]">
                          <Link to={`/cities/${city.slug}`} className="hover:text-[var(--accent)]">
                            {city.name}
                          </Link>
                        </h2>
                      </div>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-[var(--ink)] tabular-nums shrink-0">
                        {flatCount} {flatCount === 1 ? 'flat' : 'flats'}
                      </span>
                    </div>

                    <p className="mt-3 text-sm text-[var(--muted)] leading-relaxed">
                      {city.description}
                    </p>

                    {areas.length > 0 && (
                      <div className="mt-4 pt-4 border-t border-[var(--stone)]">
                        <p className="text-xs font-semibold uppercase tracking-[0.05em] text-[var(--muted)] mb-2">
                          Enabled Localities ({areas.length})
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {areas.map((area) => (
                            <Link
                              key={area.id}
                              to={`/areas/${city.slug}/${area.slug}`}
                              className="px-2.5 py-1 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-xs font-medium text-[var(--ink-soft)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors"
                            >
                              {area.name}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-6 py-4 border-t border-[var(--stone)] flex items-center justify-between gap-3">
                  <Link
                    to={`/cities/${city.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)] hover:underline"
                  >
                    Open {city.name} guide
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                  <Link
                    to={`/properties?city=${encodeURIComponent(city.slug)}`}
                    className="text-xs font-semibold text-[var(--muted)] hover:text-[var(--ink)]"
                  >
                    Filter listings
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
