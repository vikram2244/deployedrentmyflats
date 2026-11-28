import type { Listing, ListingReview } from '../types';

/**
 * No demo listings or reviews are bundled in source.
 * Admin-created records are stored in Firebase Cloud Firestore.
 */
export type SeedListingRecord = Omit<Listing, 'ownerUid' | 'createdAt' | 'updatedAt'>;
export type SeedReviewRecord = Omit<ListingReview, 'authorUid' | 'createdAt' | 'updatedAt'>;

export const INITIAL_FIRESTORE_LISTINGS: SeedListingRecord[] = [];

export const INITIAL_FIRESTORE_REVIEWS: SeedReviewRecord[] = [];
