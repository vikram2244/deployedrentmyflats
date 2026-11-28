import type {
  BrandPresetKey,
  CityRecord,
  FormConfigRecord,
  HomepageSectionRecord,
  LocalityRecord,
  SitePageRecord,
  SiteSettings,
} from '../types';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  activeBrandPreset: 'rent_my_flats',
  siteName: 'Rent My Flats',
  shortName: 'RMF',
  tagline: 'Rental Flats & Property Management',
  logoUrl: '',
  accentColor: '#1E8E3E',
  primaryColor: '#0E294B',
  heroHeadline: 'Rental flats & complete property management across Bengaluru.',
  heroSubhead:
    'Verified 1BHK, 2BHK, and 3BHK rental flats, turnkey property management, tenant services, and owner solutions across Marathahalli, Whitefield, Sarjapur Road, and Electronic City.',
  heroImageUrl: '/images/hero-flat.jpg',
  heroPrimaryCtaLabel: 'Explore rental flats',
  heroPrimaryCtaUrl: '/properties?type=rent',
  heroSecondaryCtaLabel: 'List your property',
  heroSecondaryCtaUrl: '/my-listings/new',
  defaultSearchListingType: 'rent',
  defaultCitySlug: 'bengaluru',
  contactEmail: 'info@rentmyflats.in',
  contactPhone: '+91 98765 43210',
  officeAddress: 'Marathahalli | Whitefield | Sarjapur Road | Electronic City | Bengaluru',
  websiteUrl: 'https://www.rentmyflats.in',
  socialLinks: {
    linkedin: '',
    instagram: '',
    facebook: '',
    youtube: '',
  },
  seoDefaultTitle: 'Rent My Flats — Rental Flats & Property Management',
  seoDefaultDescription:
    'Rent My Flats provides verified 1BHK, 2BHK, and 3BHK rental flats, property management, tenant services, and owner solutions in Marathahalli, Whitefield, Sarjapur Road, and Electronic City, Bengaluru.',
  currency: 'INR',
  featuredListingIds: [],
  announcement: '',
  features: {
    salesEnabled: true,
    rentalsEnabled: true,
    propertyManagementEnabled: true,
    comparisonEnabled: true,
    formsEnabled: true,
    mapsEnabled: true,
    servicesPageEnabled: true,
  },
  navigation: {
    headerLinks: [
      { id: 'nav-rent', label: 'Rental Flats', to: '/properties?type=rent', enabled: true, order: 1 },
      { id: 'nav-buy', label: 'All Properties', to: '/properties', enabled: true, order: 2 },
      { id: 'nav-cities', label: 'Areas', to: '/cities', enabled: true, order: 3 },
      { id: 'nav-services', label: 'Services', to: '/services', enabled: true, order: 4 },
      { id: 'nav-forms', label: 'Forms', to: '/forms', enabled: true, order: 5 },
      { id: 'nav-about', label: 'About', to: '/about', enabled: true, order: 6 },
      { id: 'nav-contact', label: 'Contact', to: '/contact', enabled: true, order: 7 },
    ],
    footerExploreLinks: [
      { id: 'f-rent', label: 'Rental Flats (1BHK/2BHK/3BHK)', to: '/properties?type=rent', enabled: true, order: 1 },
      { id: 'f-all', label: 'All Properties', to: '/properties', enabled: true, order: 2 },
      { id: 'f-cities', label: 'Bengaluru Corridors', to: '/cities/bengaluru', enabled: true, order: 3 },
      { id: 'f-services', label: 'Property Management', to: '/services', enabled: true, order: 4 },
      { id: 'f-forms', label: 'Official Forms & Templates', to: '/forms', enabled: true, order: 5 },
    ],
    footerOwnerLinks: [
      { id: 'o-new', label: 'Owner Property Intake', to: '/forms/owner-property-details', enabled: true, order: 1 },
      { id: 'o-list', label: 'List Your Flat', to: '/my-listings/new', enabled: true, order: 2 },
      { id: 'o-manage', label: 'Owner Console', to: '/my-listings', enabled: true, order: 3 },
      { id: 'o-faq', label: 'Help & FAQ', to: '/faq', enabled: true, order: 4 },
    ],
  },
  marketingStats: [],
  updatedAt: '2026-11-25T09:00:00.000Z',
};

export const BRAND_PRESETS: Record<
  Exclude<BrandPresetKey, 'custom'>,
  Partial<SiteSettings>
