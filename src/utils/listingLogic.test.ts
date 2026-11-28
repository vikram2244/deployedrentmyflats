import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_FILTERS,
  canAccessForm,
  canOwnerModifyListing,
  filterAndSortListings,
  filtersToSearchParams,
  getEnabledCities,
  getLocalitiesForCity,
  getVisibleFormsForUser,
  paginateItems,
  parseFiltersFromSearchParams,
  sanitizePlainText,
  sanitizeSafeUrl,
  validateLocalityBelongsToCity,
} from './listingLogic';
import {
  DEFAULT_CITIES,
  DEFAULT_FORM_CONFIGS,
  DEFAULT_LOCALITIES,
  DEFAULT_SITE_SETTINGS,
} from '../data/defaultSiteData';
import type { Listing, LocalityRecord } from '../types';

const TEST_LISTINGS: Listing[] = [
  {
    id: 'test-blr-1',
    title: '2BHK Semi-Furnished Flat near Marathahalli Bridge',
    description: 'Bright east-facing 2BHK rental flat in a gated community off Outer Ring Road.',
    price: 38000,
    currency: 'INR',
    listingType: 'rent',
    negotiable: true,
    status: 'published',
    propertyType: 'Apartment',
    bedrooms: 2,
    bathrooms: 2,
    area: 1240,
    areaUnit: 'sqft',
    floorNumber: 5,
    totalFloors: 12,
    furnishing: 'Semi-Furnished',
    parking: '1 Covered Bay',
    propertyAge: '3 Years',
    amenities: ['Parking', 'Lift', 'Balcony', 'Security', 'Power Backup'],
    address: 'Spice Garden Layout, ORR',
    locality: 'Marathahalli',
    localityId: 'loc-blr-marathahalli',
    localitySlug: 'marathahalli',
    city: 'Bengaluru',
    cityId: 'city-bengaluru',
    citySlug: 'bengaluru',
    state: 'Karnataka',
    postalCode: '560037',
    country: 'India',
    imageUrls: ['/images/flat-2.jpg'],
    coverImage: '/images/flat-2.jpg',
    ownerUid: 'owner-1',
    ownerName: 'Rent My Flats Desk',
    ownerContactVisible: true,
    ownerPhone: '+91 98765 43210',
    ownerEmail: 'info@rentmyflats.in',
    adminReviewNotes: '',
    featured: true,
    viewsCount: 10,
    createdAt: '2026-11-24T09:00:00.000Z',
    updatedAt: '2026-11-25T08:00:00.000Z',
  },
  {
    id: 'test-blr-2',
    title: '3BHK Gated Residence near ITPL Whitefield',
    description: 'Spacious 3BHK family apartment minutes from ITPL Main Road and Whitefield Metro.',
    price: 56000,
    currency: 'INR',
    listingType: 'rent',
    negotiable: true,
    status: 'published',
    propertyType: 'Apartment',
    bedrooms: 3,
    bathrooms: 3,
    area: 1780,
    areaUnit: 'sqft',
    floorNumber: 9,
    totalFloors: 16,
    furnishing: 'Furnished',
    parking: '1 Covered Bay',
    propertyAge: '2 Years',
    amenities: ['Parking', 'Lift', 'Gym', 'Pool', 'Security'],
    address: 'ITPL Main Road, Brookefield',
    locality: 'Whitefield',
    localityId: 'loc-blr-whitefield',
    localitySlug: 'whitefield',
    city: 'Bengaluru',
    cityId: 'city-bengaluru',
    citySlug: 'bengaluru',
    state: 'Karnataka',
    postalCode: '560066',
    country: 'India',
    imageUrls: ['/images/flat-3.jpg'],
    coverImage: '/images/flat-3.jpg',
    ownerUid: 'owner-2',
    ownerName: 'Rent My Flats Desk',
    ownerContactVisible: true,
    ownerPhone: '+91 98765 43210',
    ownerEmail: 'info@rentmyflats.in',
    adminReviewNotes: '',
    featured: true,
    viewsCount: 22,
    createdAt: '2026-11-23T11:30:00.000Z',
    updatedAt: '2026-11-25T08:00:00.000Z',
  },
];

