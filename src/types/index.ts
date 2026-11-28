export type UserRole = 'buyer' | 'user' | 'owner' | 'staff' | 'admin';

export type ListingStatus =
  | 'draft'
  | 'pending_review'
  | 'published'
  | 'rejected'
  | 'sold'
  | 'rented'
  | 'archived';

export type PropertyType = 'Apartment' | 'Penthouse' | 'Studio' | 'Duplex';

export type FurnishingStatus = 'Furnished' | 'Semi-Furnished' | 'Unfurnished';

export type CurrencyCode = 'INR' | 'USD' | 'GBP' | 'EUR';

export type AreaUnit = 'sqft' | 'sqm';

export type ListingType = 'sale' | 'rent';

export type EnquiryStatus = 'new' | 'contacted' | 'resolved' | 'spam';

export type BrandPresetKey = 'vtb_buildings' | 'rent_my_flats' | 'custom';

export type FacingDirection =
  | ''
  | 'North'
  | 'South'
  | 'East'
  | 'West'
  | 'North-East'
  | 'North-West'
  | 'South-East'
  | 'South-West';

export type ReviewStatus = 'published' | 'pending' | 'hidden';

export type ReviewerRole =
  | 'Tenant'
  | 'Past Tenant'
  | 'Verified Visitor'
  | 'Resident'
  | 'Owner';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  photoURL: string;
  role: UserRole;
  contactPublic: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ListingVideoItem {
  id?: string;
  url: string;
  title: string;
  posterUrl?: string;
}