> = {
  rent_my_flats: {
    activeBrandPreset: 'rent_my_flats',
    siteName: 'Rent My Flats',
    shortName: 'RMF',
    tagline: 'Rental Flats & Property Management',
    accentColor: '#1E8E3E',
    primaryColor: '#0E294B',
    heroHeadline: 'Rental flats & complete property management across Bengaluru.',
    heroSubhead:
      'Verified 1BHK, 2BHK, and 3BHK rental flats, turnkey property management, tenant services, and owner solutions across Marathahalli, Whitefield, Sarjapur Road, and Electronic City.',
    contactEmail: 'info@rentmyflats.in',
    contactPhone: '+91 98765 43210',
    officeAddress: 'Marathahalli | Whitefield | Sarjapur Road | Electronic City | Bengaluru',
    websiteUrl: 'https://www.rentmyflats.in',
    seoDefaultTitle: 'Rent My Flats — Rental Flats & Property Management',
    seoDefaultDescription:
      'Rental flats (1BHK/2BHK/3BHK), property management, tenant services, and owner solutions in Bengaluru.',
    defaultSearchListingType: 'rent',
    defaultCitySlug: 'bengaluru',
    features: {
      salesEnabled: true,
      rentalsEnabled: true,
      propertyManagementEnabled: true,
      comparisonEnabled: true,
      formsEnabled: true,
      mapsEnabled: true,
      servicesPageEnabled: true,
    },
  },
  vtb_buildings: {
    activeBrandPreset: 'vtb_buildings',
    siteName: 'VTB Buildings',
    shortName: 'VTB',
    tagline: 'Architectural flats for sale & rent, direct from verified building owners.',
    accentColor: '#0F766E',
    primaryColor: '#0E1B2A',
    heroHeadline: 'Find flats across your chosen city, direct from verified owners.',
    heroSubhead:
      'Explore curated apartments, duplexes, and penthouses by city and locality—with transparent pricing, verified specifications, and direct owner enquiries.',
    contactEmail: 'advisory@vtbbuildings.in',
    contactPhone: '+91 40 4812 6900',
    officeAddress: 'Suite 402, Jubilee Towers, Road No. 36, Jubilee Hills, Hyderabad 500033',
    websiteUrl: 'https://vtb-buildings.ai.studio',
    seoDefaultTitle: 'VTB Buildings — Verified Flats for Sale & Rent',
    seoDefaultDescription:
      'Discover verified residential flats by city and locality on VTB Buildings.',
    defaultSearchListingType: 'all',
    defaultCitySlug: 'hyderabad',
    features: {
      salesEnabled: true,
      rentalsEnabled: true,
      propertyManagementEnabled: false,
      comparisonEnabled: true,
      formsEnabled: true,
      mapsEnabled: true,
      servicesPageEnabled: true,
    },
  },
};

export const DEFAULT_CITIES: CityRecord[] = [
  {
    id: 'city-bengaluru',
    name: 'Bengaluru',
    slug: 'bengaluru',
    state: 'Karnataka',
    country: 'India',
    description:
      'Primary Rent My Flats service market covering Marathahalli, Whitefield, Sarjapur Road, Electronic City, Indiranagar, Koramangala, Bellandur, and HSR Layout for 1BHK, 2BHK, and 3BHK rental flats and property management.',
    seoTitle: 'Rental Flats in Bengaluru — Rent My Flats',
    seoDescription:
      'Explore verified 1BHK, 2BHK, and 3BHK rental flats and property management services in Marathahalli, Whitefield, Sarjapur Road, and Electronic City, Bengaluru.',
    heroImageUrl: '/images/flat-2.jpg',
    enabled: true,
    featured: true,
    displayOrder: 1,
    isSample: false,
    updatedAt: '2026-11-25T09:00:00.000Z',
  },



];

