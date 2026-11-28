import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Building2, MapPin } from 'lucide-react';
import { useSiteConfig } from '../context/SiteConfigContext';
import { getLocalitiesForCity, slugify } from '../utils/listingLogic';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { Button } from '../components/ui/Button';
import { SampleBadge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { ListingCard } from '../components/listings/ListingCard';

export function CityDetailPage() {
  const { citySlug = '' } = useParams();
  const { cities, localities, publishedListings: listings, listingsLoading: loading } =
    useSiteConfig();

  const city = useMemo(
    () => cities.find((c) => c.slug === citySlug.toLowerCase() && c.enabled),
    [cities, citySlug]
  );

  const cityLocalities = useMemo(
    () => (city ? getLocalitiesForCity(localities, city.slug, { onlyEnabled: true }) : []),
    [localities, city]
  );

  useDocumentTitle(
    city ? `Flats in ${city.name}` : 'City Not Found',
    city?.seoDescription || undefined
  );

  const matchingListings = useMemo(() => {
    if (!city) return [];
    return listings.filter(
      (l) => l.status === 'published' && (l.citySlug || slugify(l.city)) === city.slug
    );
  }, [listings, city]);

  if (!city) {
    return (
      <div className="max-w-[960px] mx-auto px-6 py-16">
        <EmptyState
          icon={<MapPin className="w-6 h-6" aria-hidden="true" />}
          title="City not available"
          description="This city is either not configured or currently disabled by the site administrator."
          action={
            <Link to="/cities">
              <Button variant="primary">Browse enabled cities</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-10 lg:py-14 space-y-12">
      <div>
        <Link
          to="/cities"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--muted)] hover:text-[var(--ink)]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          All cities
        </Link>

        <div className="mt-5 flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[var(--stone)]">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                {city.state}, {city.country}
              </p>
              {city.isSample && <SampleBadge label="Editable Sample City" />}
            </div>
            <h1 className="mt-2 font-display text-3xl sm:text-5xl font-medium text-[var(--ink)]">
              Flats in {city.name}
            </h1>
            <p className="mt-3 text-base text-[var(--muted)] leading-relaxed">{city.description}</p>
          </div>
          <Link to={`/properties?city=${encodeURIComponent(city.slug)}`}>
            <Button variant="accent">
              Search all {city.name} flats
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Enabled Localities Grid */}
      <section aria-labelledby="localities-heading">
        <div className="flex items-baseline justify-between gap-4 mb-5">
          <div>
            <h2 id="localities-heading" className="font-display text-2xl font-medium text-[var(--ink)]">
              Active localities in {city.name} ({cityLocalities.length})
            </h2>
            <p className="text-xs text-[var(--muted)] mt-1">
              Showing only enabled localities mapped to {city.name}.
            </p>
          </div>
        </div>

        {cityLocalities.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">
            No localities are enabled for {city.name} yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {cityLocalities.map((loc) => {
              const locCount = matchingListings.filter(
                (l) => (l.localitySlug || slugify(l.locality)) === loc.slug
              ).length;
              return (
                <Link
                  key={loc.id}
                  to={`/areas/${city.slug}/${loc.slug}`}
                  className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-4 hover:border-[var(--accent)] transition-colors flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-lg font-medium text-[var(--ink)]">
                        {loc.name}
                      </h3>
                      <span className="text-xs font-semibold text-[var(--muted)] tabular-nums">
                        {locCount}
                      </span>
                    </div>
                    {loc.postalCodes.length > 0 && (
                      <p className="text-[11px] font-mono-num text-[var(--muted)] mt-0.5">
                        PIN: {loc.postalCodes.join(', ')}
                      </p>
                    )}
                    <p className="mt-2 text-xs text-[var(--muted)] line-clamp-2 leading-relaxed">
                      {loc.description}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)]">
                    View area
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Published Listings in this City */}
      <section aria-labelledby="city-flats-heading" className="pt-8 border-t border-[var(--stone)]">
        <h2 id="city-flats-heading" className="font-display text-2xl font-medium text-[var(--ink)] mb-6">
          Published flats in {city.name} ({loading ? '…' : matchingListings.length})
        </h2>

        {!loading && matchingListings.length === 0 ? (
          <EmptyState
            icon={<Building2 className="w-6 h-6" aria-hidden="true" />}
            title={`No published flats in ${city.name} yet`}
            description="Building owners can submit a flat in this city, or browse other active cities."
            action={
              <Link to="/my-listings/new">
                <Button variant="primary">List a flat in {city.name}</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {matchingListings.map((flat) => (
              <ListingCard key={flat.id} listing={flat} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
