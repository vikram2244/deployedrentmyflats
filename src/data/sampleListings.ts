import { DEFAULT_SITE_SETTINGS } from './defaultSiteData';

export { DEFAULT_SITE_SETTINGS };

/**
 * Static local asset paths used across auth, editorial, and listing views.
 * All property listings and reviews are stored directly in Firebase Cloud Firestore
 * and controlled by Admin CRUD operations — no runtime dummy listings are kept here.
 */
export const ASSETS = {
  hero: '/images/hero-flat.jpg',
  seaView: '/images/flat-1.jpg',
  penthouse: '/images/flat-2.jpg',
  duplex: '/images/flat-3.jpg',
  kitchenSuite: '/images/flat-4.jpg',
  skyline: '/images/flat-5.jpg',
  tourVideo1: '/videos/flat-tour-1.mp4',
  tourVideo2: '/videos/flat-tour-2.mp4',
  tourVideo3: '/videos/flat-tour-3.mp4',
} as const;
