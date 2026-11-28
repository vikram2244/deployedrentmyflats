import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  FileText,
  Globe,
  Mail,
  MapPin,
  Phone,
  Search,
  Star,
} from 'lucide-react';
import { COMPANY_PROFILE } from '../data/companyProfile';
import { useAuth } from '../context/AuthContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import type { HomepageSectionRecord, ListingType } from '../types';
import {
  getEnabledCities,
  getEnabledListingTypes,
  getLocalitiesForCity,
  sanitizeSafeUrl,
  slugify,
} from '../utils/listingLogic';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { Button } from '../components/ui/Button';
import { ListingCard } from '../components/listings/ListingCard';
import { ListingCardSkeleton } from '../components/ui/Skeleton';

const CORRIDOR_IMAGES: Record<string, string> = {
  marathahalli: '/images/flat-1.jpg',
  whitefield: '/images/flat-2.jpg',
  'sarjapur-road': '/images/flat-3.jpg',
  'electronic-city': '/images/flat-4.jpg',
};

export function HomePage() {
  const {
    settings,
    cities,
    localities,
    homepageSections,
    pages,
    publishedListings: listings,
    listingsLoading: loading,
    publishedReviews,
  } = useSiteConfig();
  const { isAdmin } = useAuth();
  const servedPlaces = [
    ...cities.filter((city) => city.enabled).map((city) => ({ '@type': 'City', name: city.name })),
    ...localities
      .filter((locality) => locality.enabled)
      .map((locality) => ({
        '@type': 'Place',
        name: `${locality.name}, ${cities.find((city) => city.slug === locality.citySlug)?.name || locality.citySlug}`,
      })),
  ];
  const sameAs = Object.values(settings.socialLinks).filter((url) => /^https:\/\//i.test(url));

  useDocumentTitle('', settings.seoDefaultDescription, {
    image: settings.heroImageUrl,
    structuredData: {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: settings.siteName,
      url: settings.websiteUrl,
      description: settings.seoDefaultDescription,
      telephone: settings.contactPhone,
      email: settings.contactEmail,
      areaServed: servedPlaces,
      sameAs,
    },
  });

  const navigate = useNavigate();

  const enabledTypes = useMemo(() => getEnabledListingTypes(settings), [settings]);
  const [listingType, setListingType] = useState<'all' | ListingType>(() => {
    if (enabledTypes.length === 1) return enabledTypes[0];
    return settings.defaultSearchListingType || 'rent';
  });
  const [heroCitySlug, setHeroCitySlug] = useState(settings.defaultCitySlug || 'bengaluru');
  const [heroLocalitySlug, setHeroLocalitySlug] = useState('');
  const [heroQuery, setHeroQuery] = useState('');
  const [bhkFilter, setBhkFilter] = useState<'all' | 1 | 2 | 3>('all');

  const enabledCities = useMemo(() => getEnabledCities(cities), [cities]);
  const heroCityLocalities = useMemo(
    () => (heroCitySlug ? getLocalitiesForCity(localities, heroCitySlug, { onlyEnabled: true }) : []),
    [localities, heroCitySlug]
  );

  const activeScopeListings = useMemo(() => {
    const featuredIds = new Set(settings.featuredListingIds || []);
    return listings
      .filter((l) => l.status === 'published' && enabledTypes.includes(l.listingType))
      .sort((a, b) => {
        const aScore = (featuredIds.has(a.id) ? 2 : 0) + (a.featured ? 1 : 0);
        const bScore = (featuredIds.has(b.id) ? 2 : 0) + (b.featured ? 1 : 0);
        if (bScore !== aScore) return bScore - aScore;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [listings, enabledTypes, settings.featuredListingIds]);

  const filteredCuratedListings = useMemo(() => {
    const base =
      bhkFilter === 'all'
        ? activeScopeListings
        : activeScopeListings.filter((l) => l.bedrooms === bhkFilter);
    return base.slice(0, 6);
  }, [activeScopeListings, bhkFilter]);

  const orderedSections = useMemo(
    () =>
      [...homepageSections]
        .filter((s) => s.enabled)
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [homepageSections]
  );

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (listingType !== 'all') params.set('type', listingType);
    if (heroCitySlug) params.set('city', heroCitySlug);
    if (heroLocalitySlug) params.set('area', heroLocalitySlug);
    if (heroQuery.trim()) params.set('q', heroQuery.trim());
    navigate(`/properties${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const renderSection = (section: HomepageSectionRecord) => {
    switch (section.type) {
      case 'hero': {
        const heroBg = sanitizeSafeUrl(settings.heroImageUrl) || '/images/hero-flat.jpg';
        const quickAreas = getLocalitiesForCity(localities, settings.defaultCitySlug || 'bengaluru', {
          onlyEnabled: true,
        }).slice(0, 4);

        return (
          <section
            key={section.id}
            className="relative overflow-hidden bg-[#0E294B] text-white"
          >
            {/* Full-bleed architectural backdrop with measured dark navy scrim */}
            <img
              src={heroBg}
              alt={`${settings.siteName} residential flat interior`}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
            <div
              className="absolute inset-0 bg-gradient-to-b from-[#0A192F]/88 via-[#0E294B]/80 to-[#0A192F]/92 lg:bg-gradient-to-r lg:from-[#0A192F]/92 lg:via-[#0E294B]/78 lg:to-[#0E294B]/45"
              aria-hidden="true"
            />

            <div className="relative max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 pt-10 pb-12 sm:pt-16 sm:pb-20 lg:pt-20 lg:pb-24">
              <div className="max-w-3xl space-y-4 sm:space-y-5">
                <p className="text-xs sm:text-sm font-medium text-[#86EFAC]">
                  {section.eyebrow || settings.tagline}
                </p>

                <h1 className="font-display text-[32px] sm:text-5xl lg:text-[54px] font-medium text-white leading-[1.1] tracking-[-0.02em]">
                  {settings.heroHeadline || section.title}
                </h1>

                <p className="text-sm sm:text-base lg:text-lg text-white/85 leading-relaxed max-w-[58ch]">
                  {settings.heroSubhead || section.subtitle}
                </p>
              </div>

              {/* Unified Responsive Search Bar */}
              <form
                onSubmit={handleHeroSearch}
                className="mt-7 sm:mt-9 bg-[var(--paper-elevated)] text-[var(--ink)] rounded-[8px] p-4 sm:p-5 shadow-xl border border-white/15 max-w-5xl"
              >
                {enabledTypes.length > 1 && (
                  <div className="flex items-center justify-between gap-3 pb-3.5 mb-3.5 border-b border-[var(--stone)]">
                    <div
                      role="tablist"
                      aria-label="Listing type"
                      className="inline-flex p-1 rounded-[6px] bg-[var(--paper)] border border-[var(--stone)]"
                    >
                      {(['rent', 'sale', 'all'] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          role="tab"
                          aria-selected={listingType === mode}
                          onClick={() => setListingType(mode)}
                          className={`px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-[4px] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            listingType === mode
                              ? 'bg-[#0E294B] text-white'
                              : 'text-[var(--ink-soft)] hover:text-[var(--ink)]'
                          }`}
                        >
                          {mode === 'rent' ? 'Rent' : mode === 'sale' ? 'Buy' : 'All Flats'}
                        </button>
                      ))}
                    </div>

                    <Link
                      to="/my-listings/new"
                      className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:underline whitespace-nowrap shrink-0"
                    >
                      Owner? List your flat
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
                  {/* City Select */}
                  <div className="lg:col-span-3 min-w-0">
                    <label htmlFor="hero-city" className="block text-xs font-medium text-[var(--muted)] mb-1">
                      City
                    </label>
                    <div className="relative">
                      <MapPin
                        className="w-4 h-4 text-[var(--accent)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <select
                        id="hero-city"
                        value={heroCitySlug}
                        onChange={(e) => {
                          setHeroCitySlug(e.target.value);
                          setHeroLocalitySlug('');
                        }}
                        className="w-full min-w-0 h-12 pl-9 pr-8 rounded-[6px] border border-[var(--stone)] bg-[var(--paper)] text-sm font-medium text-[var(--ink)] appearance-none cursor-pointer truncate"
                      >
                        <option value="">All cities</option>
                        {enabledCities.map((c) => (
                          <option key={c.id} value={c.slug}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        className="w-4 h-4 text-[var(--muted)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                    </div>
                  </div>

                  {/* Locality Select */}
                  <div className="lg:col-span-3 min-w-0">
                    <label htmlFor="hero-locality" className="block text-xs font-medium text-[var(--muted)] mb-1">
                      Locality / Area
                    </label>
                    <div className="relative">
                      <select
                        id="hero-locality"
                        value={heroLocalitySlug}
                        disabled={!heroCitySlug || heroCityLocalities.length === 0}
                        onChange={(e) => setHeroLocalitySlug(e.target.value)}
                        className="w-full min-w-0 h-12 px-3 pr-8 rounded-[6px] border border-[var(--stone)] bg-[var(--paper)] text-sm font-medium text-[var(--ink)] appearance-none cursor-pointer truncate disabled:opacity-60"
                      >
                        <option value="">All localities</option>
                        {heroCityLocalities.map((loc) => (
                          <option key={loc.id} value={loc.slug}>
                            {loc.name}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        className="w-4 h-4 text-[var(--muted)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                    </div>
                  </div>

                  {/* Keyword Input */}
                  <div className="sm:col-span-2 lg:col-span-4 min-w-0">
                    <label htmlFor="hero-keyword" className="block text-xs font-medium text-[var(--muted)] mb-1">
                      Search keyword
                    </label>
                    <div className="relative">
                      <Search
                        className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="hero-keyword"
                        type="search"
                        value={heroQuery}
                        onChange={(e) => setHeroQuery(e.target.value)}
                        placeholder="2BHK, gated community, PIN…"
                        className="w-full min-w-0 h-12 pl-9 pr-3 rounded-[6px] border border-[var(--stone)] bg-[var(--paper)] text-sm text-[var(--ink)] placeholder:text-[var(--muted)]"
                      />
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="sm:col-span-2 lg:col-span-2 flex items-end">
                    <button
                      type="submit"
                      className="w-full h-12 px-4 rounded-[6px] bg-[#1E8E3E] hover:bg-[#167231] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Search flats
                      <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </form>

              {/* Quiet Inline Corridor Quick-Links */}
              {quickAreas.length > 0 && (
                <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs sm:text-sm text-white/80">
                  <span className="text-white/60 font-medium">Popular areas:</span>
                  {quickAreas.map((area, idx) => (
                    <React.Fragment key={area.id}>
                      <Link
                        to={`/areas/${area.citySlug}/${area.slug}`}
                        className="text-white hover:text-[#86EFAC] underline-offset-4 hover:underline transition-colors whitespace-nowrap"
                      >
                        {area.name}
                      </Link>
                      {idx < quickAreas.length - 1 && (
                        <span className="text-white/35" aria-hidden="true">
                          ·
                        </span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              )}
            </div>
          </section>
        );
      }

      case 'featured_listings':
        return (
          <section
            key={section.id}
            className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-12 sm:py-16 lg:py-20"
          >
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold text-[var(--accent)]">
                  {section.eyebrow}
                </p>
                <h2 className="mt-1.5 font-display text-2xl sm:text-3xl lg:text-[34px] font-medium text-[var(--ink)] leading-tight">
                  {section.title}
                </h2>
                {section.subtitle && (
                  <p className="mt-2 text-sm sm:text-base text-[var(--muted)] leading-relaxed">
                    {section.subtitle}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between sm:justify-start gap-4">
                {/* Interactive BHK Quick Filter */}
                <div
                  role="tablist"
                  aria-label="Filter flats by bedrooms"
                  className="inline-flex p-1 rounded-[6px] bg-[var(--paper-elevated)] border border-[var(--stone)]"
                >
                  {(['all', 1, 2, 3] as const).map((bhk) => (
                    <button
                      key={String(bhk)}
                      type="button"
                      role="tab"
                      aria-selected={bhkFilter === bhk}
                      onClick={() => setBhkFilter(bhk)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-[4px] transition-colors cursor-pointer whitespace-nowrap ${
                        bhkFilter === bhk
                          ? 'bg-[var(--ink)] text-[var(--paper)]'
                          : 'text-[var(--ink-soft)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {bhk === 'all' ? 'All' : `${bhk} BHK`}
                    </button>
                  ))}
                </div>

                <Link
                  to={sanitizeSafeUrl(section.ctaUrl) || '/properties'}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)] hover:underline whitespace-nowrap"
                >
                  {section.ctaLabel || 'Browse all flats'}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
              {loading
                ? Array.from({ length: 3 }).map((_, idx) => <ListingCardSkeleton key={idx} />)
                : filteredCuratedListings.length > 0
                  ? filteredCuratedListings.map((flat) => <ListingCard key={flat.id} listing={flat} />)
                  : activeScopeListings.length === 0 ? (
                    <div className="col-span-full py-10 px-6 text-center border border-[var(--stone)] rounded-[8px] bg-[var(--paper-elevated)] space-y-2.5">
                      <p className="text-base font-semibold text-[var(--ink)]">
                        Live listings are synced directly from Firebase
                      </p>
                      <p className="text-sm text-[var(--muted)] max-w-md mx-auto leading-relaxed">
                        {isAdmin
                          ? 'Your Firestore catalog is currently empty. Initialize the starter flats, videos, and reviews from Admin Settings or add a new flat.'
                          : 'No flats are published in Firebase yet. Administrators can sign in to publish flats and manage reviews.'}
                      </p>
                      <div className="pt-2">
                        <Link to={isAdmin ? '/admin/settings' : '/login'}>
                          <Button variant="accent" size="sm">
                            {isAdmin ? 'Initialize Firebase database' : 'Admin sign in'}
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <div className="col-span-full py-10 text-center border border-[var(--stone)] rounded-[8px] bg-[var(--paper-elevated)]">
                      <p className="text-sm text-[var(--muted)]">
                        No {bhkFilter} BHK flats match this quick filter right now.
                      </p>
                      <button
                        type="button"
                        onClick={() => setBhkFilter('all')}
                        className="mt-3 text-sm font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                      >
                        Show all available flats
                      </button>
                    </div>
                  )}
            </div>
          </section>
        );

      case 'services_preview': {
        const liveServiceSections =
          pages.services?.sections && pages.services.sections.length > 0
            ? pages.services.sections.slice(0, 4).map((s, idx) => ({
                id: s.id || `srv-${idx}`,
                title: s.heading,
                subtitle: s.bullets?.[0] || settings.tagline,
                description: s.body,
              }))
            : COMPANY_PROFILE.coreServices;

        const cleanPhoneHref = `tel:${(settings.contactPhone || COMPANY_PROFILE.phone).replace(/[^+\d]/g, '')}`;
        const displayWebsite = (settings.websiteUrl || COMPANY_PROFILE.website).replace(/^https?:\/\//, '');

        return (
          <section
            key={section.id}
            className="border-y border-[var(--stone)] bg-[var(--paper-elevated)] py-12 sm:py-16 lg:py-20"
          >
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 space-y-10 lg:space-y-12">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
                {/* Left Editorial Column */}
                <div className="lg:col-span-4 space-y-4">
                  <p className="text-xs font-semibold text-[var(--accent)]">
                    {section.eyebrow}
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-medium text-[var(--ink)] leading-tight">
                    {section.title}
                  </h2>
                  {section.subtitle && (
                    <p className="text-sm sm:text-base text-[var(--muted)] leading-relaxed">
                      {section.subtitle}
                    </p>
                  )}
                  <div className="pt-2 flex flex-wrap gap-x-5 gap-y-2.5 text-sm font-semibold">
                    <Link
                      to={sanitizeSafeUrl(section.ctaUrl) || '/services'}
                      className="inline-flex items-center gap-1.5 text-[var(--accent)] hover:underline"
                    >
                      {section.ctaLabel || 'View all services'}
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                    {settings.features.formsEnabled && (
                      <Link
                        to="/forms"
                        className="inline-flex items-center gap-1.5 text-[var(--ink)] hover:text-[var(--accent)] transition-colors"
                      >
                        <FileText className="w-4 h-4" aria-hidden="true" />
                        Official forms
                      </Link>
                    )}
                  </div>
                </div>

                {/* Right 2x2 Hairline-Divided Architectural Grid (Live from Firebase sitePages/services) */}
                <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 border-t border-l border-[var(--stone)]">
                  {liveServiceSections.map((srv, idx) => (
                    <div
                      key={srv.id}
                      className="p-5 sm:p-6 border-r border-b border-[var(--stone)] bg-[var(--paper-elevated)] space-y-2"
                    >
                      <p className="font-mono-num text-xs font-semibold text-[var(--accent)]">
                        0{idx + 1}. {srv.subtitle}
                      </p>
                      <h3 className="font-display text-xl font-medium text-[var(--ink)]">
                        {srv.title}
                      </h3>
                      <p className="text-sm text-[var(--muted)] leading-relaxed">
                        {srv.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Clean Managing Partner Direct Desk Strip (Live from Firebase siteSettings/public) */}
              {settings.activeBrandPreset === 'rent_my_flats' && (
                <div className="rounded-[8px] bg-[#0E294B] text-white p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-[#86EFAC]">
                      Managing Partner Desk · Employee ID {COMPANY_PROFILE.employeeId}
                    </p>
                    <h3 className="font-display text-xl sm:text-2xl font-medium text-white">
                      {COMPANY_PROFILE.founderName} — {COMPANY_PROFILE.founderRole}
                    </h3>
                    <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                      {settings.officeAddress || COMPANY_PROFILE.serviceAreasLine}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:flex-wrap lg:items-center gap-3 sm:gap-5 text-sm">
                    <a
                      href={cleanPhoneHref}
                      className="inline-flex items-center gap-2 text-white hover:text-[#86EFAC] font-medium tabular-nums transition-colors"
                    >
                      <Phone className="w-4 h-4 text-[#4ADE80] shrink-0" aria-hidden="true" />
                      {settings.contactPhone || COMPANY_PROFILE.phone}
                    </a>
                    <a
                      href={`mailto:${settings.contactEmail || COMPANY_PROFILE.email}`}
                      className="inline-flex items-center gap-2 text-white hover:text-[#86EFAC] font-medium break-all transition-colors"
                    >
                      <Mail className="w-4 h-4 text-[#4ADE80] shrink-0" aria-hidden="true" />
                      {settings.contactEmail || COMPANY_PROFILE.email}
                    </a>
                    <span className="inline-flex items-center gap-2 text-white/85 text-xs sm:text-sm">
                      <Globe className="w-4 h-4 text-[#4ADE80] shrink-0" aria-hidden="true" />
                      {displayWebsite}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </section>
        );
      }

      case 'featured_cities': {
        const primaryCitySlug = settings.defaultCitySlug || 'bengaluru';
        const marqueeAreas = getLocalitiesForCity(localities, primaryCitySlug, {
          onlyEnabled: true,
        }).slice(0, 4);

        if (marqueeAreas.length === 0 && enabledCities.length === 0) return null;

        return (
          <section
            key={section.id}
            className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-12 sm:py-16 lg:py-20"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold text-[var(--accent)]">
                  {section.eyebrow}
                </p>
                <h2 className="mt-1.5 font-display text-2xl sm:text-3xl lg:text-[34px] font-medium text-[var(--ink)] leading-tight">
                  {section.title}
                </h2>
                {section.subtitle && (
                  <p className="mt-2 text-sm sm:text-base text-[var(--muted)]">{section.subtitle}</p>
                )}
              </div>
              <Link
                to={sanitizeSafeUrl(section.ctaUrl) || '/cities'}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)] hover:underline whitespace-nowrap"
              >
                {section.ctaLabel || 'All cities & areas'}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            {/* 4 Architectural Corridor Photo Cards with Real-Time Flat Counts */}
            {marqueeAreas.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                {marqueeAreas.map((area, idx) => {
                  const imgSrc =
                    CORRIDOR_IMAGES[area.slug] || `/images/flat-${(idx % 6) + 1}.jpg`;
                  const areaFlatCount = activeScopeListings.filter(
                    (l) =>
                      (l.citySlug || slugify(l.city)) === area.citySlug &&
                      (l.localitySlug || slugify(l.locality)) === area.slug
                  ).length;
                  return (
                    <Link
                      key={area.id}
                      to={`/areas/${area.citySlug}/${area.slug}`}
                      className="group relative block rounded-[8px] overflow-hidden aspect-[4/3] sm:aspect-[4/4.2] bg-[#0E294B] card-lift"
                    >
                      <img
                        src={imgSrc}
                        alt={`Rental flats in ${area.name}`}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div
                        className="absolute inset-0 bg-gradient-to-t from-[#09182D]/90 via-[#09182D]/35 to-transparent"
                        aria-hidden="true"
                      />
                      <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 text-white">
                        <p className="text-xs text-[#86EFAC] font-medium tabular-nums">
                          {area.postalCodes[0] ? `PIN ${area.postalCodes[0]}` : area.citySlug}
                          {areaFlatCount > 0
                            ? ` · ${areaFlatCount} live flat${areaFlatCount === 1 ? '' : 's'}`
                            : ''}
                        </p>
                        <h3 className="mt-0.5 font-display text-xl font-medium text-white">
                          {area.name}
                        </h3>
                        <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-white/90 group-hover:text-[#86EFAC] transition-colors">
                          Explore flats
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}

            {/* Quiet Unboxed City Directory Links */}
            {enabledCities.length > 1 && (
              <div className="mt-6 pt-5 border-t border-[var(--stone)] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-[var(--muted)]">
                <span className="font-medium text-[var(--ink)]">Active cities:</span>
                {enabledCities.map((city, idx) => {
                  const matchingCount = activeScopeListings.filter(
                    (l) => (l.citySlug || slugify(l.city)) === city.slug
                  ).length;
                  return (
                    <React.Fragment key={city.id}>
                      <Link
                        to={`/cities/${city.slug}`}
                        className="hover:text-[var(--accent)] transition-colors inline-flex items-center gap-1.5"
                      >
                        <span className="font-medium text-[var(--ink)] hover:text-[var(--accent)]">
                          {city.name}
                        </span>
                        {matchingCount > 0 && (
                          <span className="text-xs text-[var(--muted)] tabular-nums">
                            ({matchingCount})
                          </span>
                        )}
                      </Link>
                      {idx < enabledCities.length - 1 && (
                        <span className="text-[var(--stone-deep)]" aria-hidden="true">
                          ·
                        </span>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            )}
          </section>
        );
      }

      case 'why_us': {
        const pillars =
          pages.about?.sections && pages.about.sections.length >= 3
            ? pages.about.sections.slice(0, 3).map((s, idx) => ({
                step: `0${idx + 1}`,
                title: s.heading,
                desc: s.body,
              }))
            : [
                {
                  step: '01',
                  title: 'Guided Property Visits',
                  desc: 'Every viewing is logged with a Property Visiting Form covering layout, furnishing, rent terms, and clear client feedback.',
                },
                {
                  step: '02',
                  title: '8-Point Inspection & Receipts',
                  desc: 'Move-in and handover checks inspect paint, electricals, plumbing, and cleanliness—paired with official brokerage receipts.',
                },
                {
                  step: '03',
                  title: 'Ongoing Owner & Tenant Care',
                  desc: 'Dedicated point of contact in Bengaluru for listing marketing, tenant registration, agreements, and maintenance coordination.',
                },
              ];

        const topReviews = publishedReviews.slice(0, 3);

        return (
          <section
            key={section.id}
            className="border-t border-[var(--stone)] bg-[var(--paper-elevated)] py-12 sm:py-16 lg:py-20"
          >
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 space-y-12">
              <div>
                <div className="max-w-2xl">
                  <p className="text-xs font-semibold text-[var(--accent)]">
                    {section.eyebrow}
                  </p>
                  <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-medium text-[var(--ink)] leading-tight">
                    {section.title}
                  </h2>
                  <p className="mt-2.5 text-sm sm:text-base text-[var(--muted)] leading-relaxed">
                    {section.subtitle}
                  </p>
                </div>

                <div className="mt-8 sm:mt-10 grid grid-cols-1 md:grid-cols-3 gap-7 lg:gap-10">
                  {pillars.map((item) => (
                    <div
                      key={item.step}
                      className="pt-5 border-t border-[var(--ink)]/20 space-y-2.5"
                    >
                      <p className="font-mono-num text-xs font-semibold text-[var(--accent)]">
                        {item.step}
                      </p>
                      <h3 className="font-display text-xl font-medium text-[var(--ink)]">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[var(--muted)] leading-relaxed">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Real-Time Tenant & Visitor Reviews from Firebase */}
              {topReviews.length > 0 && (
                <div className="pt-10 border-t border-[var(--stone)] space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[var(--accent)]">
                        Verified Resident Feedback
                      </p>
                      <h3 className="mt-1 font-display text-xl sm:text-2xl font-medium text-[var(--ink)]">
                        Recent reviews from tenants &amp; visitors
                      </h3>
                    </div>
                    <p className="text-xs font-medium text-[var(--muted)] tabular-nums">
                      {publishedReviews.length} published review{publishedReviews.length === 1 ? '' : 's'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {topReviews.map((rev) => (
                      <Link
                        key={rev.id}
                        to={`/properties/${rev.listingId}#reviews`}
                        className="block rounded-[8px] border border-[var(--stone)] bg-[var(--paper)] p-5 space-y-3 hover:border-[var(--accent)]/60 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-0.5 text-amber-500" aria-label={`${rev.rating} out of 5 stars`}>
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`w-3.5 h-3.5 ${i < rev.rating ? 'fill-current' : 'text-[var(--stone-deep)]'}`}
                                aria-hidden="true"
                              />
                            ))}
                          </div>
                          <span className="text-[11px] font-medium text-[var(--muted)]">
                            {rev.authorRole}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-[var(--ink)] line-clamp-1">
                          {rev.title}
                        </p>
                        <p className="text-xs text-[var(--muted)] leading-relaxed line-clamp-3">
                          {rev.comment}
                        </p>
                        <div className="pt-2 border-t border-[var(--stone)] flex items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-[var(--ink)] truncate">{rev.authorName}</span>
                          <span className="text-[var(--accent)] font-medium truncate max-w-[55%]">
                            {rev.listingTitle}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        );
      }

      case 'owner_cta':
        return (
          <section
            key={section.id}
            className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 pt-10 sm:pt-14 pb-4"
          >
            <div className="rounded-[8px] bg-[#0E294B] text-white p-6 sm:p-10 lg:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-7">
              <div className="max-w-2xl space-y-3">
                <p className="text-xs font-semibold text-[#86EFAC]">
                  {section.eyebrow}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-medium text-white leading-tight">
                  {section.title}
                </h2>
                <p className="text-sm sm:text-base text-white/80 leading-relaxed">
                  {section.subtitle}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 shrink-0">
                <Link to={sanitizeSafeUrl(section.ctaUrl) || '/my-listings/new'} className="w-full sm:w-auto">
                  <Button variant="accent" size="lg" fullWidth>
                    {section.ctaLabel || 'List your flat'}
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Button>
                </Link>
                {settings.features.formsEnabled && (
                  <Link to="/forms/owner-property-details" className="w-full sm:w-auto">
                    <Button
                      variant="secondary"
                      size="lg"
                      fullWidth
                      className="bg-transparent text-white border-white/30 hover:bg-white/10"
                    >
                      Owner intake form
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          </section>
        );

      case 'live_stats': {
        const enabledLocalitiesCount = localities.filter((l) => l.enabled).length;
        return (
          <section key={section.id} className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-10">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[6px] p-4 sm:p-5">
                <p className="text-xs font-medium text-[var(--muted)]">Active Flats</p>
                <p className="mt-1.5 font-display text-2xl sm:text-3xl font-medium text-[var(--ink)] tabular-nums">
                  {loading ? '—' : activeScopeListings.length}
                </p>
              </div>
              <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[6px] p-4 sm:p-5">
                <p className="text-xs font-medium text-[var(--muted)]">Verified Reviews</p>
                <p className="mt-1.5 font-display text-2xl sm:text-3xl font-medium text-[var(--ink)] tabular-nums">
                  {publishedReviews.length}
                </p>
              </div>
              <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[6px] p-4 sm:p-5">
                <p className="text-xs font-medium text-[var(--muted)]">Cities Served</p>
                <p className="mt-1.5 font-display text-2xl sm:text-3xl font-medium text-[var(--ink)] tabular-nums">
                  {enabledCities.length}
                </p>
              </div>
              <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[6px] p-4 sm:p-5">
                <p className="text-xs font-medium text-[var(--muted)]">Neighbourhoods</p>
                <p className="mt-1.5 font-display text-2xl sm:text-3xl font-medium text-[var(--ink)] tabular-nums">
                  {enabledLocalitiesCount}
                </p>
              </div>
            </div>
          </section>
        );
      }

      case 'latest_listings':
        return (
          <section
            key={section.id}
            className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-12 border-t border-[var(--stone)]"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
              <div>
                <p className="text-xs font-semibold text-[var(--accent)]">{section.eyebrow}</p>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl font-medium text-[var(--ink)]">
                  {section.title}
                </h2>
              </div>
              <Link
                to={sanitizeSafeUrl(section.ctaUrl) || '/properties'}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)] hover:underline"
              >
                {section.ctaLabel || 'Browse catalog'}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
              {loading
                ? Array.from({ length: 3 }).map((_, idx) => <ListingCardSkeleton key={idx} />)
                : activeScopeListings.slice(0, 6).map((flat) => (
                    <ListingCard key={flat.id} listing={flat} />
                  ))}
            </div>
          </section>
        );

      case 'contact_strip':
        return (
          <section key={section.id} className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-8">
            <div className="rounded-[8px] border border-[var(--stone)] bg-[var(--paper-elevated)] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[var(--accent)]">{section.eyebrow}</p>
                <h2 className="mt-1 font-display text-2xl font-medium text-[var(--ink)]">
                  {section.title}
                </h2>
                <p className="mt-1 text-sm text-[var(--muted)]">{section.subtitle}</p>
              </div>
              <Link to={sanitizeSafeUrl(section.ctaUrl) || '/contact'} className="shrink-0">
                <Button variant="primary">
                  {section.ctaLabel || 'Contact us'}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              </Link>
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  return <div>{orderedSections.map((sec) => renderSection(sec))}</div>;
}