export const DEFAULT_LOCALITIES: LocalityRecord[] = [
  // Primary Bengaluru Corridors (Rent My Flats Core Areas)
  {
    id: 'loc-blr-marathahalli',
    cityId: 'city-bengaluru',
    citySlug: 'bengaluru',
    name: 'Marathahalli',
    slug: 'marathahalli',
    postalCodes: ['560037'],
    description:
      'Outer Ring Road residential corridor served by Rent My Flats for 1BHK, 2BHK, and 3BHK rental apartments, tenant onboarding, and managed owner properties.',
    highlights: ['Outer Ring Road IT Corridor', 'High 1BHK/2BHK/3BHK Rental Demand', 'Close to Bellandur & Whitefield'],
    enabled: true,
    featured: true,
    displayOrder: 1,
    isSample: false,
    updatedAt: '2026-11-25T09:00:00.000Z',
  },
  {
    id: 'loc-blr-whitefield',
    cityId: 'city-bengaluru',
    citySlug: 'bengaluru',
    name: 'Whitefield',
    slug: 'whitefield',
    postalCodes: ['560066'],
    description:
      'East Bengaluru ITPL and EPIP residential hub with Purple Line Metro access, gated family communities, and end-to-end property management.',
    highlights: ['ITPL & EPIP Tech Parks', 'Purple Line Metro Access', 'Gated Family Townships'],
    enabled: true,
    featured: true,
    displayOrder: 2,
    isSample: false,
    updatedAt: '2026-11-25T09:00:00.000Z',
  },
  {
    id: 'loc-blr-sarjapur-road',
    cityId: 'city-bengaluru',
    citySlug: 'bengaluru',
    name: 'Sarjapur Road',
    slug: 'sarjapur-road',
    postalCodes: ['560035', '560102'],
    description:
      'Fast-growing South-East Bengaluru residential corridor linking ORR, Bellandur, and Wipro SEZ with modern gated 2BHK and 3BHK rental flats.',
    highlights: ['RGA Tech Park & Wipro SEZ', 'Modern Gated Communities', 'International Schools Nearby'],
    enabled: true,
    featured: true,
    displayOrder: 3,
    isSample: false,
    updatedAt: '2026-11-25T09:00:00.000Z',
  },
  {
    id: 'loc-blr-electronic-city',
    cityId: 'city-bengaluru',
    citySlug: 'bengaluru',
    name: 'Electronic City',
    slug: 'electronic-city',
    postalCodes: ['560100'],
    description:
      'South Bengaluru Phase 1 & Phase 2 technology hub offering well-maintained 1BHK, 2BHK, and 3BHK rental apartments with Elevated Expressway connectivity.',
    highlights: ['Phase 1 & Phase 2 IT Campuses', 'Hosur Road Elevated Expressway', 'Value-Driven 1BHK/2BHK/3BHK Flats'],
    enabled: true,
    featured: true,
    displayOrder: 4,
    isSample: false,
    updatedAt: '2026-11-25T09:00:00.000Z',
  },





















];

export const DEFAULT_HOMEPAGE_SECTIONS: HomepageSectionRecord[] = [
  {
    id: 'sec-hero',
    type: 'hero',
    eyebrow: 'Bengaluru · Marathahalli · Whitefield · Sarjapur Road · Electronic City',
    title: 'Rental flats & complete property management across Bengaluru.',
    subtitle:
      'Verified 1BHK, 2BHK, and 3BHK apartments with guided site visits, documented move-in inspections, and dedicated owner management.',
    ctaLabel: 'Explore rental flats',
    ctaUrl: '/properties?type=rent',
    enabled: true,
    displayOrder: 1,
    updatedAt: '2026-11-25T09:00:00.000Z',
  },
  {
    id: 'sec-featured-listings',
    type: 'featured_listings',
    eyebrow: 'Curated Residences',
    title: 'Move-in ready 1BHK, 2BHK & 3BHK flats',
    subtitle: 'Handpicked rental and residential flats across Marathahalli, Whitefield, Sarjapur Road, and Electronic City.',
    ctaLabel: 'Browse all flats',
    ctaUrl: '/properties?type=rent',
    enabled: true,
    displayOrder: 2,
    updatedAt: '2026-11-25T09:00:00.000Z',
  },
  {
    id: 'sec-services-preview',
    type: 'services_preview',
    eyebrow: 'What We Handle',
    title: 'Four services built for tenants and flat owners.',
    subtitle:
      'From finding the right 1BHK, 2BHK, or 3BHK flat to ongoing rent coordination, inspections, and documentation across Bengaluru.',
    ctaLabel: 'View all services',
    ctaUrl: '/services',
    enabled: true,
    displayOrder: 3,
    updatedAt: '2026-11-25T09:00:00.000Z',
  },
  {
    id: 'sec-featured-cities',
    type: 'featured_cities',
    eyebrow: 'Bengaluru Corridors',
    title: 'Explore flats by neighbourhood',
    subtitle: 'Jump directly into verified listings across our primary East and South Bengaluru residential hubs.',
    ctaLabel: 'All cities & areas',
    ctaUrl: '/cities',
    enabled: true,
    displayOrder: 4,
    updatedAt: '2026-11-25T09:00:00.000Z',
  },
  {
    id: 'sec-why-us',
    type: 'why_us',
    eyebrow: 'How Rent My Flats Works',
    title: 'Clear paperwork, documented inspections, and direct accountability.',
    subtitle:
      'Led by Nagaveni (Founder & Managing Partner, RMF001), every tenancy and management mandate follows transparent checklists and official receipts.',
    ctaLabel: 'About Rent My Flats',
    ctaUrl: '/about',
    enabled: true,
    displayOrder: 5,
    updatedAt: '2026-11-25T09:00:00.000Z',
  },
  {
    id: 'sec-owner-cta',
    type: 'owner_cta',
    eyebrow: 'For Flat Owners',
    title: 'List your flat or hand over full property management.',
    subtitle:
      'Share your property details online for listing photography, tenant screening, move-in inspection checklists, and monthly rent coordination.',
    ctaLabel: 'List your flat',
    ctaUrl: '/my-listings/new',
    enabled: true,
    displayOrder: 6,
    updatedAt: '2026-11-25T09:00:00.000Z',
  },
  {
    id: 'sec-live-stats',
    type: 'live_stats',
    eyebrow: 'Marketplace Snapshot',
    title: 'Live catalog metrics',
    subtitle: 'Counts reflect active listings and enabled corridors configured by the site administrator.',
    ctaLabel: '',
    ctaUrl: '',
    enabled: false,
    displayOrder: 7,
    updatedAt: '2026-11-25T09:00:00.000Z',
  },
  {
    id: 'sec-latest-listings',
    type: 'latest_listings',
    eyebrow: 'Recently Added',
    title: 'Latest published flats',
    subtitle: 'Freshly verified flats available for rent and sale.',
    ctaLabel: 'Explore catalog',
    ctaUrl: '/properties',
    enabled: false,
    displayOrder: 8,
    updatedAt: '2026-11-25T09:00:00.000Z',
  },
  {
    id: 'sec-contact-strip',
    type: 'contact_strip',
    eyebrow: 'Direct Desk · +91 98765 43210',
    title: 'Looking for a rental flat or owner management in Bengaluru?',
    subtitle:
      'Call +91 98765 43210, email info@rentmyflats.in, or complete any of our official online forms.',
    ctaLabel: 'Contact Rent My Flats',
    ctaUrl: '/contact',
    enabled: false,
    displayOrder: 9,
    updatedAt: '2026-11-25T09:00:00.000Z',
  },
];

