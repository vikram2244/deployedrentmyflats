import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from './config';
import { handleFirestoreError, OperationType } from './errors';
import {
  DEFAULT_CITIES,
  DEFAULT_FORM_CONFIGS,
  DEFAULT_HOMEPAGE_SECTIONS,
  DEFAULT_LOCALITIES,
  DEFAULT_SITE_PAGES,
  DEFAULT_SITE_SETTINGS,
} from '../data/defaultSiteData';
import {
  INITIAL_FIRESTORE_LISTINGS,
  INITIAL_FIRESTORE_REVIEWS,
} from './seedData';
import { slugify } from '../utils/listingLogic';
import {
  MAX_DESCRIPTION_IMAGES,
  MAX_DESCRIPTION_LENGTH,
  MAX_REVIEW_COMMENT_LENGTH,
  MAX_REVIEW_IMAGES,
  normalizeListingVideos,
  sanitizeImageUrlList,
} from '../utils/propertyDetails';
import type {
  AdminAuditLogRecord,
  CityRecord,
  ContactMessage,
  Enquiry,
  EnquiryPrivateNote,
  EnquiryStatus,
  FacingDirection,
  FormConfigRecord,
  HomepageSectionRecord,
  Listing,
  ListingReview,
  ListingStatus,
  LocalityRecord,
  MediaAssetRecord,
  OfficeFormCategory,
  OfficeFormStatus,
  OfficeFormSubmission,
  OfficeFormType,
  ReviewerRole,
  ReviewStatus,
  SitePageRecord,
  SitePageSlug,
  SiteSettings,
  UserProfile,
  UserRole,
} from '../types';
import type { ListingDraftInput } from '../utils/validation';

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  if (val && typeof val === 'object' && 'seconds' in val) {
    return new Date(Number((val as { seconds: number }).seconds) * 1000).toISOString();
  }
  return new Date().toISOString();
}

// Cutover timestamp for the Rent My Flats rebrand. Legacy pre-rebrand CMS config
// documents saved before this timestamp are treated as superseded by the new
// Rent My Flats defaults until an admin saves fresh records.
const RMF_REBRAND_CUTOVER_MS = Date.parse('2026-11-25T16:55:00Z');

function isPreRebrandRecord(updatedAtIso: string): boolean {
  const ts = Date.parse(updatedAtIso);
  return Number.isFinite(ts) && ts < RMF_REBRAND_CUTOVER_MS;
}

