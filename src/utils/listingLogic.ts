import type {
  CityRecord,
  FormConfigRecord,
  FurnishingStatus,
  Listing,
  ListingType,
  LocalityRecord,
  PropertyFilters,
  PropertyType,
  SiteSettings,
  UserRole,
} from '../types';

export const DEFAULT_FILTERS: PropertyFilters = {
  query: '',
  citySlug: '',
  localitySlug: '',
  listingType: 'all',
  minPrice: null,
  maxPrice: null,
  bedrooms: null,
  bathrooms: null,
  propertyTypes: [],
  furnishing: 'Any',
  amenities: [],
  sort: 'newest',
};

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function normalizeRole(role?: string | null): UserRole {
  if (role === 'admin' || role === 'staff' || role === 'owner' || role === 'buyer' || role === 'user') {
    return role;
  }
  return 'buyer';
}

export function isStaffOrAdminRole(role?: UserRole | null): boolean {
  return role === 'staff' || role === 'admin';
}

export function isOwnerOrAdminRole(role?: UserRole | null): boolean {
  return role === 'owner' || role === 'staff' || role === 'admin';
}

// ------------------------------------------------------------------
// City & Dependent Locality Helpers
// ------------------------------------------------------------------
export function getEnabledCities(cities: CityRecord[]): CityRecord[] {
  return [...cities]
    .filter((c) => c.enabled)
    .sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));
}

export function getLocalitiesForCity(
  localities: LocalityRecord[],
  cityIdOrSlug: string,
  options: { onlyEnabled?: boolean } = { onlyEnabled: true }
): LocalityRecord[] {
  const key = cityIdOrSlug.trim().toLowerCase();
  if (!key) return [];
  return [...localities]
    .filter((loc) => {
      if (options.onlyEnabled && !loc.enabled) return false;
      return loc.cityId.toLowerCase() === key || loc.citySlug.toLowerCase() === key;
    })
    .sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));
}

export function validateLocalityBelongsToCity(
  cities: CityRecord[],
  localities: LocalityRecord[],
  cityIdOrSlug: string,
  localityIdOrSlug: string
): { valid: boolean; reason?: string; city?: CityRecord; locality?: LocalityRecord } {
  const cityKey = cityIdOrSlug.trim().toLowerCase();
  const locKey = localityIdOrSlug.trim().toLowerCase();
  if (!cityKey) return { valid: false, reason: 'Please select a city.' };

  const city = cities.find(
    (c) => c.id.toLowerCase() === cityKey || c.slug.toLowerCase() === cityKey || c.name.toLowerCase() === cityKey
  );
  if (!city) return { valid: false, reason: 'Selected city is not recognized.' };
  if (!city.enabled) return { valid: false, reason: `${city.name} is currently disabled.` };

  if (!locKey) return { valid: false, reason: 'Please select a locality.' };

  const locality = localities.find(
    (l) =>
      l.id.toLowerCase() === locKey ||
      l.slug.toLowerCase() === locKey ||
      l.name.toLowerCase() === locKey
  );
  if (!locality) return { valid: false, reason: 'Selected locality is not recognized.' };
  if (!locality.enabled) return { valid: false, reason: `${locality.name} is currently disabled.` };
  if (locality.cityId !== city.id && locality.citySlug !== city.slug) {
    return {
      valid: false,
      reason: `${locality.name} does not belong to ${city.name}.`,
    };
  }

  return { valid: true, city, locality };
}