export const DEFAULT_SITE_PAGES: Record<SitePageRecord['slug'], SitePageRecord> = {
  about: {
    id: 'about',
    slug: 'about',
    title: 'Rental flats & trusted property management across Bengaluru.',
    eyebrow: 'About Rent My Flats',
    summary:
      'Founded and led by Nagaveni (Founder & Managing Partner, Employee ID: RMF001), Rent My Flats delivers verified 1BHK, 2BHK, and 3BHK rental flats, tenant services, owner solutions, and full property management across Marathahalli, Whitefield, Sarjapur Road, and Electronic City.',
    seoTitle: 'About Rent My Flats',
    seoDescription:
      'Learn about Rent My Flats — Rental Flats & Property Management led by Nagaveni across Marathahalli, Whitefield, Sarjapur Road, and Electronic City, Bengaluru.',
    sections: [
      {
        id: 'about-1',
        heading: 'Rental Flats (1BHK / 2BHK / 3BHK)',
        body: 'We help working professionals and families find verified apartments across Bengaluru’s key IT and residential corridors—Marathahalli, Whitefield, Sarjapur Road, and Electronic City—with scheduled guided visits and clear rent/deposit terms.',
        bullets: [
          '1BHK, 2BHK, and 3BHK flats (Furnished, Semi-Furnished, and Unfurnished)',
          'Scheduled visits tracked via our Property Visiting Form',
          'Transparent brokerage and service receipts with full documentation',
        ],
      },
      {
        id: 'about-2',
        heading: 'Property Management & Owner Solutions',
        body: 'Property owners rely on Rent My Flats for listing marketing, tenant registration and screening, 8-point move-in/move-out property inspection checklists, and ongoing upkeep coordination.',
        bullets: [
          'Dedicated property listing & online marketing',
          '8-point condition audit covering walls, doors, windows, electrical, plumbing, kitchen, bathroom, and cleanliness',
          'Responsive local coordination from Bengaluru desk (+91 98765 43210)',
        ],
      },
      {
        id: 'about-3',
        heading: 'Transparent Documentation Suite',
        body: 'Every client visit, tenant requirement, owner property onboarding, brokerage receipt, inspection checklist, and internal HR record follows standardized Rent My Flats templates available online and in print.',
      },
    ],
    published: true,
    updatedAt: '2026-11-25T09:00:00.000Z',
  },
  services: {
    id: 'services',
    slug: 'services',
    title: 'Rental Flats, Property Management, Tenant Services & Owner Solutions',
    eyebrow: 'Rent My Flats Services',
    summary:
      'Complete residential leasing and management solutions across Marathahalli, Whitefield, Sarjapur Road, and Electronic City, Bengaluru.',
    seoTitle: 'Services — Rent My Flats',
    seoDescription:
      'Rental Flats (1BHK/2BHK/3BHK), Property Management, Tenant Services, and Owner Solutions by Rent My Flats in Bengaluru.',
    sections: [
      {
        id: 'srv-1',
        heading: '1. Rental Flats (1BHK / 2BHK / 3BHK)',
        body: 'Curated apartments and gated society homes tailored to individuals and families across Marathahalli, Whitefield, Sarjapur Road, and Electronic City.',
        bullets: [
          'Verified BHK configurations, furnishing status, rent, and security deposit details',
          'Dependent locality search and side-by-side flat comparison',
          'Guided site visits logged with our Property Visiting Form',
        ],
      },
      {
        id: 'srv-2',
        heading: '2. Property Management',
        body: 'Hands-free upkeep and lifecycle oversight for resident and outstation flat owners.',
        bullets: [
          '8-point Property Inspection Checklist at handover and move-out',
          'Routine maintenance coordination and vendor supervision',
          'Clear brokerage and management fee receipts',
        ],
      },
      {
        id: 'srv-3',
        heading: '3. Tenant Services',
        body: 'Smooth onboarding from requirement registration to move-in inspection.',
        bullets: [
          'Tenant Registration Form to match budget, household size, and move-in date',
          'Coordinated site visits with feedback tracking',
          'Transparent move-in condition checklist for deposit protection',
        ],
      },
      {
        id: 'srv-4',
        heading: '4. Owner Solutions (Property Listing & Marketing)',
        body: 'End-to-end tenant discovery and property marketing for building and apartment owners.',
        bullets: [
          'Owner Property Details Form and self-serve Owner Listing Console',
          'Online property listing, photography display, and lead follow-up',
          'Direct enquiry tracking and privacy controls',
        ],
      },
    ],
    published: true,
    updatedAt: '2026-11-25T09:00:00.000Z',
  },
  faq: {
    id: 'faq',
    slug: 'faq',
    title: 'Frequently asked questions',
    eyebrow: 'Help & FAQ',
    summary:
      'Answers to common questions about Rent My Flats rental listings, Bengaluru coverage, property management, and official forms.',
    seoTitle: 'Frequently Asked Questions — Rent My Flats',
    seoDescription:
      'Answers to common tenant and owner questions on Rent My Flats — Rental Flats & Property Management.',
    sections: [],
    faqItems: [
      {
        id: 'faq-1',
        question: 'Which Bengaluru areas does Rent My Flats actively serve?',
        answer:
          'Our primary service corridors in Bengaluru are Marathahalli, Whitefield, Sarjapur Road, and Electronic City, along with adjacent neighbourhoods such as Bellandur, HSR Layout, Indiranagar, and Koramangala.',
      },
      {
        id: 'faq-2',
        question: 'How do I register my rental requirement as a tenant?',
        answer:
          'You can browse available 1BHK, 2BHK, and 3BHK flats directly without signing in, or fill out our Tenant Registration Form under Official Forms with your preferred area, move-in date, and rent range.',
      },
      {
        id: 'faq-3',
        question: 'How can flat owners list a property for rent or management?',
        answer:
          'Owners can either submit the Owner Property Details Form online (no account needed to print, or sign in to save) or create an Owner account to publish multi-photo listings via the Owner Console.',
      },
      {
        id: 'faq-4',
        question: 'How can I contact Nagaveni and the Rent My Flats team directly?',
        answer:
          'Call +91 98765 43210, email info@rentmyflats.in, or send a message through our Contact page. Visit www.rentmyflats.in for all online forms and active flats.',
      },
    ],
    published: true,
    updatedAt: '2026-11-25T09:00:00.000Z',
  },
  privacy: {
    id: 'privacy',
    slug: 'privacy',
    title: 'Privacy policy & data handling',
    eyebrow: 'Legal & Privacy',
    summary:
      'How Rent My Flats stores and protects user accounts, property enquiries, and submitted forms.',
    seoTitle: 'Privacy Policy — Rent My Flats',
    seoDescription: 'Read the Rent My Flats privacy policy covering accounts, enquiries, and form submissions.',
    sections: [
      {
        id: 'priv-1',
        heading: 'Account & Profile Data',
        body: 'We store your name, email address, optional phone number, and role preference in Firebase Authentication and Cloud Firestore solely to operate your account, saved shortlists, and enquiries.',
      },
      {
        id: 'priv-2',
        heading: 'Owner Contact Privacy',
        body: 'Property owners control whether their phone number and email address appear on public listings. When contact visibility is disabled, enquiries are routed privately through Rent My Flats.',
      },
      {
        id: 'priv-3',
        heading: 'Form Submissions & Retention',
        body: 'Information submitted through Rent My Flats forms (Tenant Registration, Owner Property Details, Property Visiting, Inspection Checklist, Brokerage Receipt, or HR forms) is visible only to the submitting user and authorized administrators.',
      },
      {
        id: 'priv-4',
        heading: 'Correction & Removal Requests',
        body: 'Contact info@rentmyflats.in or call +91 98765 43210 to update or remove any enquiry or form submission.',
      },
    ],
    published: true,
    updatedAt: '2026-11-25T09:00:00.000Z',
  },
  terms: {
    id: 'terms',
    slug: 'terms',
    title: 'Terms of use',
    eyebrow: 'Legal & Terms',
    summary:
      'Guidelines governing Rent My Flats listings, enquiries, brokerage receipts, and printable documents.',
    seoTitle: 'Terms of Use — Rent My Flats',
    seoDescription: 'Terms of use for tenants and property owners using Rent My Flats.',
    sections: [
      {
        id: 'terms-1',
        heading: 'Listing Accuracy',
        body: 'Property owners and executives are responsible for ensuring rents, deposits, furnishing status, floor areas, and photographs accurately represent each flat.',
      },
      {
        id: 'terms-2',
        heading: 'Official Forms & Templates',
        body: 'Interactive and printable forms provided on Rent My Flats (including Brokerage Receipts, Property Inspection Checklists, Appointment Letters, and Employment Agreements) require authorized signatory verification before formal execution.',
      },
      {
        id: 'terms-3',
        heading: 'Acceptable Use',
        body: 'Spam enquiries, impersonation, or unauthorized attempts to access administrative records are strictly prohibited.',
      },
    ],
    published: true,
    updatedAt: '2026-11-25T09:00:00.000Z',
  },
  contact: {
    id: 'contact',
    slug: 'contact',
    title: 'Contact Rent My Flats',
    eyebrow: 'Rental Flats & Property Management',
    summary:
      'Reach Nagaveni (Founder & Managing Partner, RMF001) and the Rent My Flats Bengaluru team for 1BHK/2BHK/3BHK rental flats, site visits, tenant onboarding, or owner property management.',
    seoTitle: 'Contact Rent My Flats',
    seoDescription:
      'Contact Rent My Flats at +91 98765 43210 or info@rentmyflats.in for rental flats and property management across Marathahalli, Whitefield, Sarjapur Road, and Electronic City, Bengaluru.',
    sections: [
      {
        id: 'contact-1',
        heading: 'Bengaluru Service Corridors & Hours',
        body: 'Serving Marathahalli, Whitefield, Sarjapur Road, and Electronic City, Bengaluru — Monday through Saturday, 9:30 AM – 6:30 PM IST.',
      },
    ],
    published: true,
    updatedAt: '2026-11-25T09:00:00.000Z',
  },
};