export interface Listing {
  id: string;
  title: string;
  description: string;
  descriptionImages?: string[];
  price: number;
  currency: CurrencyCode;
  listingType: ListingType;
  negotiable: boolean;
  status: ListingStatus;
  propertyType: PropertyType;
  bedrooms: number;
  bathrooms: number;
  area: number;
  areaUnit: AreaUnit;
  floorNumber: number;
  totalFloors: number;
  furnishing: FurnishingStatus;
  parking: string;
  propertyAge: string;
  amenities: string[];
  address: string;
  locality: string;
  localityId?: string;
  localitySlug?: string;
  city: string;
  cityId?: string;
  citySlug?: string;
  state: string;
  postalCode: string;
  country: string;
  latitude?: number;
  longitude?: number;
  imageUrls: string[];
  coverImage: string;
  videoUrl?: string;
  videoTitle?: string;
  videoPosterUrl?: string;
  videos?: ListingVideoItem[];
  securityDeposit?: number;
  maintenanceFee?: number;
  carpetArea?: number;
  balconies?: number;
  facing?: FacingDirection;
  availableFrom?: string;
  preferredTenants?: string;
  leaseTerm?: string;
  waterSupply?: string;
  powerBackup?: string;
  flooringType?: string;
  societyName?: string;
  reraId?: string;
  gatedSecurity?: boolean;
  petFriendly?: boolean;
  nearbyLandmarks?: string[];
  houseRules?: string[];
  ownerUid: string;
  ownerName: string;
  ownerContactVisible: boolean;
  ownerPhone: string;
  ownerEmail: string;
  adminReviewNotes: string;
  featured: boolean;
  viewsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ListingReview {
  id: string;
  listingId: string;
  listingTitle: string;
  authorUid: string;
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
  createdAt: string;
  updatedAt: string;
}

export interface Enquiry {
  id: string;
  listingId: string;
  listingTitle: string;
  ownerUid: string;
  senderUid: string;
  senderName: string;
  senderEmail: string;
  senderPhone: string;
  message: string;
  status: EnquiryStatus;
  createdAt: string;
  updatedAt: string;
}

export interface EnquiryPrivateNote {
  id: string;
  enquiryId: string;
  note: string;
  authorUid: string;
  authorEmail: string;
  updatedAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  senderUid: string;
  status: 'new' | 'resolved';
  createdAt: string;
}

export interface NavLinkItem {
  id: string;
  label: string;
  to: string;
  enabled: boolean;
  order: number;
}

export interface MarketingStatItem {
  id: string;
  label: string;
  value: string;
  isManualClaim: boolean;
}

export interface SiteFeatureFlags {
  salesEnabled: boolean;
  rentalsEnabled: boolean;
  propertyManagementEnabled: boolean;
  comparisonEnabled: boolean;
  formsEnabled: boolean;
  mapsEnabled: boolean;
  servicesPageEnabled: boolean;
}

export interface SiteSettings {
  activeBrandPreset: BrandPresetKey;
  siteName: string;
  shortName: string;
  tagline: string;
  logoUrl: string;
  accentColor: string;
  primaryColor: string;
  heroHeadline: string;
  heroSubhead: string;
  heroImageUrl: string;
  heroPrimaryCtaLabel: string;
  heroPrimaryCtaUrl: string;
  heroSecondaryCtaLabel: string;
  heroSecondaryCtaUrl: string;
  defaultSearchListingType: 'all' | ListingType;
  defaultCitySlug: string;
  contactEmail: string;
  contactPhone: string;
  officeAddress: string;
  websiteUrl: string;
  socialLinks: {
    linkedin: string;
    instagram: string;
    facebook: string;
    youtube: string;
  };
  seoDefaultTitle: string;
  seoDefaultDescription: string;
  currency: CurrencyCode;
  featuredListingIds: string[];
  announcement: string;
  features: SiteFeatureFlags;
  navigation: {
    headerLinks: NavLinkItem[];
    footerExploreLinks: NavLinkItem[];
    footerOwnerLinks: NavLinkItem[];
  };
  marketingStats: MarketingStatItem[];
  updatedAt: string;
}

export interface CityRecord {
  id: string;
  name: string;
  slug: string;
  state: string;
  country: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
  heroImageUrl: string;
  enabled: boolean;
  featured: boolean;
  displayOrder: number;
  isSample?: boolean;
  updatedAt: string;
}

export interface LocalityRecord {
  id: string;
  cityId: string;
  citySlug: string;
  name: string;
  slug: string;
  postalCodes: string[];
  description: string;
  highlights: string[];
  enabled: boolean;
  featured: boolean;
  displayOrder: number;
  isSample?: boolean;
  updatedAt: string;
}

export interface PageContentBlock {
  id: string;
  heading: string;
  body: string;
  bullets?: string[];
}

export interface PageFaqItem {
  id: string;
  question: string;
  answer: string;
}

export type SitePageSlug = 'about' | 'services' | 'faq' | 'privacy' | 'terms' | 'contact';

export interface SitePageRecord {
  id: SitePageSlug;
  slug: SitePageSlug;
  title: string;
  eyebrow: string;
  summary: string;
  seoTitle: string;
  seoDescription: string;
  sections: PageContentBlock[];
  faqItems?: PageFaqItem[];
  published: boolean;
  updatedAt: string;
}

export type HomepageSectionType =
  | 'hero'
  | 'live_stats'
  | 'featured_cities'
  | 'featured_listings'
  | 'latest_listings'
  | 'why_us'
  | 'services_preview'
  | 'owner_cta'
  | 'contact_strip';

export interface HomepageSectionRecord {
  id: string;
  type: HomepageSectionType;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaUrl: string;
  enabled: boolean;
  displayOrder: number;
  updatedAt: string;
}

export type FormAccessLevel = 'public' | 'signed_in' | 'owner' | 'staff' | 'admin';
export type FormMode = 'interactive' | 'printable' | 'both';

export type OfficeFormType =
  | 'property_visiting'
  | 'tenant_registration'
  | 'owner_property_details'
  | 'brokerage_receipt'
  | 'property_inspection'
  | 'employee_application'
  | 'employee_joining'
  | 'appointment_letter'
  | 'employment_agreement'
  | 'job_description';

export type OfficeFormCategory = 'property' | 'hr';
export type OfficeFormStatus = 'new' | 'reviewed' | 'archived';

export interface FormConfigRecord {
  id: string;
  formType: OfficeFormType;
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  category: OfficeFormCategory;
  referencePrefix: string;
  version: string;
  accessLevel: FormAccessLevel;
  mode: FormMode;
  collectsSubmissions: boolean;
  dataNotice: string;
  retentionPolicy: string;
  legalDisclaimer: string;
  highlights: string[];
  enabled: boolean;
  displayOrder: number;
  updatedAt: string;
}

export interface OfficeFormSubmission {
  id: string;
  formId?: string;
  formType: OfficeFormType;
  category: OfficeFormCategory;
  referenceNo: string;
  applicantName: string;
  contactPhone: string;
  contactEmail: string;
  summary: string;
  payloadJson: string;
  senderUid: string;
  status: OfficeFormStatus;
  createdAt: string;
  updatedAt: string;
}

export interface MediaAssetRecord {
  id: string;
  name: string;
  url: string;
  storagePath: string;
  altText: string;
  category: 'hero' | 'logo' | 'city' | 'page' | 'listing' | 'other';
  contentType: string;
  sizeBytes: number;
  uploadedByUid: string;
  createdAt: string;
}

export interface AdminAuditLogRecord {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt: string;
}

export interface PropertyFilters {
  query: string;
  citySlug: string;
  localitySlug: string;
  listingType: 'all' | ListingType;
  minPrice: number | null;
  maxPrice: number | null;
  bedrooms: number | null; // null = Any, 4 = 4+
  bathrooms: number | null;
  propertyTypes: PropertyType[];
  furnishing: 'Any' | FurnishingStatus;
  amenities: string[];
  sort: 'newest' | 'price_asc' | 'price_desc';
}

export const AMENITY_OPTIONS = [
  'Parking',
  'Lift',
  'Balcony',
  'Gym',
  'Pool',
  'Security',
  'Power Backup',
  'Clubhouse',
  'Garden',
  'EV Charging',
  'Intercom',
  'Rainwater Harvesting',
] as const;

export const PROPERTY_TYPE_OPTIONS: PropertyType[] = [
  'Apartment',
  'Penthouse',
  'Studio',
  'Duplex',
];

export const FURNISHING_OPTIONS: FurnishingStatus[] = [
  'Furnished',
  'Semi-Furnished',
  'Unfurnished',
];

export const FACING_OPTIONS: FacingDirection[] = [
  '',
  'East',
  'North',
  'North-East',
  'North-West',
  'West',
  'South',
  'South-East',
  'South-West',
];

export const REVIEWER_ROLE_OPTIONS: ReviewerRole[] = [
  'Tenant',
  'Past Tenant',
  'Verified Visitor',
  'Resident',
  'Owner',
];