// ------------------------------------------------------------------
// Listing Filtering, Sorting & URL Sync
// ------------------------------------------------------------------
export function filterAndSortListings(
  listings: Listing[],
  filters: PropertyFilters,
  options: { onlyPublished?: boolean; enabledListingTypes?: ListingType[] } = { onlyPublished: true }
): Listing[] {
  const q = filters.query.trim().toLowerCase();
  const cityFilter = filters.citySlug.trim().toLowerCase();
  const localityFilter = filters.localitySlug.trim().toLowerCase();

  const filtered = listings.filter((item) => {
    if (options.onlyPublished && item.status !== 'published') return false;

    if (
      options.enabledListingTypes &&
      options.enabledListingTypes.length > 0 &&
      !options.enabledListingTypes.includes(item.listingType)
    ) {
      return false;
    }

    if (filters.listingType !== 'all' && item.listingType !== filters.listingType) {
      return false;
    }

    if (cityFilter) {
      const itemCitySlug = (item.citySlug || slugify(item.city)).toLowerCase();
      if (itemCitySlug !== cityFilter && item.city.toLowerCase() !== cityFilter) {
        return false;
      }
    }

    if (localityFilter) {
      const itemLocalitySlug = (item.localitySlug || slugify(item.locality)).toLowerCase();
      if (itemLocalitySlug !== localityFilter && item.locality.toLowerCase() !== localityFilter) {
        return false;
      }
    }

    if (q) {
      const haystack = [
        item.title,
        item.locality,
        item.city,
        item.state,
        item.postalCode,
        item.address,
        item.propertyType,
        item.description,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    if (filters.minPrice !== null && item.price < filters.minPrice) return false;
    if (filters.maxPrice !== null && item.price > filters.maxPrice) return false;

    if (filters.bedrooms !== null) {
      if (filters.bedrooms >= 4) {
        if (item.bedrooms < 4) return false;
      } else if (item.bedrooms !== filters.bedrooms) {
        return false;
      }
    }

    if (filters.bathrooms !== null) {
      if (filters.bathrooms >= 4) {
        if (item.bathrooms < 4) return false;
      } else if (item.bathrooms < filters.bathrooms) {
        return false;
      }
    }

    if (filters.propertyTypes.length > 0 && !filters.propertyTypes.includes(item.propertyType)) {
      return false;
    }

    if (filters.furnishing !== 'Any' && item.furnishing !== filters.furnishing) {
      return false;
    }

    if (filters.amenities.length > 0) {
      const lowerAmenities = item.amenities.map((a) => a.toLowerCase());
      for (const reqAmenity of filters.amenities) {
        if (!lowerAmenities.includes(reqAmenity.toLowerCase())) {
          return false;
        }
      }
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    if (filters.sort === 'price_asc') return a.price - b.price;
    if (filters.sort === 'price_desc') return b.price - a.price;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export function paginateItems<T>(
  items: T[],
  page: number,
  pageSize: number
): { items: T[]; totalPages: number; currentPage: number; totalItems: number } {
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const start = (currentPage - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    totalPages,
    currentPage,
    totalItems,
  };
}

export function parseFiltersFromSearchParams(params: URLSearchParams): PropertyFilters {
  const listingTypeParam = params.get('type');
  const listingType: 'all' | ListingType =
    listingTypeParam === 'sale' || listingTypeParam === 'rent' ? listingTypeParam : 'all';

  const minRaw = params.get('minPrice');
  const maxRaw = params.get('maxPrice');
  const bedsRaw = params.get('beds');
  const bathsRaw = params.get('baths');
  const propTypesRaw = params.get('propertyTypes');
  const furnishingRaw = params.get('furnishing');
  const amenitiesRaw = params.get('amenities');
  const sortRaw = params.get('sort');

  const validTypes: PropertyType[] = ['Apartment', 'Penthouse', 'Studio', 'Duplex'];
  const propertyTypes = propTypesRaw
    ? propTypesRaw
        .split(',')
        .filter((t): t is PropertyType => validTypes.includes(t as PropertyType))
    : [];

  const validFurnishing: FurnishingStatus[] = ['Furnished', 'Semi-Furnished', 'Unfurnished'];
  const furnishing: 'Any' | FurnishingStatus = validFurnishing.includes(
    furnishingRaw as FurnishingStatus
  )
    ? (furnishingRaw as FurnishingStatus)
    : 'Any';

  const sort: PropertyFilters['sort'] =
    sortRaw === 'price_asc' || sortRaw === 'price_desc' ? sortRaw : 'newest';

  return {
    query: params.get('q') || '',
    citySlug: (params.get('city') || '').trim().toLowerCase(),
    localitySlug: (params.get('area') || '').trim().toLowerCase(),
    listingType,
    minPrice: minRaw && !Number.isNaN(Number(minRaw)) ? Number(minRaw) : null,
    maxPrice: maxRaw && !Number.isNaN(Number(maxRaw)) ? Number(maxRaw) : null,
    bedrooms: bedsRaw && !Number.isNaN(Number(bedsRaw)) ? Number(bedsRaw) : null,
    bathrooms: bathsRaw && !Number.isNaN(Number(bathsRaw)) ? Number(bathsRaw) : null,
    propertyTypes,
    furnishing,
    amenities: amenitiesRaw ? amenitiesRaw.split(',').filter(Boolean) : [],
    sort,
  };
}

export function filtersToSearchParams(filters: PropertyFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.query.trim()) params.set('q', filters.query.trim());
  if (filters.citySlug.trim()) params.set('city', filters.citySlug.trim().toLowerCase());
  if (filters.localitySlug.trim()) params.set('area', filters.localitySlug.trim().toLowerCase());
  if (filters.listingType !== 'all') params.set('type', filters.listingType);
  if (filters.minPrice !== null) params.set('minPrice', String(filters.minPrice));
  if (filters.maxPrice !== null) params.set('maxPrice', String(filters.maxPrice));
  if (filters.bedrooms !== null) params.set('beds', String(filters.bedrooms));
  if (filters.bathrooms !== null) params.set('baths', String(filters.bathrooms));
  if (filters.propertyTypes.length > 0) params.set('propertyTypes', filters.propertyTypes.join(','));
  if (filters.furnishing !== 'Any') params.set('furnishing', filters.furnishing);
  if (filters.amenities.length > 0) params.set('amenities', filters.amenities.join(','));
  if (filters.sort !== 'newest') params.set('sort', filters.sort);
  return params;
}

export function getSimilarListings(target: Listing, allListings: Listing[], limit = 3): Listing[] {
  return allListings
    .filter((item) => item.id !== target.id && item.status === 'published')
    .map((item) => {
      let score = 0;
      if (item.city.toLowerCase() === target.city.toLowerCase()) score += 4;
      if (item.locality.toLowerCase() === target.locality.toLowerCase()) score += 3;
      if (item.listingType === target.listingType) score += 3;
      if (item.propertyType === target.propertyType) score += 2;
      if (Math.abs(item.bedrooms - target.bedrooms) <= 1) score += 1;
      return { item, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.item);
}

// ------------------------------------------------------------------
// Forms Access Policy & Governance Helpers
// ------------------------------------------------------------------
export function canAccessForm(
  form: Pick<FormConfigRecord, 'enabled' | 'accessLevel'>,
  viewer: { isSignedIn: boolean; role?: UserRole | null }
): boolean {
  const role = viewer.role ? normalizeRole(viewer.role) : null;
  if (role === 'admin') return true;
  if (!form.enabled) return false;

  switch (form.accessLevel) {
    case 'public':
      return true;
    case 'signed_in':
      return viewer.isSignedIn;
    case 'owner':
      return viewer.isSignedIn && (role === 'owner' || role === 'staff');
    case 'staff':
      return viewer.isSignedIn && role === 'staff';
    case 'admin':
      return false;
    default:
      return false;
  }
}

export function getVisibleFormsForUser(
  forms: FormConfigRecord[],
  viewer: { isSignedIn: boolean; role?: UserRole | null }
): FormConfigRecord[] {
  return [...forms]
    .filter((form) => canAccessForm(form, viewer))
    .sort((a, b) => a.displayOrder - b.displayOrder || a.title.localeCompare(b.title));
}

// ------------------------------------------------------------------
// Owner Permission & Security Helpers
// ------------------------------------------------------------------
export function canOwnerModifyListing(
  listing: Pick<Listing, 'ownerUid' | 'status'>,
  actor: { uid: string; role: UserRole },
  targetStatus?: Listing['status']
): { allowed: boolean; reason?: string } {
  if (actor.role === 'admin') return { allowed: true };
  if (listing.ownerUid !== actor.uid) {
    return { allowed: false, reason: 'You can only edit your own listings.' };
  }
  if (listing.status === 'sold' || listing.status === 'rented') {
    return { allowed: false, reason: 'Closed (sold/rented) listings can only be changed by an administrator.' };
  }
  if (targetStatus && !['draft', 'pending_review', 'archived'].includes(targetStatus)) {
    return { allowed: false, reason: 'Owners cannot directly publish or approve listings.' };
  }
  return { allowed: true };
}

export function sanitizeSafeUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  // Allow relative internal paths
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function sanitizePlainText(input: string, maxLength = 4000): string {
  return input
    .replace(/<[^>]*>/g, '')
    .replace(/\u0000/g, '')
    .trim()
    .slice(0, maxLength);
}

export function getEnabledListingTypes(settings: Pick<SiteSettings, 'features'>): ListingType[] {
  const types: ListingType[] = [];
  if (settings.features.salesEnabled) types.push('sale');
  if (settings.features.rentalsEnabled) types.push('rent');
  return types.length > 0 ? types : ['sale', 'rent'];
}