const TEMPLATE_DISCLAIMER =
  'Official Rent My Flats — Rental Flats & Property Management template. Authorized signatory review is required prior to formal execution.';

export const DEFAULT_FORM_CONFIGS: FormConfigRecord[] = [
  // PROPERTY & CLIENT FORMS (5)
  {
    id: 'form-property-visiting',
    formType: 'property_visiting',
    slug: 'property-visiting',
    title: 'Property Visiting Form',
    shortTitle: 'Property Visiting',
    description:
      'Record Property ID, Date of Visit, Property Address, Property Type (1BHK/2BHK/3BHK/Other), Tenant/Client Name, Mobile Number, Purpose of Visit (For Rent / For Purchase), and Visit Feedback.',
    category: 'property',
    referencePrefix: 'RMF-VIS',
    version: '2.0',
    accessLevel: 'public',
    mode: 'both',
    collectsSubmissions: true,
    dataNotice:
      'Submitted visit logs are used by Rent My Flats executives to coordinate flat viewings and follow-ups.',
    retentionPolicy: 'Retained for up to 180 days or removed upon request to info@rentmyflats.in.',
    legalDisclaimer: TEMPLATE_DISCLAIMER,
    highlights: ['Property ID & Date of Visit', '1BHK / 2BHK / 3BHK / Other', 'Client & Executive Signatures'],
    enabled: true,
    displayOrder: 1,
    updatedAt: '2026-11-25T09:00:00.000Z',
  },
  {
    id: 'form-tenant-registration',
    formType: 'tenant_registration',
    slug: 'tenant-registration',
    title: 'Tenant Registration Form',
    shortTitle: 'Tenant Registration',
    description:
      'Register Full Name, Mobile Number, Email ID, Occupation, Company Name, Family Members (Adults/Children), Expected Move-in Date, Preferred Location, and Preferred Rent Range (₹).',
    category: 'property',
    referencePrefix: 'RMF-TEN',
    version: '2.0',
    accessLevel: 'public',
    mode: 'both',
    collectsSubmissions: true,
    dataNotice:
      'Contact and requirement details are used strictly by Rent My Flats to match you with verified Bengaluru rental flats.',
    retentionPolicy: 'Retained for 180 days unless you request earlier removal.',
    legalDisclaimer: TEMPLATE_DISCLAIMER,
    highlights: ['Occupation & Company Details', 'Family Members & Move-in Date', 'Preferred Location & Rent Range (₹)'],
    enabled: true,
    displayOrder: 2,
    updatedAt: '2026-11-25T09:00:00.000Z',
  },
  {
    id: 'form-owner-property-details',
    formType: 'owner_property_details',
    slug: 'owner-property-details',
    title: 'Owner Property Details Form',
    shortTitle: 'Owner Property Details',
    description:
      'Submit Owner Name, Mobile Number, Email ID, Property Address, Property Type (1BHK/2BHK/3BHK/Other), Furnishing Status, Expected Rent (₹), Security (₹), Brokerage, and Additional Details.',
    category: 'property',
    referencePrefix: 'RMF-OWN',
    version: '2.0',
    accessLevel: 'public',
    mode: 'both',
    collectsSubmissions: true,
    dataNotice:
      'Submitted property specifications are reviewed by the Rent My Flats team for listing, marketing, and property management.',
    retentionPolicy: 'Retained while your listing or management request is active; deletable on request.',
    legalDisclaimer: TEMPLATE_DISCLAIMER,
    highlights: ['1BHK / 2BHK / 3BHK & Furnishing Status', 'Expected Rent, Security & Brokerage', 'Owner & Executive Signatures'],
    enabled: true,
    displayOrder: 3,
    updatedAt: '2026-11-25T09:00:00.000Z',
  },
  {
    id: 'form-brokerage-receipt',
    formType: 'brokerage_receipt',
    slug: 'brokerage-receipt',
    title: 'Brokerage / Service Receipt',
    shortTitle: 'Brokerage Receipt',
    description:
      'Generate and print official Rent My Flats receipts for Rental Brokerage, Property Management, Service Fee, or Other with auto-converted Amount in Words (INR) and Company Seal block.',
    category: 'property',
    referencePrefix: 'RMF-RCP',
    version: '2.0',
    accessLevel: 'public',
    mode: 'both',
    collectsSubmissions: true,
    dataNotice: 'Official Rent My Flats payment receipt record for clients and executives.',
    retentionPolicy: 'Archived per Rent My Flats accounting policy.',
    legalDisclaimer: TEMPLATE_DISCLAIMER,
    highlights: ['Receipt No. & Date', 'Amount in Figures & Words (INR)', 'For Rent My Flats & Company Seal'],
    enabled: true,
    displayOrder: 4,
    updatedAt: '2026-11-25T09:00:00.000Z',
  },
  {
    id: 'form-property-inspection',
    formType: 'property_inspection',
    slug: 'property-inspection',
    title: 'Property Inspection Checklist',
    shortTitle: 'Inspection Checklist',
    description:
      'Complete the 8-point condition table covering Walls & Paint, Doors & Locks, Windows, Electrical, Plumbing, Kitchen, Bathroom, and Overall Cleanliness with Inspector remarks.',
    category: 'property',
    referencePrefix: 'RMF-INS',
    version: '2.0',
    accessLevel: 'public',
    mode: 'both',
    collectsSubmissions: true,
    dataNotice: 'Move-in and move-out flat condition record for owners, tenants, and property managers.',
    retentionPolicy: 'Retained with Rent My Flats property inspection logs.',
    legalDisclaimer: TEMPLATE_DISCLAIMER,
    highlights: ['8-Point Condition Audit Table', 'Good / OK vs Needs Repair / Issue', 'Remarks, Inspected By & Date'],
    enabled: true,
    displayOrder: 5,
    updatedAt: '2026-11-25T09:00:00.000Z',
  },

  // HR & TEAM FORMS (5 — Admin can restrict any form to staff/admin in /admin/forms)
  {
    id: 'form-employee-application',
    formType: 'employee_application',
    slug: 'employee-application',
    title: 'Employee Application Form',
    shortTitle: 'Employee Application',
    description:
      'Apply for open roles at Rent My Flats with Full Name, Position Applied For, Date, Mobile, Email, Current Address, Education Qualification, Work Experience, Expected Salary, and Declaration.',
    category: 'hr',
    referencePrefix: 'RMF-APP',
    version: '2.0',
    accessLevel: 'public',
    mode: 'both',
    collectsSubmissions: true,
    dataNotice: 'Candidate details are reviewed strictly by Rent My Flats HR and management.',
    retentionPolicy: 'Managed under Rent My Flats HR retention policy.',
    legalDisclaimer: TEMPLATE_DISCLAIMER,
    highlights: ['9 Structured Candidate Fields', 'Education, Experience & Expected Salary', 'Signed Applicant Declaration'],
    enabled: true,
    displayOrder: 6,
    updatedAt: '2026-11-25T09:00:00.000Z',
  },
  {
    id: 'form-employee-joining',
    formType: 'employee_joining',
    slug: 'employee-joining',
    title: 'Employee Joining Form',
    shortTitle: 'Employee Joining',
    description:
      'Record Full Name, Date of Joining, Designation, Department, Reporting To, and Documents Submitted checklist (Aadhaar Card, PAN Card, Address Proof, Experience Certificates, Photo, Resume, Bank Details).',
    category: 'hr',
    referencePrefix: 'RMF-JOI',
    version: '2.0',
    accessLevel: 'public',
    mode: 'both',
    collectsSubmissions: true,
    dataNotice: 'Onboarding record for new Rent My Flats team members and HR.',
    retentionPolicy: 'Managed under Rent My Flats HR retention policy.',
    legalDisclaimer: TEMPLATE_DISCLAIMER,
    highlights: ['Designation, Dept & Reporting To', '7-Item KYC Documents Checklist', 'Employee & HR/Authorized Signatures'],
    enabled: true,
    displayOrder: 7,
    updatedAt: '2026-11-25T09:00:00.000Z',
  },
  {
    id: 'form-appointment-letter',
    formType: 'appointment_letter',
    slug: 'appointment-letter',
    title: 'Appointment Letter',
    shortTitle: 'Appointment Letter',
    description:
      'Official Rent My Flats — Rental Flats & Property Management appointment letter with Date, Recipient, Subject, Effective Joining Date, and Authorized Signatory block.',
    category: 'hr',
    referencePrefix: 'RMF-APT',
    version: '2.0',
    accessLevel: 'public',
    mode: 'both',
    collectsSubmissions: true,
    dataNotice: 'Printable and archivable Rent My Flats appointment letter on company letterhead.',
    retentionPolicy: 'Archived by Rent My Flats HR/Admin.',
    legalDisclaimer: TEMPLATE_DISCLAIMER,
    highlights: ['Official Rent My Flats Letterhead', 'Role & Effective Joining Date', 'For Rent My Flats — Authorized Signatory'],
    enabled: true,
    displayOrder: 8,
    updatedAt: '2026-11-25T09:00:00.000Z',
  },
  {
    id: 'form-employment-agreement',
    formType: 'employment_agreement',
    slug: 'employment-agreement',
    title: 'Employment Agreement',
    shortTitle: 'Employment Agreement',
    description:
      'Formal agreement between Rent My Flats and employee specifying Designation, Date of Joining, Salary (CTC ₹/month), Probation Period, Work Location (Bengaluru), Confidentiality, and Notice Period.',
    category: 'hr',
    referencePrefix: 'RMF-AGR',
    version: '2.0',
    accessLevel: 'public',
    mode: 'both',
    collectsSubmissions: true,
    dataNotice: 'Formal employment agreement template for Rent My Flats HR and employees.',
    retentionPolicy: 'Archived by Rent My Flats HR/Admin.',
    legalDisclaimer: TEMPLATE_DISCLAIMER,
    highlights: ['Salary (CTC) & Probation Period', 'Work Location: Bengaluru', 'Confidentiality & Notice Period'],
    enabled: true,
    displayOrder: 9,
    updatedAt: '2026-11-25T09:00:00.000Z',
  },
  {
    id: 'form-job-description',
    formType: 'job_description',
    slug: 'job-description',
    title: 'Job Description',
    shortTitle: 'Job Description',
    description:
      'Standardized Rent My Flats role profile covering Designation, Department, Reporting To, and 6 Key Responsibilities (rental enquiries, inspections & visits, listing & marketing, lead conversion, records, and brokerage process).',
    category: 'hr',
    referencePrefix: 'RMF-JDS',
    version: '2.0',
    accessLevel: 'public',
    mode: 'both',
    collectsSubmissions: true,
    dataNotice: 'Official Rent My Flats role profile and responsibility sheet.',
    retentionPolicy: 'Maintained by Rent My Flats HR/Admin.',
    legalDisclaimer: TEMPLATE_DISCLAIMER,
    highlights: ['Enquiries, Inspections & Visits', 'Listing, Marketing & Lead Follow-up', 'Customer Records & Brokerage Process'],
    enabled: true,
    displayOrder: 10,
    updatedAt: '2026-11-25T09:00:00.000Z',
  },
];
