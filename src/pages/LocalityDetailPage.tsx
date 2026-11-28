import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Building2, Check, MapPin } from 'lucide-react';
import { useSiteConfig } from '../context/SiteConfigContext';
import { getLocalitiesForCity, slugify } from '../utils/listingLogic';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { Button } from '../components/ui/Button';
import { SampleBadge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { ListingCard } from '../components/listings/ListingCard';

export function LocalityDetailPage() {
  const { citySlug = '', areaSlug = '' } = useParams();
  const { cities, localities, publishedListings: listings, listingsLoading: loading } =
    useSiteConfig();

  const city = useMemo(
    () => cities.find((c) => c.slug === citySlug.toLowerCase() && c.enabled),
    [cities, citySlug]
  );

  const siblingLocalities = useMemo(
    () => (city ? getLocalitiesForCity(localities, city.slug, { onlyEnabled: true }) : []),
    [localities, city]
  );

  const locality = useMemo(
    () => siblingLocalities.find((l) => l.slug === areaSlug.toLowerCase()),
    [siblingLocalities, areaSlug]
  );

  useDocumentTitle(
    locality && city ? `Flats in ${locality.name}, ${city.name}` : 'Locality Not Found',
    locality?.description || undefined
  );

  const matchingListings = useMemo(() => {
    if (!city || !locality) return [];
    return listings.filter(
      (l) =>
        l.status === 'published' &&
        (l.citySlug || slugify(l.city)) === city.slug &&
        (l.localitySlug || slugify(l.locality)) === locality.slug
    );
  }, [listings, city, locality]);

  if (!city || !locality) {
    return (
      <div className="max-w-[960px] mx-auto px-6 py-16">
        <EmptyState
          icon={<MapPin className="w-6 h-6" aria-hidden="true" />}
          title="Locality not available"
          description="This locality is either not mapped to this city or currently disabled."
          action={
            <Link to={city ? `/cities/${city.slug}` : '/cities'}>
              <Button variant="primary">
                {city ? `Back to ${city.name}` : 'Browse cities'}
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-10 lg:py-14 space-y-12">
      <div>
        <div className="flex flex-wrap items-center gap-2 text-sm text-[var(--muted)]">
          <Link to="/cities" className="inline-flex items-center gap-1.5 hover:text-[var(--ink)]">
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Cities
          </Link>
          <span>/</span>
          <Link to={`/cities/${city.slug}`} className="hover:text-[var(--ink)]">
            {city.name}
          </Link>
          <span>/</span>
          <span className="text-[var(--ink)] font-medium">{locality.name}</span>
        </div>

        <div className="mt-5 flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[var(--stone)]">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                {city.name}, {city.state}
                {locality.postalCodes.length > 0 ? ` · PIN ${locality.postalCodes.join(', ')}` : ''}
              </p>
              {locality.isSample && <SampleBadge label="Editable Sample Locality" />}
            </div>
            <h1 className="mt-2 font-display text-3xl sm:text-5xl font-medium text-[var(--ink)]">
              Flats in {locality.name}
            </h1>
            <p className="mt-3 text-base text-[var(--muted)] leading-relaxed">
              {locality.description}
            </p>
          </div>
          <Link
            to={`/properties?city=${encodeURIComponent(city.slug)}&area=${encodeURIComponent(locality.slug)}`}
          >
            <Button variant="accent">
              Filter {locality.name} flats
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Neighbourhood Highlights */}
      {locality.highlights.length > 0 && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {locality.highlights.map((h) => (
            <div
              key={h}
              className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-4 flex items-center gap-3 text-sm text-[var(--ink)]"
            >
              <Check className="w-4 h-4 text-[var(--accent)] shrink-0" aria-hidden="true" />
              <span>{h}</span>
            </div>
          ))}
        </section>
      )}

      {/* Matching Published Flats */}
      <section>
        <h2 className="font-display text-2xl font-medium text-[var(--ink)] mb-6">
          Published flats in {locality.name} ({loading ? '…' : matchingListings.length})
        </h2>

        {!loading && matchingListings.length === 0 ? (
          <EmptyState
            icon={<Building2 className="w-6 h-6" aria-hidden="true" />}
            title={`No published flats in ${locality.name} yet`}
            description={`View other areas in ${city.name} or submit your own property in ${locality.name}.`}
            action={
              <div className="flex flex-wrap justify-center gap-3">
                <Link to={`/cities/${city.slug}`}>
                  <Button variant="secondary">Explore {city.name}</Button>
                </Link>
                <Link to="/my-listings/new">
                  <Button variant="primary">List a flat here</Button>
                </Link>
              </div>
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

      {/* Sibling Localities in the Same City */}
      {siblingLocalities.length > 1 && (
        <section className="pt-8 border-t border-[var(--stone)]">
          <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted)] mb-3">
            Other enabled areas in {city.name}
          </h2>
          <div className="flex flex-wrap gap-2">
            {siblingLocalities
              .filter((l) => l.slug !== locality.slug)
              .map((other) => (
                <Link
                  key={other.id}
                  to={`/areas/${city.slug}/${other.slug}`}
                  className="px-3 py-1.5 rounded-[4px] border border-[var(--stone)] bg-[var(--paper-elevated)] text-xs font-medium text-[var(--ink-soft)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors"
                >
                  {other.name}
                </Link>
              ))}
          </div>
        </section>
      )}
    </div>
  );
}
