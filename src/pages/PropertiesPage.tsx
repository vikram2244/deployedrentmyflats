import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronDown, ChevronUp, SlidersHorizontal, X, Building2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import {
  AMENITY_OPTIONS,
  FURNISHING_OPTIONS,
  PROPERTY_TYPE_OPTIONS,
  type FurnishingStatus,
  type PropertyFilters,
  type PropertyType,
} from '../types';
import {
  DEFAULT_FILTERS,
  filterAndSortListings,
  filtersToSearchParams,
  getEnabledListingTypes,
  paginateItems,
  parseFiltersFromSearchParams,
} from '../utils/listingLogic';
import { formatPrice } from '../utils/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { Button } from '../components/ui/Button';
import { FilterChip } from '../components/ui/FilterChip';
import { EmptyState } from '../components/ui/EmptyState';
import { ListingCardSkeleton } from '../components/ui/Skeleton';
import { Pagination } from '../components/ui/Pagination';
import { ListingCard } from '../components/listings/ListingCard';
import { CityLocalitySelector } from '../components/location/CityLocalitySelector';

const PAGE_SIZE = 24;

export function PropertiesPage() {
  const {
    settings,
    cities,
    localities,
    publishedListings: allListings,
    listingsLoading: loading,
    refreshSiteConfig,
  } = useSiteConfig();
  const { isAdmin } = useAuth();

  useDocumentTitle(
    'Browse Flats & Apartments',
    `Search and filter verified flats by city, locality, price range, bedrooms, property type, and amenities on ${settings.siteName}.`
  );

  const [searchParams, setSearchParams] = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [filters, setFilters] = useState<PropertyFilters>(() =>
    parseFiltersFromSearchParams(searchParams)
  );
  const [page, setPage] = useState(1);

  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    location: true,
    price: true,
    rooms: true,
    type: true,
    furnishing: true,
    amenities: true,
  });

  useEffect(() => {
    setFilters(parseFiltersFromSearchParams(searchParams));
    setPage(1);
  }, [searchParams]);

  const loadListings = async () => {
    setError(null);
    try {
      await refreshSiteConfig(isAdmin);
    } catch {
      setError('Unable to load listings right now. Please try again.');
    }
  };

  const enabledListingTypes = useMemo(() => getEnabledListingTypes(settings), [settings]);

  const applyFiltersToUrl = (next: PropertyFilters) => {
    setFilters(next);
    setPage(1);
    setSearchParams(filtersToSearchParams(next), { replace: true });
  };

  const resetAllFilters = () => {
    applyFiltersToUrl(DEFAULT_FILTERS);
    setMobileFiltersOpen(false);
  };

  const filteredListings = useMemo(
    () =>
      filterAndSortListings(allListings, filters, {
        onlyPublished: true,
        enabledListingTypes,
      }),
    [allListings, filters, enabledListingTypes]
  );

  const paginated = useMemo(
    () => paginateItems(filteredListings, page, PAGE_SIZE),
    [filteredListings, page]
  );

  const toggleSection = (key: string) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const togglePropertyType = (pt: PropertyType) => {
    const exists = filters.propertyTypes.includes(pt);
    const nextTypes = exists
      ? filters.propertyTypes.filter((t) => t !== pt)
      : [...filters.propertyTypes, pt];
    applyFiltersToUrl({ ...filters, propertyTypes: nextTypes });
  };

  const toggleAmenity = (amenity: string) => {
    const exists = filters.amenities.includes(amenity);
    const nextAmenities = exists
      ? filters.amenities.filter((a) => a !== amenity)
      : [...filters.amenities, amenity];
    applyFiltersToUrl({ ...filters, amenities: nextAmenities });
  };

  const selectedCityObj = cities.find((c) => c.slug === filters.citySlug);
  const selectedLocalityObj = localities.find((l) => l.slug === filters.localitySlug);

  // Build active filter chips
  const activeChips: { key: string; label: string; remove: () => void }[] = [];
  if (filters.citySlug) {
    activeChips.push({
      key: 'city',
      label: `City: ${selectedCityObj?.name || filters.citySlug}`,
      remove: () => applyFiltersToUrl({ ...filters, citySlug: '', localitySlug: '' }),
    });
  }
  if (filters.localitySlug) {
    activeChips.push({
      key: 'area',
      label: `Area: ${selectedLocalityObj?.name || filters.localitySlug}`,
      remove: () => applyFiltersToUrl({ ...filters, localitySlug: '' }),
    });
  }
  if (filters.query.trim()) {
    activeChips.push({
      key: 'query',
      label: `Search: ${filters.query.trim()}`,
      remove: () => applyFiltersToUrl({ ...filters, query: '' }),
    });
  }
  if (filters.listingType !== 'all') {
    activeChips.push({
      key: 'listingType',
      label: filters.listingType === 'sale' ? 'For Sale' : 'For Rent',
      remove: () => applyFiltersToUrl({ ...filters, listingType: 'all' }),
    });
  }
  if (filters.minPrice !== null) {
    activeChips.push({
      key: 'minPrice',
      label: `Min ${formatPrice(filters.minPrice, settings.currency, 'sale')}`,
      remove: () => applyFiltersToUrl({ ...filters, minPrice: null }),
    });
  }
  if (filters.maxPrice !== null) {
    activeChips.push({
      key: 'maxPrice',
      label: `Max ${formatPrice(filters.maxPrice, settings.currency, 'sale')}`,
      remove: () => applyFiltersToUrl({ ...filters, maxPrice: null }),
    });
  }
  if (filters.bedrooms !== null) {
    activeChips.push({
      key: 'beds',
      label: filters.bedrooms >= 4 ? '4+ Bedrooms' : `${filters.bedrooms} Bedrooms`,
      remove: () => applyFiltersToUrl({ ...filters, bedrooms: null }),
    });
  }
  if (filters.bathrooms !== null) {
    activeChips.push({
      key: 'baths',
      label: `${filters.bathrooms}+ Bathrooms`,
      remove: () => applyFiltersToUrl({ ...filters, bathrooms: null }),
    });
  }
  filters.propertyTypes.forEach((pt) => {
    activeChips.push({
      key: `pt-${pt}`,
      label: pt,
      remove: () => togglePropertyType(pt),
    });
  });
  if (filters.furnishing !== 'Any') {
    activeChips.push({
      key: 'furnishing',
      label: filters.furnishing,
      remove: () => applyFiltersToUrl({ ...filters, furnishing: 'Any' }),
    });
  }
  filters.amenities.forEach((a) => {
    activeChips.push({
      key: `am-${a}`,
      label: a,
      remove: () => toggleAmenity(a),
    });
  });

  const filterRailContent = (
    <div className="space-y-5">
      {/* Listing Purpose (respects Admin business scope) */}
      {enabledListingTypes.length > 1 && (
        <div className="grid grid-cols-3 gap-1 p-1 rounded-[4px] bg-[var(--paper)] border border-[var(--stone)]">
          {(['all', 'sale', 'rent'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => applyFiltersToUrl({ ...filters, listingType: t })}
              className={`h-9 text-xs font-semibold rounded-[3px] transition-colors cursor-pointer ${
                filters.listingType === t
                  ? 'bg-[var(--ink)] text-[var(--paper)]'
                  : 'text-[var(--ink-soft)] hover:text-[var(--ink)]'
              }`}
            >
              {t === 'all' ? 'All' : t === 'sale' ? 'Buy' : 'Rent'}
            </button>
          ))}
        </div>
      )}

      {/* Dependent City -> Locality & Keyword */}
      <div className="border-t border-[var(--stone)] pt-4">
        <button
          type="button"
          onClick={() => toggleSection('location')}
          aria-expanded={openSections.location}
          className="w-full flex items-center justify-between text-xs font-semibold uppercase tracking-[0.06em] text-[var(--ink)] cursor-pointer"
        >
          <span>City, Locality &amp; Keyword</span>
          {openSections.location ? (
            <ChevronUp className="w-4 h-4 text-[var(--muted)]" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[var(--muted)]" aria-hidden="true" />
          )}
        </button>
        {openSections.location && (
          <div className="mt-3 space-y-3">
            <CityLocalitySelector
              citySlug={filters.citySlug}
              localitySlug={filters.localitySlug}
              layout="stack"
              idPrefix="rail-loc"
              onChange={({ citySlug, localitySlug }) =>
                applyFiltersToUrl({ ...filters, citySlug, localitySlug })
              }
            />
            <div>
              <label htmlFor="filter-location-input" className="block text-xs font-semibold uppercase tracking-[0.05em] text-[var(--muted)] mb-1.5">
                Keyword / PIN
              </label>
              <input
                id="filter-location-input"
                type="search"
                value={filters.query}
                onChange={(e) => applyFiltersToUrl({ ...filters, query: e.target.value })}
                placeholder="Street, tower, PIN code…"
                className="w-full min-h-[42px] px-3 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-sm text-[var(--ink)]"
              />
            </div>
          </div>
        )}
      </div>

      {/* Price */}
      <div className="border-t border-[var(--stone)] pt-4">
        <button
          type="button"
          onClick={() => toggleSection('price')}
          aria-expanded={openSections.price}
          className="w-full flex items-center justify-between text-xs font-semibold uppercase tracking-[0.06em] text-[var(--ink)] cursor-pointer"
        >
          <span>Price range ({settings.currency})</span>
          {openSections.price ? (
            <ChevronUp className="w-4 h-4 text-[var(--muted)]" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[var(--muted)]" aria-hidden="true" />
          )}
        </button>
        {openSections.price && (
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="filter-min-price" className="block text-xs text-[var(--muted)]">
                Min
              </label>
              <input
                id="filter-min-price"
                type="number"
                min={0}
                value={filters.minPrice ?? ''}
                onChange={(e) =>
                  applyFiltersToUrl({
                    ...filters,
                    minPrice: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                placeholder="Any"
                className="mt-1 w-full h-10 px-2.5 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-xs text-[var(--ink)] tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="filter-max-price" className="block text-xs text-[var(--muted)]">
                Max
              </label>
              <input
                id="filter-max-price"
                type="number"
                min={0}
                value={filters.maxPrice ?? ''}
                onChange={(e) =>
                  applyFiltersToUrl({
                    ...filters,
                    maxPrice: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                placeholder="Any"
                className="mt-1 w-full h-10 px-2.5 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-xs text-[var(--ink)] tabular-nums"
              />
            </div>
          </div>
        )}
      </div>

      {/* Bedrooms & Bathrooms */}
      <div className="border-t border-[var(--stone)] pt-4">
        <button
          type="button"
          onClick={() => toggleSection('rooms')}
          aria-expanded={openSections.rooms}
          className="w-full flex items-center justify-between text-xs font-semibold uppercase tracking-[0.06em] text-[var(--ink)] cursor-pointer"
        >
          <span>Bedrooms &amp; baths</span>
          {openSections.rooms ? (
            <ChevronUp className="w-4 h-4 text-[var(--muted)]" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[var(--muted)]" aria-hidden="true" />
          )}
        </button>
        {openSections.rooms && (
          <div className="mt-3 space-y-3">
            <div>
              <p className="text-xs text-[var(--muted)] mb-1.5">Bedrooms</p>
              <div className="grid grid-cols-5 gap-1">
                {[null, 1, 2, 3, 4].map((n) => (
                  <button
                    key={String(n)}
                    type="button"
                    aria-pressed={filters.bedrooms === n}
                    onClick={() => applyFiltersToUrl({ ...filters, bedrooms: n })}
                    className={`h-9 text-xs font-semibold rounded-[4px] border cursor-pointer transition-colors ${
                      filters.bedrooms === n
                        ? 'bg-[var(--ink)] text-[var(--paper)] border-[var(--ink)]'
                        : 'bg-[var(--paper)] text-[var(--ink)] border-[var(--stone)] hover:border-[var(--ink)]'
                    }`}
                  >
                    {n === null ? 'Any' : n === 4 ? '4+' : n}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs text-[var(--muted)] mb-1.5">Bathrooms</p>
              <div className="grid grid-cols-5 gap-1">
                {[null, 1, 2, 3, 4].map((n) => (
                  <button
                    key={String(n)}
                    type="button"
                    aria-pressed={filters.bathrooms === n}
                    onClick={() => applyFiltersToUrl({ ...filters, bathrooms: n })}
                    className={`h-9 text-xs font-semibold rounded-[4px] border cursor-pointer transition-colors ${
                      filters.bathrooms === n
                        ? 'bg-[var(--ink)] text-[var(--paper)] border-[var(--ink)]'
                        : 'bg-[var(--paper)] text-[var(--ink)] border-[var(--stone)] hover:border-[var(--ink)]'
                    }`}
                  >
                    {n === null ? 'Any' : n === 4 ? '4+' : `${n}+`}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Property Type */}
      <div className="border-t border-[var(--stone)] pt-4">
        <button
          type="button"
          onClick={() => toggleSection('type')}
          aria-expanded={openSections.type}
          className="w-full flex items-center justify-between text-xs font-semibold uppercase tracking-[0.06em] text-[var(--ink)] cursor-pointer"
        >
          <span>Property type</span>
          {openSections.type ? (
            <ChevronUp className="w-4 h-4 text-[var(--muted)]" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[var(--muted)]" aria-hidden="true" />
          )}
        </button>
        {openSections.type && (
          <div className="mt-3 space-y-2">
            {PROPERTY_TYPE_OPTIONS.map((pt) => (
              <label key={pt} className="flex items-center gap-2.5 text-sm text-[var(--ink)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.propertyTypes.includes(pt)}
                  onChange={() => togglePropertyType(pt)}
                  className="w-4 h-4 accent-[var(--accent)]"
                />
                <span>{pt}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Furnishing */}
      <div className="border-t border-[var(--stone)] pt-4">
        <button
          type="button"
          onClick={() => toggleSection('furnishing')}
          aria-expanded={openSections.furnishing}
          className="w-full flex items-center justify-between text-xs font-semibold uppercase tracking-[0.06em] text-[var(--ink)] cursor-pointer"
        >
          <span>Furnishing</span>
          {openSections.furnishing ? (
            <ChevronUp className="w-4 h-4 text-[var(--muted)]" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[var(--muted)]" aria-hidden="true" />
          )}
        </button>
        {openSections.furnishing && (
          <div className="mt-3 space-y-2">
            {(['Any', ...FURNISHING_OPTIONS] as const).map((opt) => (
              <label key={opt} className="flex items-center gap-2.5 text-sm text-[var(--ink)] cursor-pointer">
                <input
                  type="radio"
                  name="furnishing-filter"
                  checked={filters.furnishing === opt}
                  onChange={() =>
                    applyFiltersToUrl({
                      ...filters,
                      furnishing: opt as 'Any' | FurnishingStatus,
                    })
                  }
                  className="w-4 h-4 accent-[var(--accent)]"
                />
                <span>{opt}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Amenities */}
      <div className="border-t border-[var(--stone)] pt-4">
        <button
          type="button"
          onClick={() => toggleSection('amenities')}
          aria-expanded={openSections.amenities}
          className="w-full flex items-center justify-between text-xs font-semibold uppercase tracking-[0.06em] text-[var(--ink)] cursor-pointer"
        >
          <span>Amenities</span>
          {openSections.amenities ? (
            <ChevronUp className="w-4 h-4 text-[var(--muted)]" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[var(--muted)]" aria-hidden="true" />
          )}
        </button>
        {openSections.amenities && (
          <div className="mt-3 grid grid-cols-2 gap-2">
            {AMENITY_OPTIONS.slice(0, 8).map((amenity) => (
              <label
                key={amenity}
                className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={filters.amenities.includes(amenity)}
                  onChange={() => toggleAmenity(amenity)}
                  className="w-4 h-4 accent-[var(--accent)]"
                />
                <span className="truncate">{amenity}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-[var(--stone)] flex items-center gap-2">
        <Button
          variant="primary"
          size="sm"
          fullWidth
          onClick={() => setMobileFiltersOpen(false)}
        >
          Apply filters
        </Button>
        <Button variant="ghost" size="sm" onClick={resetAllFilters}>
          Reset
        </Button>
      </div>
    </div>
  );

  const locationContext = selectedLocalityObj
    ? ` in ${selectedLocalityObj.name}, ${selectedCityObj?.name || ''}`
    : selectedCityObj
      ? ` in ${selectedCityObj.name}`
      : '';

  const headlineText = `${filteredListings.length} ${
    filteredListings.length === 1 ? 'flat' : 'flats'
  }${locationContext}${filters.query.trim() ? ` matching “${filters.query.trim()}”` : ''}`;

  return (
    <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-8 lg:py-12">
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Desktop Sticky Filter Rail */}
        <aside
          aria-label="Property filters"
          className="hidden lg:block w-[290px] shrink-0 sticky top-24 bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-[var(--ink)]">Filters</h2>
            {activeChips.length > 0 && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
              >
                Clear all
              </button>
            )}
          </div>
          {filterRailContent}
        </aside>

        {/* Results Column */}
        <div className="flex-1 min-w-0 w-full">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[var(--stone)]">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-2xl sm:text-[30px] font-medium text-[var(--ink)] tabular-nums">
                  {loading ? 'Searching flats…' : headlineText}
                </h1>
              </div>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Showing live published residences from Firebase for {settings.siteName}
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <Button
                variant="secondary"
                size="sm"
                className="lg:hidden"
                onClick={() => setMobileFiltersOpen(true)}
              >
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                Filters{activeChips.length > 0 ? ` (${activeChips.length})` : ''}
              </Button>

              <label htmlFor="sort-listings" className="sr-only">
                Sort flats
              </label>
              <div className="relative">
                <select
                  id="sort-listings"
                  value={filters.sort}
                  onChange={(e) =>
                    applyFiltersToUrl({
                      ...filters,
                      sort: e.target.value as PropertyFilters['sort'],
                    })
                  }
                  className="h-10 pl-3.5 pr-9 rounded-[4px] border border-[var(--stone)] bg-[var(--paper-elevated)] text-sm font-medium text-[var(--ink)] appearance-none cursor-pointer"
                >
                  <option value="newest">Sort: Newest</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                </select>
                <ChevronDown
                  className="w-4 h-4 text-[var(--muted)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>

          {activeChips.length > 0 && (
            <div className="py-4 flex flex-wrap items-center gap-2">
              {activeChips.map((chip) => (
                <FilterChip key={chip.key} label={chip.label} onRemove={chip.remove} />
              ))}
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-semibold text-[var(--muted)] hover:text-[var(--ink)] px-2 py-1 cursor-pointer"
              >
                Clear all
              </button>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-5 p-4 rounded-[4px] border border-[var(--danger)]/30 bg-[var(--danger-soft)] text-[var(--danger)] flex items-center justify-between gap-4 text-sm"
            >
              <span>{error}</span>
              <Button variant="secondary" size="sm" onClick={() => void loadListings()}>
                Retry
              </Button>
            </div>
          )}

          <div className="mt-5 space-y-5">
            {loading ? (
              Array.from({ length: 3 }).map((_, idx) => (
                <ListingCardSkeleton key={idx} variant="list" />
              ))
            ) : paginated.items.length === 0 ? (
              <div className="py-8">
                <EmptyState
                  icon={<Building2 className="w-6 h-6" aria-hidden="true" />}
                  title={
                    allListings.length === 0
                      ? 'No published flats in Firebase yet'
                      : 'No flats match these filters'
                  }
                  description={
                    allListings.length === 0
                      ? 'Listings are managed directly in Firebase Cloud Firestore. Sign in as an administrator to publish flats or initialize starter listings.'
                      : 'Try widening your price range, clearing locality or amenity selections, or choosing another enabled city.'
                  }
                  action={
                    allListings.length === 0 ? (
                      <Link to={isAdmin ? '/admin/settings' : '/login'}>
                        <Button variant="accent">
                          {isAdmin ? 'Initialize Firebase database' : 'Admin sign in'}
                        </Button>
                      </Link>
                    ) : (
                      <Button variant="primary" onClick={resetAllFilters}>
                        Clear all filters
                      </Button>
                    )
                  }
                />
              </div>
            ) : (
              paginated.items.map((listing) => (
                <ListingCard key={listing.id} listing={listing} variant="list" />
              ))
            )}
          </div>

          <Pagination
            currentPage={paginated.currentPage}
            totalPages={paginated.totalPages}
            onPageChange={(nextPage) => {
              setPage(nextPage);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </div>
      </div>

      {/* Mobile Filter Sheet */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-[#0E1B2A]/60"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Filter flats"
            className="w-full h-full sm:max-w-sm ml-auto bg-[var(--paper-elevated)] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-16 px-5 border-b border-[var(--stone)] flex items-center justify-between">
              <h2 className="font-display text-xl font-medium text-[var(--ink)]">Filters</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="w-11 h-11 inline-flex items-center justify-center rounded-[4px] text-[var(--ink)]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{filterRailContent}</div>
          </div>
        </div>
      )}
    </div>
  );
}