test('city selection strictly limits localities to that city and only enabled records', () => {
  const bengaluruLocalities = getLocalitiesForCity(DEFAULT_LOCALITIES, 'bengaluru', {
    onlyEnabled: true,
  });
  assert.equal(bengaluruLocalities.length, 8);
  assert.ok(bengaluruLocalities.every((loc) => loc.citySlug === 'bengaluru' && loc.enabled));
  assert.ok(bengaluruLocalities.some((loc) => loc.name === 'Marathahalli'));
  assert.ok(bengaluruLocalities.some((loc) => loc.name === 'Whitefield'));
  assert.ok(bengaluruLocalities.some((loc) => loc.name === 'Sarjapur Road'));
  assert.ok(bengaluruLocalities.some((loc) => loc.name === 'Electronic City'));

  // Disabling one Bengaluru locality hides it immediately
  const modified: LocalityRecord[] = DEFAULT_LOCALITIES.map((loc) =>
    loc.slug === 'bellandur' ? { ...loc, enabled: false } : loc
  );
  const afterDisable = getLocalitiesForCity(modified, 'bengaluru', { onlyEnabled: true });
  assert.equal(afterDisable.length, 7);
  assert.ok(!afterDisable.some((loc) => loc.slug === 'bellandur'));
});

test('validateLocalityBelongsToCity rejects cross-city pairing and disabled locations', () => {
  const validPair = validateLocalityBelongsToCity(
    DEFAULT_CITIES,
    DEFAULT_LOCALITIES,
    'bengaluru',
    'marathahalli'
  );
  assert.equal(validPair.valid, true);

  const crossCity = validateLocalityBelongsToCity(
    DEFAULT_CITIES,
    DEFAULT_LOCALITIES,
    'hyderabad',
    'marathahalli'
  );
  assert.equal(crossCity.valid, false);
  assert.match(crossCity.reason || '', /does not belong/i);

  const disabledCityList = DEFAULT_CITIES.map((c) =>
    c.slug === 'mumbai' ? { ...c, enabled: false } : c
  );
  const enabledCities = getEnabledCities(disabledCityList);
  assert.ok(!enabledCities.some((c) => c.slug === 'mumbai'));
});

test('public results exclude draft, pending_review, rejected, sold, rented, and archived listings', () => {
  const extraStatuses: Listing['status'][] = [
    'draft',
    'pending_review',
    'rejected',
    'sold',
    'rented',
    'archived',
  ];
  const mixed: Listing[] = [
    ...TEST_LISTINGS,
    ...extraStatuses.map((status, idx) => ({
      ...TEST_LISTINGS[0],
      id: `hidden-${idx}`,
      status,
    })),
  ];

  const publicResults = filterAndSortListings(mixed, DEFAULT_FILTERS, { onlyPublished: true });
  assert.equal(publicResults.length, TEST_LISTINGS.length);
  assert.ok(publicResults.every((l) => l.status === 'published'));
});

test('city and locality filters narrow results accurately and roundtrip via URL query params', () => {
  const filters = {
    ...DEFAULT_FILTERS,
    citySlug: 'bengaluru',
    localitySlug: 'marathahalli',
    listingType: 'rent' as const,
    bedrooms: 2,
    sort: 'price_asc' as const,
  };

  const results = filterAndSortListings(TEST_LISTINGS, filters, { onlyPublished: true });
  assert.equal(results.length, 1);
  assert.equal(results[0].localitySlug, 'marathahalli');

  const params = filtersToSearchParams(filters);
  assert.equal(params.get('city'), 'bengaluru');
  assert.equal(params.get('area'), 'marathahalli');

  const parsed = parseFiltersFromSearchParams(params);
  assert.deepEqual(parsed, filters);
});