function mapListingDoc(id: string, data: Record<string, unknown>): Listing {
  const city = String(data.city || '');
  const locality = String(data.locality || '');
  const title = String(data.title || '');
  const videoUrl = data.videoUrl ? String(data.videoUrl) : undefined;
  const videoTitle = data.videoTitle ? String(data.videoTitle) : undefined;
  const videoPosterUrl = data.videoPosterUrl ? String(data.videoPosterUrl) : undefined;
  const videos = normalizeListingVideos(data.videos, {
    videoUrl,
    videoTitle,
    videoPosterUrl,
    fallbackTitle: title,
  });

  return {
    id,
    title,
    description: String(data.description || ''),
    descriptionImages: sanitizeImageUrlList(data.descriptionImages, MAX_DESCRIPTION_IMAGES),
    price: Number(data.price || 0),
    currency: (data.currency as Listing['currency']) || 'INR',
    listingType: (data.listingType as Listing['listingType']) || 'sale',
    negotiable: Boolean(data.negotiable),
    status: (data.status as ListingStatus) || 'draft',
    propertyType: (data.propertyType as Listing['propertyType']) || 'Apartment',
    bedrooms: Number(data.bedrooms ?? 2),
    bathrooms: Number(data.bathrooms ?? 2),
    area: Number(data.area ?? 1000),
    areaUnit: (data.areaUnit as Listing['areaUnit']) || 'sqft',
    floorNumber: Number(data.floorNumber ?? 1),
    totalFloors: Number(data.totalFloors ?? 1),
    furnishing: (data.furnishing as Listing['furnishing']) || 'Semi-Furnished',
    parking: String(data.parking || '1 Covered Bay'),
    propertyAge: String(data.propertyAge || 'New'),
    amenities: Array.isArray(data.amenities) ? data.amenities.map(String) : [],
    address: String(data.address || ''),
    locality,
    localityId: data.localityId ? String(data.localityId) : undefined,
    localitySlug: data.localitySlug ? String(data.localitySlug) : slugify(locality),
    city,
    cityId: data.cityId ? String(data.cityId) : undefined,
    citySlug: data.citySlug ? String(data.citySlug) : slugify(city),
    state: String(data.state || ''),
    postalCode: String(data.postalCode || ''),
    country: String(data.country || 'India'),
    latitude: typeof data.latitude === 'number' ? data.latitude : undefined,
    longitude: typeof data.longitude === 'number' ? data.longitude : undefined,
    imageUrls: Array.isArray(data.imageUrls) ? data.imageUrls.map(String) : [],
    coverImage: String(data.coverImage || ''),
    videoUrl: videos[0]?.url || videoUrl,
    videoTitle: videos[0]?.title || videoTitle,
    videoPosterUrl: videos[0]?.posterUrl || videoPosterUrl,
    videos,
    securityDeposit: typeof data.securityDeposit === 'number' ? data.securityDeposit : undefined,
    maintenanceFee: typeof data.maintenanceFee === 'number' ? data.maintenanceFee : undefined,
    carpetArea: typeof data.carpetArea === 'number' ? data.carpetArea : undefined,
    balconies: typeof data.balconies === 'number' ? data.balconies : undefined,
    facing: data.facing ? (String(data.facing) as FacingDirection) : undefined,
    availableFrom: data.availableFrom ? String(data.availableFrom) : undefined,
    preferredTenants: data.preferredTenants ? String(data.preferredTenants) : undefined,
    leaseTerm: data.leaseTerm ? String(data.leaseTerm) : undefined,
    waterSupply: data.waterSupply ? String(data.waterSupply) : undefined,
    powerBackup: data.powerBackup ? String(data.powerBackup) : undefined,
    flooringType: data.flooringType ? String(data.flooringType) : undefined,
    societyName: data.societyName ? String(data.societyName) : undefined,
    reraId: data.reraId ? String(data.reraId) : undefined,
    gatedSecurity: typeof data.gatedSecurity === 'boolean' ? data.gatedSecurity : undefined,
    petFriendly: typeof data.petFriendly === 'boolean' ? data.petFriendly : undefined,
    nearbyLandmarks: Array.isArray(data.nearbyLandmarks) ? data.nearbyLandmarks.map(String) : [],
    houseRules: Array.isArray(data.houseRules) ? data.houseRules.map(String) : [],
    ownerUid: String(data.ownerUid || ''),
    ownerName: String(data.ownerName || ''),
    ownerContactVisible: Boolean(data.ownerContactVisible),
    ownerPhone: String(data.ownerPhone || ''),
    ownerEmail: String(data.ownerEmail || ''),
    adminReviewNotes: String(data.adminReviewNotes || ''),
    featured: Boolean(data.featured),
    viewsCount: Number(data.viewsCount ?? 0),
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

function mapReviewDoc(id: string, data: Record<string, unknown>): ListingReview {
  return {
    id,
    listingId: String(data.listingId || ''),
    listingTitle: String(data.listingTitle || ''),
    authorUid: String(data.authorUid || ''),
    authorName: String(data.authorName || 'Resident'),
    authorRole: (data.authorRole as ReviewerRole) || 'Verified Visitor',
    rating: Math.max(1, Math.min(5, Math.round(Number(data.rating ?? 5)))),
    title: String(data.title || ''),
    comment: String(data.comment || ''),
    pros: String(data.pros || ''),
    cons: String(data.cons || ''),
    stayDuration: String(data.stayDuration || ''),
    imageUrls: sanitizeImageUrlList(data.imageUrls, MAX_REVIEW_IMAGES),
    verifiedVisit: Boolean(data.verifiedVisit),
    status: (data.status as ReviewStatus) || 'published',
    adminReply: String(data.adminReply || ''),
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

function mapUserDoc(id: string, data: Record<string, unknown>): UserProfile {
  return {
    uid: String(data.uid || id),
    displayName: String(data.displayName || 'Member'),
    email: String(data.email || ''),
    phone: String(data.phone || ''),
    photoURL: String(data.photoURL || ''),
    role: (data.role as UserRole) || 'buyer',
    contactPublic: Boolean(data.contactPublic),
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

function mapEnquiryDoc(id: string, data: Record<string, unknown>): Enquiry {
  return {
    id,
    listingId: String(data.listingId || ''),
    listingTitle: String(data.listingTitle || ''),
    ownerUid: String(data.ownerUid || ''),
    senderUid: String(data.senderUid || ''),
    senderName: String(data.senderName || ''),
    senderEmail: String(data.senderEmail || ''),
    senderPhone: String(data.senderPhone || ''),
    message: String(data.message || ''),
    status: (data.status as EnquiryStatus) || 'new',
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

function mapCityDoc(id: string, data: Record<string, unknown>): CityRecord {
  const name = String(data.name || '');
  return {
    id,
    name,
    slug: String(data.slug || slugify(name)),
    state: String(data.state || ''),
    country: String(data.country || 'India'),
    description: String(data.description || ''),
    seoTitle: String(data.seoTitle || ''),
    seoDescription: String(data.seoDescription || ''),
    heroImageUrl: String(data.heroImageUrl || '/images/flat-1.jpg'),
    enabled: Boolean(data.enabled),
    featured: Boolean(data.featured),
    displayOrder: Number(data.displayOrder ?? 10),
    isSample: Boolean(data.isSample),
    updatedAt: toIsoString(data.updatedAt),
  };
}

function mapLocalityDoc(id: string, data: Record<string, unknown>): LocalityRecord {
  const name = String(data.name || '');
  return {
    id,
    cityId: String(data.cityId || ''),
    citySlug: String(data.citySlug || ''),
    name,
    slug: String(data.slug || slugify(name)),
    postalCodes: Array.isArray(data.postalCodes) ? data.postalCodes.map(String) : [],
    description: String(data.description || ''),
    highlights: Array.isArray(data.highlights) ? data.highlights.map(String) : [],
    enabled: Boolean(data.enabled),
    featured: Boolean(data.featured),
    displayOrder: Number(data.displayOrder ?? 10),
    isSample: Boolean(data.isSample),
    updatedAt: toIsoString(data.updatedAt),
  };
}

function mapSitePageDoc(id: string, data: Record<string, unknown>): SitePageRecord {
  const slug = (data.slug as SitePageSlug) || (id as SitePageSlug);
  const fallback = DEFAULT_SITE_PAGES[slug] || DEFAULT_SITE_PAGES.about;
  return {
    id: slug,
    slug,
    title: String(data.title || fallback.title),
    eyebrow: String(data.eyebrow || fallback.eyebrow),
    summary: String(data.summary || fallback.summary),
    seoTitle: String(data.seoTitle || fallback.seoTitle),
    seoDescription: String(data.seoDescription || fallback.seoDescription),
    sections: Array.isArray(data.sections)
      ? (data.sections as SitePageRecord['sections'])
      : fallback.sections,
    faqItems: Array.isArray(data.faqItems)
      ? (data.faqItems as SitePageRecord['faqItems'])
      : fallback.faqItems,
    published: data.published !== undefined ? Boolean(data.published) : true,
    updatedAt: toIsoString(data.updatedAt),
  };
}

function mapHomepageSectionDoc(id: string, data: Record<string, unknown>): HomepageSectionRecord {
  return {
    id,
    type: (data.type as HomepageSectionRecord['type']) || 'featured_listings',
    eyebrow: String(data.eyebrow || ''),
    title: String(data.title || ''),
    subtitle: String(data.subtitle || ''),
    ctaLabel: String(data.ctaLabel || ''),
    ctaUrl: String(data.ctaUrl || ''),
    enabled: Boolean(data.enabled),
    displayOrder: Number(data.displayOrder ?? 10),
    updatedAt: toIsoString(data.updatedAt),
  };
}

function mapFormConfigDoc(id: string, data: Record<string, unknown>): FormConfigRecord {
  return {
    id,
    formType: (data.formType as OfficeFormType) || 'tenant_registration',
    slug: String(data.slug || id),
    title: String(data.title || ''),
    shortTitle: String(data.shortTitle || ''),
    description: String(data.description || ''),
    category: (data.category as OfficeFormCategory) || 'property',
    referencePrefix: String(data.referencePrefix || 'FRM'),
    version: String(data.version || '2.0'),
    accessLevel: (data.accessLevel as FormConfigRecord['accessLevel']) || 'admin',
    mode: (data.mode as FormConfigRecord['mode']) || 'both',
    collectsSubmissions: Boolean(data.collectsSubmissions),
    dataNotice: String(data.dataNotice || ''),
    retentionPolicy: String(data.retentionPolicy || ''),
    legalDisclaimer: String(data.legalDisclaimer || ''),
    highlights: Array.isArray(data.highlights) ? data.highlights.map(String) : [],
    enabled: Boolean(data.enabled),
    displayOrder: Number(data.displayOrder ?? 10),
    updatedAt: toIsoString(data.updatedAt),
  };
}

function mapFormSubmissionDoc(id: string, data: Record<string, unknown>): OfficeFormSubmission {
  return {
    id,
    formId: data.formId ? String(data.formId) : undefined,
    formType: (data.formType as OfficeFormType) || 'tenant_registration',
    category: (data.category as OfficeFormCategory) || 'property',
    referenceNo: String(data.referenceNo || ''),
    applicantName: String(data.applicantName || ''),
    contactPhone: String(data.contactPhone || ''),
    contactEmail: String(data.contactEmail || ''),
    summary: String(data.summary || ''),
    payloadJson: String(data.payloadJson || '{}'),
    senderUid: String(data.senderUid || ''),
    status: (data.status as OfficeFormStatus) || 'new',
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

function buildSanitizedListingPayload(
  input: ListingDraftInput,
  ownerUid: string,
  extra: {
    status: ListingStatus;
    featured: boolean;
    adminReviewNotes: string;
    viewsCount: number;
    isCreate: boolean;
  }
) {
  const cleanImages = input.imageUrls
    .map((u) => u.trim().slice(0, 1000))
    .filter(Boolean)
    .slice(0, 12);
  const cleanDescriptionImages = sanitizeImageUrlList(
    input.descriptionImages || [],
    MAX_DESCRIPTION_IMAGES
  );
  const cleanVideos = normalizeListingVideos(input.videos, {
    videoUrl: input.videoUrl,
    videoTitle: input.videoTitle,
    videoPosterUrl: input.videoPosterUrl,
    fallbackTitle: input.title,
  });
  const coverImage = (input.coverImage?.trim() || cleanImages[0] || '').slice(0, 1000);
  const contactVisible = Boolean(input.ownerContactVisible);
  const cleanCity = input.city.trim().slice(0, 80);
  const cleanLocality = input.locality.trim().slice(0, 100);

  const payload: Record<string, unknown> = {
    title: input.title.trim().slice(0, 140),
    description: input.description.trim().slice(0, MAX_DESCRIPTION_LENGTH),
    descriptionImages: cleanDescriptionImages,
    price: Number(input.price),
    currency: input.currency,
    listingType: input.listingType,
    negotiable: Boolean(input.negotiable),
    status: extra.status,
    propertyType: input.propertyType,
    bedrooms: Math.round(Number(input.bedrooms)),
    bathrooms: Math.round(Number(input.bathrooms)),
    area: Number(input.area),
    areaUnit: input.areaUnit,
    floorNumber: Math.round(Number(input.floorNumber)),
    totalFloors: Math.round(Number(input.totalFloors)),
    furnishing: input.furnishing,
    parking: input.parking.trim().slice(0, 80),
    propertyAge: input.propertyAge.trim().slice(0, 60),
    amenities: input.amenities.map((a) => a.trim().slice(0, 40)).filter(Boolean).slice(0, 20),
    address: input.address.trim().slice(0, 240),
    locality: cleanLocality,
    localityId: (input.localityId || '').trim().slice(0, 128),
    localitySlug: (input.localitySlug || slugify(cleanLocality)).trim().slice(0, 120),
    city: cleanCity,
    cityId: (input.cityId || '').trim().slice(0, 128),
    citySlug: (input.citySlug || slugify(cleanCity)).trim().slice(0, 100),
    state: input.state.trim().slice(0, 80),
    postalCode: input.postalCode.trim().slice(0, 20),
    country: input.country.trim().slice(0, 80),
    imageUrls: cleanImages,
    coverImage,
    videoUrl: cleanVideos[0]?.url || '',
    videoTitle: cleanVideos[0]?.title || '',
    videoPosterUrl: cleanVideos[0]?.posterUrl || '',
    videos: cleanVideos,
    facing: input.facing || '',
    availableFrom: (input.availableFrom || '').trim().slice(0, 40),
    preferredTenants: (input.preferredTenants || '').trim().slice(0, 80),
    leaseTerm: (input.leaseTerm || '').trim().slice(0, 60),
    waterSupply: (input.waterSupply || '').trim().slice(0, 80),
    powerBackup: (input.powerBackup || '').trim().slice(0, 80),
    flooringType: (input.flooringType || '').trim().slice(0, 80),
    societyName: (input.societyName || '').trim().slice(0, 120),
    reraId: (input.reraId || '').trim().slice(0, 80),
    gatedSecurity: Boolean(input.gatedSecurity),
    petFriendly: Boolean(input.petFriendly),
    nearbyLandmarks: (input.nearbyLandmarks || [])
      .map((item) => item.trim().slice(0, 120))
      .filter(Boolean)
      .slice(0, 12),
    houseRules: (input.houseRules || [])
      .map((item) => item.trim().slice(0, 160))
      .filter(Boolean)
      .slice(0, 12),
    ownerUid,
    ownerName: input.ownerName.trim().slice(0, 100),
    ownerContactVisible: contactVisible,
    ownerPhone: contactVisible ? input.ownerPhone.trim().slice(0, 30) : '',
    ownerEmail: contactVisible ? input.ownerEmail.trim().slice(0, 200) : '',
    adminReviewNotes: extra.adminReviewNotes.trim().slice(0, 1000),
    featured: extra.featured,
    viewsCount: extra.viewsCount,
    updatedAt: serverTimestamp(),
  };

  if (typeof input.securityDeposit === 'number' && Number.isFinite(input.securityDeposit) && input.securityDeposit >= 0) {
    payload.securityDeposit = Math.min(1000000000, input.securityDeposit);
  }
  if (typeof input.maintenanceFee === 'number' && Number.isFinite(input.maintenanceFee) && input.maintenanceFee >= 0) {
    payload.maintenanceFee = Math.min(10000000, input.maintenanceFee);
  }
  if (typeof input.carpetArea === 'number' && Number.isFinite(input.carpetArea) && input.carpetArea >= 0) {
    payload.carpetArea = Math.min(100000, input.carpetArea);
  }
  if (typeof input.balconies === 'number' && Number.isFinite(input.balconies) && input.balconies >= 0) {
    payload.balconies = Math.max(0, Math.min(10, Math.round(input.balconies)));
  }
  if (typeof input.latitude === 'number' && Number.isFinite(input.latitude)) {
    payload.latitude = input.latitude;
  }
  if (typeof input.longitude === 'number' && Number.isFinite(input.longitude)) {
    payload.longitude = input.longitude;
  }
  if (extra.isCreate) {
    payload.createdAt = serverTimestamp();
  }

  return payload;
}

// ------------------------------------------------------------------
// Admin Audit Logging Helper (best-effort append-only log)
// ------------------------------------------------------------------
export async function logAdminAction(input: {
  actorUid: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
}): Promise<void> {
  if (!input.actorUid) return;
  try {
    const newRef = doc(collection(db, 'adminAuditLogs'));
    await setDoc(newRef, {
      actorUid: input.actorUid.slice(0, 128),
      actorEmail: input.actorEmail.slice(0, 200),
      action: input.action.slice(0, 80),
      targetType: input.targetType.slice(0, 60),
      targetId: input.targetId.slice(0, 128),
      summary: input.summary.slice(0, 400),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Audit log write skipped:', err);
  }
}

export async function adminFetchAuditLogs(): Promise<AdminAuditLogRecord[]> {
  const path = 'adminAuditLogs';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          actorUid: String(data.actorUid || ''),
          actorEmail: String(data.actorEmail || ''),
          action: String(data.action || ''),
          targetType: String(data.targetType || ''),
          targetId: String(data.targetId || ''),
          summary: String(data.summary || ''),
          createdAt: toIsoString(data.createdAt),
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// ------------------------------------------------------------------
// Site Settings (Canonical Brand + Features + Navigation)
// ------------------------------------------------------------------
function mapSiteSettingsDoc(d: Record<string, unknown>): {
  settings: SiteSettings;
  isDefaultFallback: boolean;
} {
  const updatedAtIso = toIsoString(d.updatedAt);
  if (isPreRebrandRecord(updatedAtIso)) {
    return { settings: DEFAULT_SITE_SETTINGS, isDefaultFallback: true };
  }
  const featuresObj = (d.features && typeof d.features === 'object'
    ? d.features
    : {}) as Partial<SiteSettings['features']>;
  const navObj = (d.navigation && typeof d.navigation === 'object'
    ? d.navigation
    : {}) as Partial<SiteSettings['navigation']>;
  const socialObj = (d.socialLinks && typeof d.socialLinks === 'object'
    ? d.socialLinks
    : {}) as Partial<SiteSettings['socialLinks']>;

  const merged: SiteSettings = {
    activeBrandPreset:
      (d.activeBrandPreset as SiteSettings['activeBrandPreset']) ||
      DEFAULT_SITE_SETTINGS.activeBrandPreset,
    siteName: String(d.siteName || DEFAULT_SITE_SETTINGS.siteName),
    shortName: String(d.shortName || DEFAULT_SITE_SETTINGS.shortName),
    tagline: String(d.tagline || DEFAULT_SITE_SETTINGS.tagline),
    logoUrl: String(d.logoUrl || ''),
    accentColor: String(d.accentColor || DEFAULT_SITE_SETTINGS.accentColor),
    primaryColor: String(d.primaryColor || DEFAULT_SITE_SETTINGS.primaryColor),
    heroHeadline: String(d.heroHeadline || DEFAULT_SITE_SETTINGS.heroHeadline),
    heroSubhead: String(d.heroSubhead || DEFAULT_SITE_SETTINGS.heroSubhead),
    heroImageUrl: String(d.heroImageUrl || DEFAULT_SITE_SETTINGS.heroImageUrl),
    heroPrimaryCtaLabel: String(
      d.heroPrimaryCtaLabel || DEFAULT_SITE_SETTINGS.heroPrimaryCtaLabel
    ),
    heroPrimaryCtaUrl: String(d.heroPrimaryCtaUrl || DEFAULT_SITE_SETTINGS.heroPrimaryCtaUrl),
    heroSecondaryCtaLabel: String(
      d.heroSecondaryCtaLabel || DEFAULT_SITE_SETTINGS.heroSecondaryCtaLabel
    ),
    heroSecondaryCtaUrl: String(
      d.heroSecondaryCtaUrl || DEFAULT_SITE_SETTINGS.heroSecondaryCtaUrl
    ),
    defaultSearchListingType:
      (d.defaultSearchListingType as SiteSettings['defaultSearchListingType']) ||
      DEFAULT_SITE_SETTINGS.defaultSearchListingType,
    defaultCitySlug: String(d.defaultCitySlug ?? DEFAULT_SITE_SETTINGS.defaultCitySlug),
    contactEmail: String(d.contactEmail || DEFAULT_SITE_SETTINGS.contactEmail),
    contactPhone: String(d.contactPhone || DEFAULT_SITE_SETTINGS.contactPhone),
    officeAddress: String(d.officeAddress || DEFAULT_SITE_SETTINGS.officeAddress),
    websiteUrl: String(d.websiteUrl || DEFAULT_SITE_SETTINGS.websiteUrl),
    socialLinks: {
      linkedin: String(socialObj.linkedin || ''),
      instagram: String(socialObj.instagram || ''),
      facebook: String(socialObj.facebook || ''),
      youtube: String(socialObj.youtube || ''),
    },
    seoDefaultTitle: String(d.seoDefaultTitle || DEFAULT_SITE_SETTINGS.seoDefaultTitle),
    seoDefaultDescription: String(
      d.seoDefaultDescription || DEFAULT_SITE_SETTINGS.seoDefaultDescription
    ),
    currency: (d.currency as SiteSettings['currency']) || DEFAULT_SITE_SETTINGS.currency,
    featuredListingIds: Array.isArray(d.featuredListingIds)
      ? d.featuredListingIds.map(String)
      : DEFAULT_SITE_SETTINGS.featuredListingIds,
    announcement: String(d.announcement || ''),
    features: {
      salesEnabled:
        featuresObj.salesEnabled !== undefined
          ? Boolean(featuresObj.salesEnabled)
          : DEFAULT_SITE_SETTINGS.features.salesEnabled,
      rentalsEnabled:
        featuresObj.rentalsEnabled !== undefined
          ? Boolean(featuresObj.rentalsEnabled)
          : DEFAULT_SITE_SETTINGS.features.rentalsEnabled,
      propertyManagementEnabled:
        featuresObj.propertyManagementEnabled !== undefined
          ? Boolean(featuresObj.propertyManagementEnabled)
          : DEFAULT_SITE_SETTINGS.features.propertyManagementEnabled,
      comparisonEnabled:
        featuresObj.comparisonEnabled !== undefined
          ? Boolean(featuresObj.comparisonEnabled)
          : DEFAULT_SITE_SETTINGS.features.comparisonEnabled,
      formsEnabled:
        featuresObj.formsEnabled !== undefined
          ? Boolean(featuresObj.formsEnabled)
          : DEFAULT_SITE_SETTINGS.features.formsEnabled,
      mapsEnabled:
        featuresObj.mapsEnabled !== undefined
          ? Boolean(featuresObj.mapsEnabled)
          : DEFAULT_SITE_SETTINGS.features.mapsEnabled,
      servicesPageEnabled:
        featuresObj.servicesPageEnabled !== undefined
          ? Boolean(featuresObj.servicesPageEnabled)
          : DEFAULT_SITE_SETTINGS.features.servicesPageEnabled,
    },
    navigation: {
      headerLinks: Array.isArray(navObj.headerLinks)
        ? navObj.headerLinks
        : DEFAULT_SITE_SETTINGS.navigation.headerLinks,
      footerExploreLinks: Array.isArray(navObj.footerExploreLinks)
        ? navObj.footerExploreLinks
        : DEFAULT_SITE_SETTINGS.navigation.footerExploreLinks,
      footerOwnerLinks: Array.isArray(navObj.footerOwnerLinks)
        ? navObj.footerOwnerLinks
        : DEFAULT_SITE_SETTINGS.navigation.footerOwnerLinks,
    },
    marketingStats: Array.isArray(d.marketingStats)
      ? (d.marketingStats as SiteSettings['marketingStats'])
      : [],
    updatedAt: updatedAtIso,
  };
  return { settings: merged, isDefaultFallback: false };
}

export async function fetchSiteSettings(): Promise<{
  settings: SiteSettings;
  isDefaultFallback: boolean;
}> {
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'public'));
    if (!snap.exists()) {
      return { settings: DEFAULT_SITE_SETTINGS, isDefaultFallback: true };
    }
    return mapSiteSettingsDoc(snap.data());
  } catch {
    return { settings: DEFAULT_SITE_SETTINGS, isDefaultFallback: true };
  }
}

export async function saveSiteSettings(
  settings: Omit<SiteSettings, 'updatedAt'>,
  actor?: { uid: string; email: string }
): Promise<void> {
  const path = 'siteSettings/public';
  try {
    await setDoc(doc(db, 'siteSettings', 'public'), {
      activeBrandPreset: settings.activeBrandPreset,
      siteName: settings.siteName.trim().slice(0, 80),
      shortName: settings.shortName.trim().slice(0, 20),
      tagline: settings.tagline.trim().slice(0, 240),
      logoUrl: settings.logoUrl.trim().slice(0, 1000),
      accentColor: settings.accentColor.trim().slice(0, 20),
      primaryColor: settings.primaryColor.trim().slice(0, 20),
      heroHeadline: settings.heroHeadline.trim().slice(0, 160),
      heroSubhead: settings.heroSubhead.trim().slice(0, 320),
      heroImageUrl: settings.heroImageUrl.trim().slice(0, 1000),
      heroPrimaryCtaLabel: settings.heroPrimaryCtaLabel.trim().slice(0, 60),
      heroPrimaryCtaUrl: settings.heroPrimaryCtaUrl.trim().slice(0, 240),
      heroSecondaryCtaLabel: settings.heroSecondaryCtaLabel.trim().slice(0, 60),
      heroSecondaryCtaUrl: settings.heroSecondaryCtaUrl.trim().slice(0, 240),
      defaultSearchListingType: settings.defaultSearchListingType,
      defaultCitySlug: settings.defaultCitySlug.trim().slice(0, 80),
      contactEmail: settings.contactEmail.trim().slice(0, 200),
      contactPhone: settings.contactPhone.trim().slice(0, 40),
      officeAddress: settings.officeAddress.trim().slice(0, 300),
      websiteUrl: settings.websiteUrl.trim().slice(0, 240),
      socialLinks: settings.socialLinks,
      seoDefaultTitle: settings.seoDefaultTitle.trim().slice(0, 140),
      seoDefaultDescription: settings.seoDefaultDescription.trim().slice(0, 300),
      currency: settings.currency,
      featuredListingIds: settings.featuredListingIds.slice(0, 12),
      announcement: settings.announcement.trim().slice(0, 240),
      features: settings.features,
      navigation: settings.navigation,
      marketingStats: settings.marketingStats.slice(0, 8),
      updatedAt: serverTimestamp(),
    });
    if (actor) {
      await logAdminAction({
        actorUid: actor.uid,
        actorEmail: actor.email,
        action: 'update_site_settings',
        targetType: 'siteSettings',
        targetId: 'public',
        summary: `Updated site settings (${settings.siteName}, preset: ${settings.activeBrandPreset})`,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ------------------------------------------------------------------
// Cities & Localities CRUD
// ------------------------------------------------------------------
export async function fetchPublicCities(): Promise<{ cities: CityRecord[]; usingSamples: boolean }> {
  try {
    const q = query(collection(db, 'cities'), where('enabled', '==', true));
    const snap = await getDocs(q);
    if (snap.empty) {
      return { cities: DEFAULT_CITIES.filter((c) => c.enabled), usingSamples: true };
    }
    const items = snap.docs
      .map((d) => mapCityDoc(d.id, d.data()))
      .sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));
    if (items.every((c) => isPreRebrandRecord(c.updatedAt))) {
      return { cities: DEFAULT_CITIES.filter((c) => c.enabled), usingSamples: true };
    }
    return { cities: items, usingSamples: false };
  } catch {
    return { cities: DEFAULT_CITIES.filter((c) => c.enabled), usingSamples: true };
  }
}

export async function fetchPublicLocalities(): Promise<{
  localities: LocalityRecord[];
  usingSamples: boolean;
}> {
  try {
    const q = query(collection(db, 'localities'), where('enabled', '==', true));
    const snap = await getDocs(q);
    if (snap.empty) {
      return { localities: DEFAULT_LOCALITIES.filter((l) => l.enabled), usingSamples: true };
    }
    const items = snap.docs
      .map((d) => mapLocalityDoc(d.id, d.data()))
      .sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));
    if (items.every((l) => isPreRebrandRecord(l.updatedAt))) {
      return { localities: DEFAULT_LOCALITIES.filter((l) => l.enabled), usingSamples: true };
    }
    return { localities: items, usingSamples: false };
  } catch {
    return { localities: DEFAULT_LOCALITIES.filter((l) => l.enabled), usingSamples: true };
  }
}

export async function adminFetchAllCities(): Promise<CityRecord[]> {
  const path = 'cities';
  try {
    const snap = await getDocs(collection(db, path));
    const items = snap.docs
      .map((d) => mapCityDoc(d.id, d.data()))
      .sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));
    if (items.length === 0 || items.every((c) => isPreRebrandRecord(c.updatedAt))) {
      return DEFAULT_CITIES;
    }
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminSaveCity(
  city: Omit<CityRecord, 'updatedAt'>,
  actor?: { uid: string; email: string }
): Promise<void> {
  const id = city.id || `city-${slugify(city.name)}`;
  const path = `cities/${id}`;
  try {
    await setDoc(doc(db, 'cities', id), {
      name: city.name.trim().slice(0, 80),
      slug: (city.slug || slugify(city.name)).trim().toLowerCase().slice(0, 80),
      state: city.state.trim().slice(0, 80),
      country: city.country.trim().slice(0, 80) || 'India',
      description: city.description.trim().slice(0, 1000),
      seoTitle: city.seoTitle.trim().slice(0, 140),
      seoDescription: city.seoDescription.trim().slice(0, 300),
      heroImageUrl: city.heroImageUrl.trim().slice(0, 1000),
      enabled: Boolean(city.enabled),
      featured: Boolean(city.featured),
      displayOrder: Math.max(0, Math.min(1000, Math.round(Number(city.displayOrder || 1)))),
      isSample: Boolean(city.isSample),
      updatedAt: serverTimestamp(),
    });
    if (actor) {
      await logAdminAction({
        actorUid: actor.uid,
        actorEmail: actor.email,
        action: 'save_city',
        targetType: 'city',
        targetId: id,
        summary: `Saved city "${city.name}" (enabled: ${city.enabled})`,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminDeleteCity(
  cityId: string,
  actor?: { uid: string; email: string }
): Promise<void> {
  const path = `cities/${cityId}`;
  try {
    await deleteDoc(doc(db, 'cities', cityId));
    if (actor) {
      await logAdminAction({
        actorUid: actor.uid,
        actorEmail: actor.email,
        action: 'delete_city',
        targetType: 'city',
        targetId: cityId,
        summary: `Deleted city record ${cityId}`,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminFetchAllLocalities(): Promise<LocalityRecord[]> {
  const path = 'localities';
  try {
    const snap = await getDocs(collection(db, path));
    const items = snap.docs
      .map((d) => mapLocalityDoc(d.id, d.data()))
      .sort((a, b) => a.citySlug.localeCompare(b.citySlug) || a.displayOrder - b.displayOrder);
    if (items.length === 0 || items.every((l) => isPreRebrandRecord(l.updatedAt))) {
      return DEFAULT_LOCALITIES;
    }
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminSaveLocality(
  locality: Omit<LocalityRecord, 'updatedAt'>,
  actor?: { uid: string; email: string }
): Promise<void> {
  const id = locality.id || `loc-${locality.citySlug}-${slugify(locality.name)}`;
  const path = `localities/${id}`;
  try {
    await setDoc(doc(db, 'localities', id), {
      cityId: locality.cityId.trim().slice(0, 128),
      citySlug: locality.citySlug.trim().toLowerCase().slice(0, 80),
      name: locality.name.trim().slice(0, 100),
      slug: (locality.slug || slugify(locality.name)).trim().toLowerCase().slice(0, 100),
      postalCodes: locality.postalCodes.map((p) => p.trim()).filter(Boolean).slice(0, 20),
      description: locality.description.trim().slice(0, 1000),
      highlights: locality.highlights.map((h) => h.trim()).filter(Boolean).slice(0, 12),
      enabled: Boolean(locality.enabled),
      featured: Boolean(locality.featured),
      displayOrder: Math.max(0, Math.min(1000, Math.round(Number(locality.displayOrder || 1)))),
      isSample: Boolean(locality.isSample),
      updatedAt: serverTimestamp(),
    });
    if (actor) {
      await logAdminAction({
        actorUid: actor.uid,
        actorEmail: actor.email,
        action: 'save_locality',
        targetType: 'locality',
        targetId: id,
        summary: `Saved locality "${locality.name}" under ${locality.citySlug} (enabled: ${locality.enabled})`,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminDeleteLocality(
  localityId: string,
  actor?: { uid: string; email: string }
): Promise<void> {
  const path = `localities/${localityId}`;
  try {
    await deleteDoc(doc(db, 'localities', localityId));
    if (actor) {
      await logAdminAction({
        actorUid: actor.uid,
        actorEmail: actor.email,
        action: 'delete_locality',
        targetType: 'locality',
        targetId: localityId,
        summary: `Deleted locality ${localityId}`,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminSeedCitiesAndLocalities(actor?: {
  uid: string;
  email: string;
}): Promise<{ cities: number; localities: number }> {
  try {
    await Promise.all([
      ...DEFAULT_CITIES.map((city) => {
        const { id, updatedAt: _u, ...rest } = city;
        return setDoc(doc(db, 'cities', id), {
          ...rest,
          updatedAt: serverTimestamp(),
        });
      }),
      ...DEFAULT_LOCALITIES.map((loc) => {
        const { id, updatedAt: _u, ...rest } = loc;
        return setDoc(doc(db, 'localities', id), {
          ...rest,
          updatedAt: serverTimestamp(),
        });
      }),
    ]);
    if (actor) {
      await logAdminAction({
        actorUid: actor.uid,
        actorEmail: actor.email,
        action: 'seed_locations',
        targetType: 'city',
        targetId: 'batch',
        summary: `Seeded ${DEFAULT_CITIES.length} starter cities and ${DEFAULT_LOCALITIES.length} editable sample localities (including 8 Hyderabad localities)`,
      });
    }
    return { cities: DEFAULT_CITIES.length, localities: DEFAULT_LOCALITIES.length };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'cities');
  }
}

// ------------------------------------------------------------------
// Homepage Sections & Site Pages CMS
// ------------------------------------------------------------------
export async function fetchPublicHomepageSections(): Promise<HomepageSectionRecord[]> {
  try {
    const q = query(collection(db, 'homepageSections'), where('enabled', '==', true));
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_HOMEPAGE_SECTIONS;
    const items = snap.docs
      .map((d) => mapHomepageSectionDoc(d.id, d.data()))
      .sort((a, b) => a.displayOrder - b.displayOrder);
    if (items.every((s) => isPreRebrandRecord(s.updatedAt))) {
      return DEFAULT_HOMEPAGE_SECTIONS;
    }
    return items;
  } catch {
    return DEFAULT_HOMEPAGE_SECTIONS;
  }
}

export async function adminFetchAllHomepageSections(): Promise<HomepageSectionRecord[]> {
  const path = 'homepageSections';
  try {
    const snap = await getDocs(collection(db, path));
    if (snap.empty) return DEFAULT_HOMEPAGE_SECTIONS;
    const items = snap.docs
      .map((d) => mapHomepageSectionDoc(d.id, d.data()))
      .sort((a, b) => a.displayOrder - b.displayOrder);
    if (items.every((s) => isPreRebrandRecord(s.updatedAt))) {
      return DEFAULT_HOMEPAGE_SECTIONS;
    }
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminSaveHomepageSection(
  section: Omit<HomepageSectionRecord, 'updatedAt'>,
  actor?: { uid: string; email: string }
): Promise<void> {
  const path = `homepageSections/${section.id}`;
  try {
    await setDoc(doc(db, 'homepageSections', section.id), {
      type: section.type,
      eyebrow: section.eyebrow.trim().slice(0, 80),
      title: section.title.trim().slice(0, 160),
      subtitle: section.subtitle.trim().slice(0, 400),
      ctaLabel: section.ctaLabel.trim().slice(0, 60),
      ctaUrl: section.ctaUrl.trim().slice(0, 240),
      enabled: Boolean(section.enabled),
      displayOrder: Math.max(0, Math.min(100, Math.round(Number(section.displayOrder)))),
      updatedAt: serverTimestamp(),
    });
    if (actor) {
      await logAdminAction({
        actorUid: actor.uid,
        actorEmail: actor.email,
        action: 'save_homepage_section',
        targetType: 'homepageSection',
        targetId: section.id,
        summary: `Saved homepage section "${section.title}" (order ${section.displayOrder}, enabled: ${section.enabled})`,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminDeleteHomepageSection(sectionId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'homepageSections', sectionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `homepageSections/${sectionId}`);
  }
}

export async function fetchPublicSitePages(): Promise<Record<SitePageSlug, SitePageRecord>> {
  const merged: Record<SitePageSlug, SitePageRecord> = { ...DEFAULT_SITE_PAGES };
  try {
    const q = query(collection(db, 'sitePages'), where('published', '==', true));
    const snap = await getDocs(q);
    snap.docs.forEach((d) => {
      const mapped = mapSitePageDoc(d.id, d.data());
      if (!isPreRebrandRecord(mapped.updatedAt)) {
        merged[mapped.slug] = mapped;
      }
    });
  } catch {
    // Fallback cleanly to defaults
  }
  return merged;
}

export async function adminFetchAllSitePages(): Promise<Record<SitePageSlug, SitePageRecord>> {
  const merged: Record<SitePageSlug, SitePageRecord> = { ...DEFAULT_SITE_PAGES };
  try {
    const snap = await getDocs(collection(db, 'sitePages'));
    snap.docs.forEach((d) => {
      const mapped = mapSitePageDoc(d.id, d.data());
      if (!isPreRebrandRecord(mapped.updatedAt)) {
        merged[mapped.slug] = mapped;
      }
    });
    return merged;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'sitePages');
  }
}

export async function adminSaveSitePage(
  page: Omit<SitePageRecord, 'updatedAt'>,
  actor?: { uid: string; email: string }
): Promise<void> {
  const path = `sitePages/${page.slug}`;
  try {
    await setDoc(doc(db, 'sitePages', page.slug), {
      slug: page.slug,
      title: page.title.trim().slice(0, 160),
      eyebrow: page.eyebrow.trim().slice(0, 80),
      summary: page.summary.trim().slice(0, 600),
      seoTitle: page.seoTitle.trim().slice(0, 140),
      seoDescription: page.seoDescription.trim().slice(0, 300),
      sections: page.sections.slice(0, 20),
      faqItems: (page.faqItems || []).slice(0, 30),
      published: Boolean(page.published),
      updatedAt: serverTimestamp(),
    });
    if (actor) {
      await logAdminAction({
        actorUid: actor.uid,
        actorEmail: actor.email,
        action: 'save_site_page',
        targetType: 'sitePage',
        targetId: page.slug,
        summary: `Updated CMS page "/${page.slug}" (published: ${page.published})`,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ------------------------------------------------------------------
// Admin-Managed Forms Catalog (forms) & Submissions (formSubmissions)
// ------------------------------------------------------------------
export async function fetchAccessibleFormConfigs(isAdminUser: boolean): Promise<FormConfigRecord[]> {
  try {
    if (isAdminUser) {
      const snap = await getDocs(collection(db, 'forms'));
      if (snap.empty) return DEFAULT_FORM_CONFIGS;
      const items = snap.docs
        .map((d) => mapFormConfigDoc(d.id, d.data()))
        .filter((f) => !isPreRebrandRecord(f.updatedAt))
        .sort((a, b) => a.displayOrder - b.displayOrder);
      return items.length > 0 ? items : DEFAULT_FORM_CONFIGS;
    }
    const q = query(
      collection(db, 'forms'),
      where('enabled', '==', true),
      where('accessLevel', '==', 'public')
    );
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_FORM_CONFIGS;
    const freshDocs = snap.docs
      .map((d) => mapFormConfigDoc(d.id, d.data()))
      .filter((f) => !isPreRebrandRecord(f.updatedAt));
    if (freshDocs.length === 0) return DEFAULT_FORM_CONFIGS;
    const liveBySlug = new Map(freshDocs.map((mapped) => [mapped.slug, mapped]));
    return DEFAULT_FORM_CONFIGS.map((def) => liveBySlug.get(def.slug) || def).sort(
      (a, b) => a.displayOrder - b.displayOrder
    );
  } catch {
    return DEFAULT_FORM_CONFIGS;
  }
}

export async function adminFetchAllFormConfigs(): Promise<FormConfigRecord[]> {
  const path = 'forms';
  try {
    const snap = await getDocs(collection(db, path));
    if (snap.empty) return DEFAULT_FORM_CONFIGS;
    const items = snap.docs
      .map((d) => mapFormConfigDoc(d.id, d.data()))
      .filter((f) => !isPreRebrandRecord(f.updatedAt))
      .sort((a, b) => a.displayOrder - b.displayOrder);
    return items.length > 0 ? items : DEFAULT_FORM_CONFIGS;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminSaveFormConfig(
  form: Omit<FormConfigRecord, 'updatedAt'>,
  actor?: { uid: string; email: string }
): Promise<void> {
  const path = `forms/${form.id}`;
  try {
    await setDoc(doc(db, 'forms', form.id), {
      formType: form.formType,
      slug: form.slug.trim().toLowerCase().slice(0, 80),
      title: form.title.trim().slice(0, 120),
      shortTitle: form.shortTitle.trim().slice(0, 60),
      description: form.description.trim().slice(0, 500),
      category: form.category,
      referencePrefix: form.referencePrefix.trim().toUpperCase().slice(0, 10),
      version: form.version.trim().slice(0, 20) || '2.0',
      accessLevel: form.accessLevel,
      mode: form.mode,
      collectsSubmissions: Boolean(form.collectsSubmissions),
      dataNotice: form.dataNotice.trim().slice(0, 500),
      retentionPolicy: form.retentionPolicy.trim().slice(0, 300),
      legalDisclaimer: form.legalDisclaimer.trim().slice(0, 500),
      highlights: form.highlights.map((h) => h.trim()).filter(Boolean).slice(0, 10),
      enabled: Boolean(form.enabled),
      displayOrder: Math.max(0, Math.min(100, Math.round(Number(form.displayOrder)))),
      updatedAt: serverTimestamp(),
    });
    if (actor) {
      await logAdminAction({
        actorUid: actor.uid,
        actorEmail: actor.email,
        action: 'save_form_config',
        targetType: 'form',
        targetId: form.id,
        summary: `Updated form "${form.title}" (access: ${form.accessLevel}, enabled: ${form.enabled})`,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminSeedDefaultForms(actor?: { uid: string; email: string }): Promise<number> {
  try {
    await Promise.all(
      DEFAULT_FORM_CONFIGS.map((f) => {
        const { id, updatedAt: _u, ...rest } = f;
        return setDoc(doc(db, 'forms', id), { ...rest, updatedAt: serverTimestamp() });
      })
    );
    if (actor) {
      await logAdminAction({
        actorUid: actor.uid,
        actorEmail: actor.email,
        action: 'seed_forms',
        targetType: 'form',
        targetId: 'batch',
        summary: `Seeded ${DEFAULT_FORM_CONFIGS.length} governed form definitions`,
      });
    }
    return DEFAULT_FORM_CONFIGS.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'forms');
  }
}

export async function submitOfficeForm(input: {
  formId?: string;
  formType: OfficeFormType;
  category: OfficeFormCategory;
  referenceNo: string;
  applicantName: string;
  contactPhone: string;
  contactEmail: string;
  summary: string;
  payload: Record<string, unknown>;
  senderUid: string;
}): Promise<string> {
  const newRef = doc(collection(db, 'formSubmissions'));
  const path = `formSubmissions/${newRef.id}`;
  try {
    const serialized = JSON.stringify(input.payload).slice(0, 15900);
    await setDoc(newRef, {
      formId: (input.formId || `form-${input.formType.replace(/_/g, '-')}`).slice(0, 128),
      formType: input.formType,
      category: input.category,
      referenceNo: input.referenceNo.trim().slice(0, 40),
      applicantName: input.applicantName.trim().slice(0, 120) || 'Unnamed Entry',
      contactPhone: input.contactPhone.trim().slice(0, 30),
      contactEmail: input.contactEmail.trim().slice(0, 200),
      summary: input.summary.trim().slice(0, 240),
      payloadJson: serialized,
      senderUid: input.senderUid.trim().slice(0, 128),
      status: 'new',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return newRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchUserOfficeForms(uid: string): Promise<OfficeFormSubmission[]> {
  try {
    const [newSnap, legacySnap] = await Promise.all([
      getDocs(query(collection(db, 'formSubmissions'), where('senderUid', '==', uid))),
      getDocs(query(collection(db, 'officeForms'), where('senderUid', '==', uid))).catch(() => null),
    ]);
    const items = [
      ...newSnap.docs.map((d) => mapFormSubmissionDoc(d.id, d.data())),
      ...(legacySnap ? legacySnap.docs.map((d) => mapFormSubmissionDoc(d.id, d.data())) : []),
    ];
    return items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'formSubmissions');
  }
}

export async function adminFetchOfficeForms(): Promise<OfficeFormSubmission[]> {
  try {
    const [newSnap, legacySnap] = await Promise.all([
      getDocs(collection(db, 'formSubmissions')),
      getDocs(collection(db, 'officeForms')).catch(() => null),
    ]);
    const items = [
      ...newSnap.docs.map((d) => mapFormSubmissionDoc(d.id, d.data())),
      ...(legacySnap ? legacySnap.docs.map((d) => mapFormSubmissionDoc(d.id, d.data())) : []),
    ];
    return items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'formSubmissions');
  }
}

export async function adminUpdateOfficeFormStatus(
  submissionId: string,
  status: OfficeFormStatus
): Promise<void> {
  try {
    const primaryRef = doc(db, 'formSubmissions', submissionId);
    const snap = await getDoc(primaryRef);
    if (snap.exists()) {
      await updateDoc(primaryRef, { status, updatedAt: serverTimestamp() });
      return;
    }
    await updateDoc(doc(db, 'officeForms', submissionId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `formSubmissions/${submissionId}`);
  }
}

export async function adminDeleteOfficeForm(submissionId: string): Promise<void> {
  try {
    const primaryRef = doc(db, 'formSubmissions', submissionId);
    const snap = await getDoc(primaryRef);
    if (snap.exists()) {
      await deleteDoc(primaryRef);
      return;
    }
    await deleteDoc(doc(db, 'officeForms', submissionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `formSubmissions/${submissionId}`);
  }
}

// ------------------------------------------------------------------
// Media Library CRUD
// ------------------------------------------------------------------
export async function adminFetchMediaAssets(): Promise<MediaAssetRecord[]> {
  const path = 'media';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || ''),
          url: String(data.url || ''),
          storagePath: String(data.storagePath || ''),
          altText: String(data.altText || ''),
          category: (data.category as MediaAssetRecord['category']) || 'other',
          contentType: String(data.contentType || ''),
          sizeBytes: Number(data.sizeBytes || 0),
          uploadedByUid: String(data.uploadedByUid || ''),
          createdAt: toIsoString(data.createdAt),
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminSaveMediaAsset(
  asset: Omit<MediaAssetRecord, 'id' | 'createdAt'>,
  actor?: { uid: string; email: string }
): Promise<string> {
  const newRef = doc(collection(db, 'media'));
  try {
    await setDoc(newRef, {
      name: asset.name.trim().slice(0, 160),
      url: asset.url.trim().slice(0, 1200),
      storagePath: asset.storagePath.trim().slice(0, 400),
      altText: asset.altText.trim().slice(0, 240),
      category: asset.category,
      contentType: asset.contentType.trim().slice(0, 80),
      sizeBytes: Math.max(0, Math.round(asset.sizeBytes)),
      uploadedByUid: asset.uploadedByUid.slice(0, 128),
      createdAt: serverTimestamp(),
    });
    if (actor) {
      await logAdminAction({
        actorUid: actor.uid,
        actorEmail: actor.email,
        action: 'upload_media',
        targetType: 'media',
        targetId: newRef.id,
        summary: `Uploaded media asset "${asset.name}" (${asset.category})`,
      });
    }
    return newRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `media/${newRef.id}`);
  }
}

export async function adminUpdateMediaAltText(
  mediaId: string,
  altText: string
): Promise<void> {
  try {
    const snap = await getDoc(doc(db, 'media', mediaId));
    if (!snap.exists()) return;
    await updateDoc(doc(db, 'media', mediaId), {
      altText: altText.trim().slice(0, 240),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `media/${mediaId}`);
  }
}

export async function adminDeleteMediaAsset(mediaId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'media', mediaId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `media/${mediaId}`);
  }
}

// ------------------------------------------------------------------
// Public Listings & Owner Listings CRUD (100% Live Firebase Firestore)
// ------------------------------------------------------------------
export async function fetchPublishedListings(): Promise<{
  listings: Listing[];
  usingSamples: boolean;
}> {
  const path = 'listings';
  try {
    const q = query(collection(db, path), where('status', '==', 'published'));
    const snap = await getDocs(q);
    const live = snap.docs
      .map((d) => mapListingDoc(d.id, d.data()))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return { listings: live, usingSamples: false };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchListingById(listingId: string): Promise<Listing | null> {
  const path = `listings/${listingId}`;
  try {
    const snap = await getDoc(doc(db, 'listings', listingId));
    if (snap.exists()) {
      return mapListingDoc(snap.id, snap.data());
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchOwnerListings(ownerUid: string): Promise<Listing[]> {
  const path = 'listings';
  try {
    const q = query(collection(db, path), where('ownerUid', '==', ownerUid));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapListingDoc(d.id, d.data()))
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createListing(
  input: ListingDraftInput,
  ownerUid: string,
  status: ListingStatus,
  isAdminUser = false
): Promise<string> {
  const newRef = doc(collection(db, 'listings'));
  const path = `listings/${newRef.id}`;
  const safeStatus: ListingStatus = isAdminUser
    ? status
    : status === 'draft'
      ? 'draft'
      : 'pending_review';
  const payload = buildSanitizedListingPayload(input, ownerUid, {
    status: safeStatus,
    featured: false,
    adminReviewNotes: '',
    viewsCount: 0,
    isCreate: true,
  });

  try {
    await setDoc(newRef, payload);
    return newRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateListing(
  listingId: string,
  existingListing: Listing,
  input: ListingDraftInput,
  nextStatus: ListingStatus,
  isAdminUser = false
): Promise<void> {
  const path = `listings/${listingId}`;
  const safeStatus: ListingStatus = isAdminUser
    ? nextStatus
    : nextStatus === 'draft' || nextStatus === 'archived'
      ? nextStatus
      : 'pending_review';

  const payload = buildSanitizedListingPayload(input, existingListing.ownerUid, {
    status: safeStatus,
    featured: existingListing.featured,
    adminReviewNotes: existingListing.adminReviewNotes,
    viewsCount: existingListing.viewsCount,
    isCreate: false,
  });

  delete payload.ownerUid;
  delete payload.createdAt;
  payload.isSample = deleteField();
  if (!isAdminUser) {
    delete payload.featured;
    delete payload.adminReviewNotes;
    delete payload.viewsCount;
  }

  try {
    await updateDoc(doc(db, 'listings', listingId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateListingStatusAsOwner(
  listingId: string,
  status: 'pending_review' | 'archived' | 'draft'
): Promise<void> {
  const path = `listings/${listingId}`;
  try {
    await updateDoc(doc(db, 'listings', listingId), {
      status,
      isSample: deleteField(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteListingDoc(listingId: string): Promise<void> {
  const path = `listings/${listingId}`;
  try {
    await deleteDoc(doc(db, 'listings', listingId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ------------------------------------------------------------------
// Saved Listings
// ------------------------------------------------------------------
export function subscribeSavedListingIds(
  uid: string,
  onChange: (ids: Set<string>) => void
): () => void {
  const path = `users/${uid}/savedListings`;
  return onSnapshot(
    collection(db, 'users', uid, 'savedListings'),
    (snap) => {
      onChange(new Set(snap.docs.map((d) => d.id)));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function toggleSavedListing(
  uid: string,
  listingId: string,
  currentlySaved: boolean
): Promise<boolean> {
  const path = `users/${uid}/savedListings/${listingId}`;
  const ref = doc(db, 'users', uid, 'savedListings', listingId);
  try {
    if (currentlySaved) {
      await deleteDoc(ref);
      return false;
    }
    await setDoc(ref, {
      listingId,
      savedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, currentlySaved ? OperationType.DELETE : OperationType.CREATE, path);
  }
}

// ------------------------------------------------------------------
// Enquiries, Admin-Only Private Notes & Contact Messages
// ------------------------------------------------------------------
export async function submitEnquiry(input: {
  listingId: string;
  listingTitle: string;
  ownerUid: string;
  senderUid: string;
  senderName: string;
  senderEmail: string;
  senderPhone: string;
  message: string;
}): Promise<string> {
  const newRef = doc(collection(db, 'enquiries'));
  const path = `enquiries/${newRef.id}`;
  try {
    await setDoc(newRef, {
      listingId: input.listingId,
      listingTitle: input.listingTitle.trim().slice(0, 140),
      ownerUid: input.ownerUid,
      senderUid: input.senderUid,
      senderName: input.senderName.trim().slice(0, 100),
      senderEmail: input.senderEmail.trim().slice(0, 200),
      senderPhone: input.senderPhone.trim().slice(0, 30),
      message: input.message.trim().slice(0, 2000),
      status: 'new',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return newRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchUserSentEnquiries(senderUid: string): Promise<Enquiry[]> {
  const path = 'enquiries';
  try {
    const q = query(collection(db, path), where('senderUid', '==', senderUid));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapEnquiryDoc(d.id, d.data()))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminFetchEnquiryPrivateNote(
  enquiryId: string
): Promise<EnquiryPrivateNote | null> {
  const path = `enquiries/${enquiryId}/privateNotes/internal`;
  try {
    const snap = await getDoc(doc(db, 'enquiries', enquiryId, 'privateNotes', 'internal'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      id: snap.id,
      enquiryId,
      note: String(d.note || ''),
      authorUid: String(d.authorUid || ''),
      authorEmail: String(d.authorEmail || ''),
      updatedAt: toIsoString(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function adminSaveEnquiryPrivateNote(
  enquiryId: string,
  note: string,
  actor: { uid: string; email: string }
): Promise<void> {
  const path = `enquiries/${enquiryId}/privateNotes/internal`;
  try {
    await setDoc(doc(db, 'enquiries', enquiryId, 'privateNotes', 'internal'), {
      enquiryId,
      note: note.trim().slice(0, 2000),
      authorUid: actor.uid,
      authorEmail: actor.email.slice(0, 200),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function submitContactMessage(input: {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  senderUid: string;
}): Promise<string> {
  const newRef = doc(collection(db, 'contactMessages'));
  const path = `contactMessages/${newRef.id}`;
  try {
    await setDoc(newRef, {
      name: input.name.trim().slice(0, 100),
      email: input.email.trim().slice(0, 200),
      phone: input.phone.trim().slice(0, 30),
      subject: input.subject.trim().slice(0, 160),
      message: input.message.trim().slice(0, 2000),
      senderUid: input.senderUid || '',
      status: 'new',
      createdAt: serverTimestamp(),
    });
    return newRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ------------------------------------------------------------------
// User Profile & Admin Operations
// ------------------------------------------------------------------
export async function updateOwnProfile(
  uid: string,
  updates: { displayName: string; phone: string; contactPublic: boolean }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: updates.displayName.trim().slice(0, 100),
      phone: updates.phone.trim().slice(0, 30),
      contactPublic: Boolean(updates.contactPublic),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminFetchAllListings(): Promise<Listing[]> {
  const path = 'listings';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => mapListingDoc(d.id, d.data()))
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateListingModeration(
  listingId: string,
  changes: { status?: ListingStatus; featured?: boolean; adminReviewNotes?: string },
  actor?: { uid: string; email: string }
): Promise<void> {
  const path = `listings/${listingId}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
    isSample: deleteField(),
  };
  if (changes.status !== undefined) payload.status = changes.status;
  if (changes.featured !== undefined) payload.featured = changes.featured;
  if (changes.adminReviewNotes !== undefined) {
    payload.adminReviewNotes = changes.adminReviewNotes.trim().slice(0, 1000);
  }
  try {
    await updateDoc(doc(db, 'listings', listingId), payload);
    if (actor) {
      await logAdminAction({
        actorUid: actor.uid,
        actorEmail: actor.email,
        action: 'moderate_listing',
        targetType: 'listing',
        targetId: listingId,
        summary: `Moderated listing ${listingId}: ${JSON.stringify(changes)}`,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminFetchAllUsers(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => mapUserDoc(d.id, d.data()))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateUserRole(
  targetUser: UserProfile,
  newRole: UserRole,
  grantedByUid: string,
  actorEmail = ''
): Promise<void> {
  const path = `users/${targetUser.uid}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', targetUser.uid), {
      role: newRole,
      updatedAt: serverTimestamp(),
    });

    const adminRef = doc(db, 'admins', targetUser.uid);
    const staffRef = doc(db, 'staff', targetUser.uid);

    if (newRole === 'admin') {
      batch.set(adminRef, {
        uid: targetUser.uid,
        email: targetUser.email,
        grantedBy: grantedByUid,
        createdAt: serverTimestamp(),
      });
      batch.delete(staffRef);
    } else if (newRole === 'staff') {
      batch.set(staffRef, {
        uid: targetUser.uid,
        email: targetUser.email,
        grantedBy: grantedByUid,
        createdAt: serverTimestamp(),
      });
      batch.delete(adminRef);
    } else {
      batch.delete(adminRef);
      batch.delete(staffRef);
    }

    await batch.commit();
    await logAdminAction({
      actorUid: grantedByUid,
      actorEmail,
      action: 'update_user_role',
      targetType: 'user',
      targetId: targetUser.uid,
      summary: `Changed role for ${targetUser.email} to ${newRole}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeleteUserDoc(targetUid: string): Promise<void> {
  const path = `users/${targetUid}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'users', targetUid));
    batch.delete(doc(db, 'admins', targetUid));
    batch.delete(doc(db, 'staff', targetUid));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminFetchAllEnquiries(): Promise<Enquiry[]> {
  const path = 'enquiries';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => mapEnquiryDoc(d.id, d.data()))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateEnquiryStatus(
  enquiryId: string,
  status: EnquiryStatus
): Promise<void> {
  const path = `enquiries/${enquiryId}`;
  try {
    await updateDoc(doc(db, 'enquiries', enquiryId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeleteEnquiry(enquiryId: string): Promise<void> {
  const path = `enquiries/${enquiryId}`;
  try {
    await deleteDoc(doc(db, 'enquiries', enquiryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminFetchContactMessages(): Promise<ContactMessage[]> {
  const path = 'contactMessages';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || ''),
          email: String(data.email || ''),
          phone: String(data.phone || ''),
          subject: String(data.subject || ''),
          message: String(data.message || ''),
          senderUid: String(data.senderUid || ''),
          status: (data.status as 'new' | 'resolved') || 'new',
          createdAt: toIsoString(data.createdAt),
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateContactStatus(
  messageId: string,
  status: 'new' | 'resolved'
): Promise<void> {
  const path = `contactMessages/${messageId}`;
  try {
    await updateDoc(doc(db, 'contactMessages', messageId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ------------------------------------------------------------------
// Flat Reviews CRUD (Public Read + Verified User Write + Admin Full CRUD)
// ------------------------------------------------------------------
export async function fetchListingReviews(
  listingId: string,
  options?: { viewerUid?: string; isAdminUser?: boolean }
): Promise<ListingReview[]> {
  const path = 'reviews';
  try {
    if (options?.isAdminUser) {
      const q = query(collection(db, path), where('listingId', '==', listingId));
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => mapReviewDoc(d.id, d.data()))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    const publishedQ = query(
      collection(db, path),
      where('listingId', '==', listingId),
      where('status', '==', 'published')
    );
    const queries = [getDocs(publishedQ)];
    if (options?.viewerUid) {
      queries.push(
        getDocs(
          query(
            collection(db, path),
            where('listingId', '==', listingId),
            where('authorUid', '==', options.viewerUid)
          )
        )
      );
    }

    const snaps = await Promise.all(queries);
    const merged = new Map<string, ListingReview>();
    snaps.forEach((snap) => {
      snap.docs.forEach((d) => {
        merged.set(d.id, mapReviewDoc(d.id, d.data()));
      });
    });

    return Array.from(merged.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitListingReview(input: {
  listingId: string;
  listingTitle: string;
  authorUid: string;
  authorName: string;
  authorRole: ReviewerRole;
  rating: number;
  title: string;
  comment: string;
  pros?: string;
  cons?: string;
  stayDuration?: string;
  imageUrls?: string[];
  verifiedVisit?: boolean;
  status?: ReviewStatus;
  adminReply?: string;
  isAdminUser?: boolean;
}): Promise<string> {
  const newRef = doc(collection(db, 'reviews'));
  const path = `reviews/${newRef.id}`;
  const isAdminUser = Boolean(input.isAdminUser);
  const cleanReviewImages = sanitizeImageUrlList(input.imageUrls || [], MAX_REVIEW_IMAGES);

  try {
    await setDoc(newRef, {
      listingId: input.listingId.trim().slice(0, 128),
      listingTitle: input.listingTitle.trim().slice(0, 140),
      authorUid: input.authorUid.trim().slice(0, 128),
      authorName: input.authorName.trim().slice(0, 100),
      authorRole: input.authorRole,
      rating: Math.max(1, Math.min(5, Math.round(Number(input.rating)))),
      title: input.title.trim().slice(0, 120),
      comment: input.comment.trim().slice(0, MAX_REVIEW_COMMENT_LENGTH),
      pros: (input.pros || '').trim().slice(0, 300),
      cons: (input.cons || '').trim().slice(0, 300),
      stayDuration: (input.stayDuration || '').trim().slice(0, 60),
      imageUrls: cleanReviewImages,
      verifiedVisit: isAdminUser ? Boolean(input.verifiedVisit) : false,
      status: isAdminUser ? input.status || 'published' : 'published',
      adminReply: isAdminUser ? (input.adminReply || '').trim().slice(0, 1000) : '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return newRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateOwnListingReview(
  reviewId: string,
  updates: {
    authorName: string;
    authorRole: ReviewerRole;
    rating: number;
    title: string;
    comment: string;
    pros: string;
    cons: string;
    stayDuration: string;
    imageUrls?: string[];
  }
): Promise<void> {
  const path = `reviews/${reviewId}`;
  const cleanReviewImages = sanitizeImageUrlList(updates.imageUrls || [], MAX_REVIEW_IMAGES);
  try {
    await updateDoc(doc(db, 'reviews', reviewId), {
      authorName: updates.authorName.trim().slice(0, 100),
      authorRole: updates.authorRole,
      rating: Math.max(1, Math.min(5, Math.round(Number(updates.rating)))),
      title: updates.title.trim().slice(0, 120),
      comment: updates.comment.trim().slice(0, MAX_REVIEW_COMMENT_LENGTH),
      pros: updates.pros.trim().slice(0, 300),
      cons: updates.cons.trim().slice(0, 300),
      stayDuration: updates.stayDuration.trim().slice(0, 60),
      imageUrls: cleanReviewImages,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteListingReview(reviewId: string): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminFetchAllReviews(): Promise<ListingReview[]> {
  const path = 'reviews';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => mapReviewDoc(d.id, d.data()))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminCreateReview(
  input: {
    listingId: string;
    listingTitle: string;
    authorName: string;
    authorRole: ReviewerRole;
    rating: number;
    title: string;
    comment: string;
    pros: string;
    cons: string;
    stayDuration: string;
    imageUrls?: string[];
    verifiedVisit: boolean;
    status: ReviewStatus;
    adminReply: string;
  },
  actor: { uid: string; email: string }
): Promise<string> {
  const id = await submitListingReview({
    ...input,
    authorUid: actor.uid,
    isAdminUser: true,
  });
  await logAdminAction({
    actorUid: actor.uid,
    actorEmail: actor.email,
    action: 'create_review',
    targetType: 'review',
    targetId: id,
    summary: `Added ${input.rating}-star review by "${input.authorName}" on ${input.listingTitle}`,
  });
  return id;
}

export async function adminUpdateReview(
  reviewId: string,
  changes: Partial<{
    listingTitle: string;
    authorName: string;
    authorRole: ReviewerRole;
    rating: number;
    title: string;
    comment: string;
    pros: string;
    cons: string;
    stayDuration: string;
    imageUrls: string[];
    verifiedVisit: boolean;
    status: ReviewStatus;
    adminReply: string;
  }>,
  actor?: { uid: string; email: string }
): Promise<void> {
  const path = `reviews/${reviewId}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (changes.listingTitle !== undefined) payload.listingTitle = changes.listingTitle.trim().slice(0, 140);
  if (changes.authorName !== undefined) payload.authorName = changes.authorName.trim().slice(0, 100);
  if (changes.authorRole !== undefined) payload.authorRole = changes.authorRole;
  if (changes.rating !== undefined) payload.rating = Math.max(1, Math.min(5, Math.round(Number(changes.rating))));
  if (changes.title !== undefined) payload.title = changes.title.trim().slice(0, 120);
  if (changes.comment !== undefined) payload.comment = changes.comment.trim().slice(0, MAX_REVIEW_COMMENT_LENGTH);
  if (changes.pros !== undefined) payload.pros = changes.pros.trim().slice(0, 300);
  if (changes.cons !== undefined) payload.cons = changes.cons.trim().slice(0, 300);
  if (changes.stayDuration !== undefined) payload.stayDuration = changes.stayDuration.trim().slice(0, 60);
  if (changes.imageUrls !== undefined) {
    payload.imageUrls = sanitizeImageUrlList(changes.imageUrls, MAX_REVIEW_IMAGES);
  }
  if (changes.verifiedVisit !== undefined) payload.verifiedVisit = Boolean(changes.verifiedVisit);
  if (changes.status !== undefined) payload.status = changes.status;
  if (changes.adminReply !== undefined) payload.adminReply = changes.adminReply.trim().slice(0, 1000);

  try {
    await updateDoc(doc(db, 'reviews', reviewId), payload);
    if (actor) {
      await logAdminAction({
        actorUid: actor.uid,
        actorEmail: actor.email,
        action: 'update_review',
        targetType: 'review',
        targetId: reviewId,
        summary: `Updated review ${reviewId}${changes.status ? ` (status: ${changes.status})` : ''}`,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeleteReview(
  reviewId: string,
  actor?: { uid: string; email: string }
): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
    if (actor) {
      await logAdminAction({
        actorUid: actor.uid,
        actorEmail: actor.email,
        action: 'delete_review',
        targetType: 'review',
        targetId: reviewId,
        summary: `Deleted review ${reviewId}`,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ------------------------------------------------------------------
// Full Firebase Cloud Firestore Database Initializer (Admin Only)
// ------------------------------------------------------------------
export async function adminSeedInitialListingsAndReviews(
  adminUid: string,
  actorEmail = ''
): Promise<{ listings: number; reviews: number }> {
  // Fetch existing docs so re-seeding preserves immutable fields (ownerUid, authorUid,
  // listingId, createdAt) required by Firestore security rules on `allow update`.
  const existingListingsMap = new Map<string, Record<string, unknown>>();
  try {
    const existingListingsSnap = await getDocs(collection(db, 'listings'));
    for (const d of existingListingsSnap.docs) {
      existingListingsMap.set(d.id, d.data());
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'listings');
  }

  // Write each listing as an individual setDoc request so every document gets its own
  // 1,000-expression Firestore Rules evaluation budget (instead of sharing one batch budget).
  await Promise.all(
    INITIAL_FIRESTORE_LISTINGS.map(async (item) => {
      const ref = doc(db, 'listings', item.id);
      const { id: _id, ...rest } = item;
      const existing = existingListingsMap.get(item.id);
      const docPath = `listings/${item.id}`;
      try {
        if (existing) {
          const preservedOwnerUid =
            typeof existing.ownerUid === 'string' && existing.ownerUid.trim().length > 0
              ? existing.ownerUid
              : adminUid;
          const preservedCreatedAt = existing.createdAt ?? serverTimestamp();
          await setDoc(ref, {
            ...rest,
            ownerUid: preservedOwnerUid,
            createdAt: preservedCreatedAt,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            ...rest,
            ownerUid: adminUid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, docPath);
      }
    })
  );

  const existingReviewsMap = new Map<string, Record<string, unknown>>();
  try {
    const existingReviewsSnap = await getDocs(collection(db, 'reviews'));
    for (const d of existingReviewsSnap.docs) {
      existingReviewsMap.set(d.id, d.data());
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reviews');
  }

  try {
    await Promise.all(
      INITIAL_FIRESTORE_REVIEWS.map((rev) => {
        const ref = doc(db, 'reviews', rev.id);
        const { id: _id, ...rest } = rev;
        const existing = existingReviewsMap.get(rev.id);
        if (existing) {
          const preservedListingId =
            typeof existing.listingId === 'string' && existing.listingId.trim().length > 0
              ? existing.listingId
              : rest.listingId;
          const preservedAuthorUid =
            typeof existing.authorUid === 'string' && existing.authorUid.trim().length > 0
              ? existing.authorUid
              : adminUid;
          const preservedCreatedAt = existing.createdAt ?? serverTimestamp();
          return setDoc(ref, {
            ...rest,
            listingId: preservedListingId,
            authorUid: preservedAuthorUid,
            createdAt: preservedCreatedAt,
            updatedAt: serverTimestamp(),
          });
        }
        return setDoc(ref, {
          ...rest,
          authorUid: adminUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'reviews');
  }

  await logAdminAction({
    actorUid: adminUid,
    actorEmail,
    action: 'seed_listings_and_reviews',
    targetType: 'listing',
    targetId: 'batch',
    summary: `Populated ${INITIAL_FIRESTORE_LISTINGS.length} flats (with walkthrough videos & extended details) and ${INITIAL_FIRESTORE_REVIEWS.length} reviews directly in Cloud Firestore`,
  });

  return {
    listings: INITIAL_FIRESTORE_LISTINGS.length,
    reviews: INITIAL_FIRESTORE_REVIEWS.length,
  };
}

export async function adminSeedSampleListings(
  adminUid: string,
  actorEmail = ''
): Promise<number> {
  const res = await adminSeedInitialListingsAndReviews(adminUid, actorEmail);
  return res.listings;
}

export async function adminSeedAllCmsDefaults(actor: {
  uid: string;
  email: string;
}): Promise<void> {
  try {
    await adminSeedCitiesAndLocalities(actor);
    await adminSeedDefaultForms(actor);
    await Promise.all([
      ...DEFAULT_HOMEPAGE_SECTIONS.map((sec) => {
        const { id, updatedAt: _u, ...rest } = sec;
        return setDoc(doc(db, 'homepageSections', id), { ...rest, updatedAt: serverTimestamp() });
      }),
      ...Object.values(DEFAULT_SITE_PAGES).map((page) => {
        const { id: _id, updatedAt: _u, ...rest } = page;
        return setDoc(doc(db, 'sitePages', page.slug), { ...rest, updatedAt: serverTimestamp() });
      }),
    ]);
    const { updatedAt: _u, ...settingsPayload } = DEFAULT_SITE_SETTINGS;
    await saveSiteSettings(settingsPayload, actor);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'siteSettings/public');
  }
}

export async function adminInitializeFullDatabase(actor: {
  uid: string;
  email: string;
}): Promise<{ listings: number; reviews: number; cities: number; localities: number }> {
  await adminSeedAllCmsDefaults(actor);
  const res = await adminSeedInitialListingsAndReviews(actor.uid, actor.email);
  return {
    listings: res.listings,
    reviews: res.reviews,
    cities: DEFAULT_CITIES.length,
    localities: DEFAULT_LOCALITIES.length,
  };
}

const AUTO_INIT_STORAGE_KEY = 'rmf-firestore-initialized-v3';
let pendingEnsureDbInit: Promise<boolean> | null = null;

/**
 * Automatically populates Cloud Firestore on first verified Admin sign-in if
 * `listings` or `reviews` are currently empty (or if starter seeded listings
 * have not yet been upgraded with multi-video and description showcase arrays),
 * ensuring all catalog data, multi-videos, extended specs, reviews, cities,
 * localities, CMS pages, and forms live in Firebase.
 */
export async function adminEnsureDatabaseInitialized(actor: {
  uid: string;
  email: string;
}): Promise<boolean> {
  if (typeof window !== 'undefined' && window.localStorage.getItem(AUTO_INIT_STORAGE_KEY) === '1') {
    return false;
  }
  if (pendingEnsureDbInit) {
    return pendingEnsureDbInit;
  }
  pendingEnsureDbInit = (async () => {
    try {
      const [existingListings, existingReviews] = await Promise.all([
        getDocs(collection(db, 'listings')),
        getDocs(collection(db, 'reviews')),
      ]);
      const needsMediaUpgrade =
        !existingListings.empty &&
        existingListings.docs.some((d) => {
          const data = d.data();
          return (
            d.id.startsWith('rmf-') &&
            (!Array.isArray(data.videos) || !Array.isArray(data.descriptionImages))
          );
        });

      if (!existingListings.empty && !existingReviews.empty && !needsMediaUpgrade) {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(AUTO_INIT_STORAGE_KEY, '1');
        }
        return false;
      }

      if (needsMediaUpgrade) {
        await adminSeedInitialListingsAndReviews(actor.uid, actor.email);
      } else {
        await adminInitializeFullDatabase(actor);
      }
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(AUTO_INIT_STORAGE_KEY, '1');
      }
      return true;
    } catch (err) {
      console.warn('Automatic Firestore database initialization skipped:', err);
      return false;
    } finally {
      pendingEnsureDbInit = null;
    }
  })();
  return pendingEnsureDbInit;
}

// ------------------------------------------------------------------
// Real-Time Firestore onSnapshot Listeners (All Public & Admin Sections)
// ------------------------------------------------------------------
export function subscribeSiteSettings(
  onChange: (result: { settings: SiteSettings; isDefaultFallback: boolean }) => void
): () => void {
  return onSnapshot(
    doc(db, 'siteSettings', 'public'),
    (snap) => {
      if (!snap.exists()) {
        onChange({ settings: DEFAULT_SITE_SETTINGS, isDefaultFallback: true });
        return;
      }
      onChange(mapSiteSettingsDoc(snap.data()));
    },
    () => {
      onChange({ settings: DEFAULT_SITE_SETTINGS, isDefaultFallback: true });
    }
  );
}

export function subscribePublicCities(
  onChange: (result: { cities: CityRecord[]; usingSamples: boolean }) => void
): () => void {
  const q = query(collection(db, 'cities'), where('enabled', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        onChange({ cities: DEFAULT_CITIES, usingSamples: true });
        return;
      }
      const mapped = snap.docs
        .map((d) => mapCityDoc(d.id, d.data()))
        .sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));
      onChange({ cities: mapped, usingSamples: mapped.every((c) => c.isSample) });
    },
    () => {
      onChange({ cities: DEFAULT_CITIES, usingSamples: true });
    }
  );
}

export function subscribePublicLocalities(
  onChange: (result: { localities: LocalityRecord[]; usingSamples: boolean }) => void
): () => void {
  const q = query(collection(db, 'localities'), where('enabled', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        onChange({ localities: DEFAULT_LOCALITIES, usingSamples: true });
        return;
      }
      const mapped = snap.docs
        .map((d) => mapLocalityDoc(d.id, d.data()))
        .sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));
      onChange({ localities: mapped, usingSamples: mapped.every((l) => l.isSample) });
    },
    () => {
      onChange({ localities: DEFAULT_LOCALITIES, usingSamples: true });
    }
  );
}

export function subscribePublicHomepageSections(
  onChange: (sections: HomepageSectionRecord[]) => void
): () => void {
  const q = query(collection(db, 'homepageSections'), where('enabled', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        onChange(DEFAULT_HOMEPAGE_SECTIONS);
        return;
      }
      const mapped = snap.docs
        .map((d) => mapHomepageSectionDoc(d.id, d.data()))
        .sort((a, b) => a.displayOrder - b.displayOrder);
      if (mapped.every((s) => isPreRebrandRecord(s.updatedAt))) {
        onChange(DEFAULT_HOMEPAGE_SECTIONS);
        return;
      }
      onChange(mapped);
    },
    () => {
      onChange(DEFAULT_HOMEPAGE_SECTIONS);
    }
  );
}

export function subscribePublicSitePages(
  onChange: (pages: Record<SitePageSlug, SitePageRecord>) => void
): () => void {
  const q = query(collection(db, 'sitePages'), where('published', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      const merged: Record<SitePageSlug, SitePageRecord> = { ...DEFAULT_SITE_PAGES };
      for (const d of snap.docs) {
        const mapped = mapSitePageDoc(d.id, d.data());
        if (mapped.slug in merged && !isPreRebrandRecord(mapped.updatedAt)) {
          merged[mapped.slug] = mapped;
        }
      }
      onChange(merged);
    },
    () => {
      onChange(DEFAULT_SITE_PAGES);
    }
  );
}

export function subscribeAccessibleFormConfigs(
  isAdminUser: boolean,
  onChange: (forms: FormConfigRecord[]) => void
): () => void {
  const q = isAdminUser
    ? collection(db, 'forms')
    : query(
        collection(db, 'forms'),
        where('enabled', '==', true),
        where('accessLevel', '==', 'public')
      );
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        onChange(DEFAULT_FORM_CONFIGS);
        return;
      }
      const mapped = snap.docs
        .map((d) => mapFormConfigDoc(d.id, d.data()))
        .sort((a, b) => a.displayOrder - b.displayOrder);
      onChange(mapped);
    },
    () => {
      onChange(DEFAULT_FORM_CONFIGS);
    }
  );
}

export function subscribePublishedListings(
  onChange: (listings: Listing[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const q = query(collection(db, 'listings'), where('status', '==', 'published'));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapListingDoc(d.id, d.data()))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onChange(items);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export function subscribePublishedReviews(
  onChange: (reviews: ListingReview[]) => void
): () => void {
  const q = query(collection(db, 'reviews'), where('status', '==', 'published'));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapReviewDoc(d.id, d.data()))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onChange(items);
    },
    () => {
      onChange([]);
    }
  );
}

export function subscribeListingById(
  listingId: string,
  onChange: (listing: Listing | null) => void,
  onError?: (err: unknown) => void
): () => void {
  if (!listingId) {
    onChange(null);
    return () => {};
  }
  return onSnapshot(
    doc(db, 'listings', listingId),
    (snap) => {
      if (!snap.exists()) {
        onChange(null);
        return;
      }
      onChange(mapListingDoc(snap.id, snap.data()));
    },
    (error) => {
      if (onError) onError(error);
      onChange(null);
    }
  );
}

export function subscribeListingReviews(
  listingId: string,
  options: { viewerUid?: string; isAdminUser?: boolean },
  onChange: (reviews: ListingReview[]) => void
): () => void {
  if (!listingId) {
    onChange([]);
    return () => {};
  }

  if (options.isAdminUser) {
    const q = query(collection(db, 'reviews'), where('listingId', '==', listingId));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => mapReviewDoc(d.id, d.data()))
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        onChange(list);
      },
      () => onChange([])
    );
  }

  const publishedMap = new Map<string, ListingReview>();
  const ownMap = new Map<string, ListingReview>();

  const emitMerged = () => {
    const merged = new Map<string, ListingReview>(publishedMap);
    for (const [id, rev] of ownMap.entries()) {
      merged.set(id, rev);
    }
    const sorted = Array.from(merged.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    onChange(sorted);
  };

  const pubQuery = query(
    collection(db, 'reviews'),
    where('listingId', '==', listingId),
    where('status', '==', 'published')
  );
  const unsubPub = onSnapshot(
    pubQuery,
    (snap) => {
      publishedMap.clear();
      for (const d of snap.docs) {
        publishedMap.set(d.id, mapReviewDoc(d.id, d.data()));
      }
      emitMerged();
    },
    () => emitMerged()
  );

  let unsubOwn: (() => void) | null = null;
  if (options.viewerUid) {
    const ownQuery = query(
      collection(db, 'reviews'),
      where('listingId', '==', listingId),
      where('authorUid', '==', options.viewerUid)
    );
    unsubOwn = onSnapshot(
      ownQuery,
      (snap) => {
        ownMap.clear();
        for (const d of snap.docs) {
          ownMap.set(d.id, mapReviewDoc(d.id, d.data()));
        }
        emitMerged();
      },
      () => emitMerged()
    );
  }

  return () => {
    unsubPub();
    if (unsubOwn) unsubOwn();
  };
}

export function subscribeUserSentEnquiries(
  senderUid: string,
  onChange: (enquiries: Enquiry[]) => void
): () => void {
  const q = query(collection(db, 'enquiries'), where('senderUid', '==', senderUid));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapEnquiryDoc(d.id, d.data()))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onChange(items);
    },
    () => onChange([])
  );
}

export function subscribeAdminListings(
  onChange: (listings: Listing[]) => void,
  onError?: (err: unknown) => void
): () => void {
  return onSnapshot(
    collection(db, 'listings'),
    (snap) => {
      const items = snap.docs
        .map((d) => mapListingDoc(d.id, d.data()))
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
      onChange(items);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export function subscribeAdminReviews(
  onChange: (reviews: ListingReview[]) => void,
  onError?: (err: unknown) => void
): () => void {
  return onSnapshot(
    collection(db, 'reviews'),
    (snap) => {
      const items = snap.docs
        .map((d) => mapReviewDoc(d.id, d.data()))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onChange(items);
    },
    (err) => {
      onError?.(err);
      onChange([]);
    }
  );
}

export function subscribeAdminUsers(
  onChange: (users: UserProfile[]) => void,
  onError?: (err: unknown) => void
): () => void {
  return onSnapshot(
    collection(db, 'users'),
    (snap) => {
      const items = snap.docs
        .map((d) => mapUserDoc(d.id, d.data()))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onChange(items);
    },
    (err) => {
      onError?.(err);
      onChange([]);
    }
  );
}

export function subscribeAdminEnquiries(
  onChange: (enquiries: Enquiry[]) => void,
  onError?: (err: unknown) => void
): () => void {
  return onSnapshot(
    collection(db, 'enquiries'),
    (snap) => {
      const items = snap.docs
        .map((d) => mapEnquiryDoc(d.id, d.data()))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onChange(items);
    },
    (err) => {
      onError?.(err);
      onChange([]);
    }
  );
}

export function subscribeAdminContactMessages(
  onChange: (messages: ContactMessage[]) => void,
  onError?: (err: unknown) => void
): () => void {
  return onSnapshot(
    collection(db, 'contactMessages'),
    (snap) => {
      const items = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name || ''),
            email: String(data.email || ''),
            phone: String(data.phone || ''),
            subject: String(data.subject || ''),
            message: String(data.message || ''),
            senderUid: String(data.senderUid || ''),
            status: (data.status as 'new' | 'resolved') || 'new',
            createdAt: toIsoString(data.createdAt),
          };
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onChange(items);
    },
    (err) => {
      onError?.(err);
      onChange([]);
    }
  );
}

export function subscribeAdminCities(
  onChange: (cities: CityRecord[]) => void,
  onError?: (err: unknown) => void
): () => void {
  return onSnapshot(
    collection(db, 'cities'),
    (snap) => {
      const items = snap.docs
        .map((d) => mapCityDoc(d.id, d.data()))
        .sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));
      onChange(items);
    },
    (err) => {
      onError?.(err);
      onChange([]);
    }
  );
}

export function subscribeAdminLocalities(
  onChange: (localities: LocalityRecord[]) => void,
  onError?: (err: unknown) => void
): () => void {
  return onSnapshot(
    collection(db, 'localities'),
    (snap) => {
      const items = snap.docs
        .map((d) => mapLocalityDoc(d.id, d.data()))
        .sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));
      onChange(items);
    },
    (err) => {
      onError?.(err);
      onChange([]);
    }
  );
}

export function subscribeAdminOfficeForms(
  onChange: (forms: OfficeFormSubmission[]) => void,
  onError?: (err: unknown) => void
): () => void {
  return onSnapshot(
    collection(db, 'formSubmissions'),
    (snap) => {
      const items = snap.docs
        .map((d) => mapFormSubmissionDoc(d.id, d.data()))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onChange(items);
    },
    (err) => {
      onError?.(err);
      onChange([]);
    }
  );
}

export function subscribeAdminMediaAssets(
  onChange: (assets: MediaAssetRecord[]) => void,
  onError?: (err: unknown) => void
): () => void {
  return onSnapshot(
    collection(db, 'media'),
    (snap) => {
      const items = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name || ''),
            url: String(data.url || ''),
            storagePath: String(data.storagePath || ''),
            altText: String(data.altText || ''),
            category: (data.category as MediaAssetRecord['category']) || 'other',
            contentType: String(data.contentType || ''),
            sizeBytes: Number(data.sizeBytes || 0),
            uploadedByUid: String(data.uploadedByUid || ''),
            createdAt: toIsoString(data.createdAt),
          };
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onChange(items);
    },
    (err) => {
      onError?.(err);
      onChange([]);
    }
  );
}

export function subscribeAdminAuditLogs(
  onChange: (logs: AdminAuditLogRecord[]) => void,
  onError?: (err: unknown) => void
): () => void {
  return onSnapshot(
    collection(db, 'adminAuditLogs'),
    (snap) => {
      const items = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            actorUid: String(data.actorUid || ''),
            actorEmail: String(data.actorEmail || ''),
            action: String(data.action || ''),
            targetType: String(data.targetType || ''),
            targetId: String(data.targetId || ''),
            summary: String(data.summary || ''),
            createdAt: toIsoString(data.createdAt),
          };
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 60);
      onChange(items);
    },
    (err) => {
      onError?.(err);
      onChange([]);
    }
  );
}

export function subscribeOwnerListings(
  ownerUid: string,
  onChange: (listings: Listing[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const q = query(collection(db, 'listings'), where('ownerUid', '==', ownerUid));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapListingDoc(d.id, d.data()))
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
      onChange(items);
    },
    (err) => {
      onError?.(err);
      onChange([]);
    }
  );
}

export function subscribeUserOfficeForms(
  uid: string,
  onChange: (forms: OfficeFormSubmission[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const q = query(collection(db, 'formSubmissions'), where('submittedByUid', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapFormSubmissionDoc(d.id, d.data()))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onChange(items);
    },
    (err) => {
      onError?.(err);
      onChange([]);
    }
  );
}