test('all 10 official Rent My Flats forms are available by default and role-gating strictly hides admin-restricted forms', () => {
  const defaultPublic = getVisibleFormsForUser(DEFAULT_FORM_CONFIGS, {
    isSignedIn: false,
    role: null,
  });
  assert.equal(defaultPublic.length, 10);
  assert.equal(defaultPublic.filter((f) => f.category === 'property').length, 5);
  assert.equal(defaultPublic.filter((f) => f.category === 'hr').length, 5);

  // When an admin restricts HR forms and Brokerage Receipt, visitors, buyers, and owners cannot access them
  const restrictedConfigs = DEFAULT_FORM_CONFIGS.map((f) =>
    f.category === 'hr' || f.slug === 'brokerage-receipt'
      ? { ...f, accessLevel: 'admin' as const }
      : f
  );

  const publicVisible = getVisibleFormsForUser(restrictedConfigs, {
    isSignedIn: false,
    role: null,
  });
  assert.ok(publicVisible.length > 0);
  assert.ok(publicVisible.every((f) => f.accessLevel === 'public'));
  assert.ok(!publicVisible.some((f) => f.category === 'hr'));
  assert.ok(!publicVisible.some((f) => f.slug === 'employment-agreement'));
  assert.ok(!publicVisible.some((f) => f.slug === 'appointment-letter'));
  assert.ok(!publicVisible.some((f) => f.slug === 'brokerage-receipt'));

  const employmentAgreement = restrictedConfigs.find(
    (f) => f.slug === 'employment-agreement'
  )!;
  assert.equal(canAccessForm(employmentAgreement, { isSignedIn: false, role: null }), false);
  assert.equal(canAccessForm(employmentAgreement, { isSignedIn: true, role: 'buyer' }), false);
  assert.equal(canAccessForm(employmentAgreement, { isSignedIn: true, role: 'owner' }), false);
  assert.equal(canAccessForm(employmentAgreement, { isSignedIn: true, role: 'admin' }), true);
});

test('owner permission rules reject editing other owners listings and self-publishing', () => {
  const ownListing = { ownerUid: 'owner-a', status: 'pending_review' as const };
  assert.equal(
    canOwnerModifyListing(ownListing, { uid: 'owner-b', role: 'owner' }, 'draft').allowed,
    false
  );
  assert.equal(
    canOwnerModifyListing(ownListing, { uid: 'owner-a', role: 'owner' }, 'published').allowed,
    false
  );
  assert.equal(
    canOwnerModifyListing(ownListing, { uid: 'owner-a', role: 'owner' }, 'pending_review').allowed,
    true
  );
  assert.equal(
    canOwnerModifyListing(
      { ownerUid: 'owner-a', status: 'rented' },
      { uid: 'owner-a', role: 'owner' },
      'draft'
    ).allowed,
    false
  );
  assert.equal(
    canOwnerModifyListing(
      { ownerUid: 'owner-a', status: 'rented' },
      { uid: 'admin-1', role: 'admin' },
      'published'
    ).allowed,
    true
  );
});

test('URL and plain-text sanitizers block XSS vectors and default brand is canonically Rent My Flats', () => {
  assert.equal(sanitizeSafeUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeSafeUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeSafeUrl('/cities/bengaluru'), '/cities/bengaluru');
  assert.equal(sanitizeSafeUrl('https://www.rentmyflats.in/about'), 'https://www.rentmyflats.in/about');
  assert.equal(sanitizePlainText('<b>Hello</b> <script>x()</script>World'), 'Hello x()World');

  assert.equal(DEFAULT_SITE_SETTINGS.siteName, 'Rent My Flats');
  assert.equal(DEFAULT_SITE_SETTINGS.activeBrandPreset, 'rent_my_flats');
  assert.equal(DEFAULT_SITE_SETTINGS.contactPhone, '+91 98765 43210');
  assert.equal(DEFAULT_SITE_SETTINGS.contactEmail, 'info@rentmyflats.in');
  assert.equal(DEFAULT_SITE_SETTINGS.marketingStats.length, 0);
});

test('paginateItems clamps out-of-bounds pages safely', () => {
  const page1 = paginateItems([1, 2, 3, 4, 5], 1, 2);
  assert.deepEqual(page1.items, [1, 2]);
  assert.equal(page1.totalPages, 3);
  const clamped = paginateItems([1, 2, 3, 4, 5], 99, 2);
  assert.equal(clamped.currentPage, 3);
  assert.deepEqual(clamped.items, [5]);
});
