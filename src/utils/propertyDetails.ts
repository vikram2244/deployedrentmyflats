import type { Listing, ListingReview, ListingVideoItem, ReviewerRole } from '../types';
import type { ValidationErrors } from './validation';

export const MAX_DESCRIPTION_LENGTH = 20000;
export const MAX_REVIEW_COMMENT_LENGTH = 5000;
export const MAX_DESCRIPTION_IMAGES = 8;
export const MAX_REVIEW_IMAGES = 6;
export const MAX_LISTING_VIDEOS = 6;

export type ParsedVideoSource =
  | { kind: 'direct'; src: string }
  | { kind: 'youtube'; embedUrl: string; watchUrl: string }
  | { kind: 'vimeo'; embedUrl: string; watchUrl: string }
  | { kind: 'invalid' };

/**
 * Safely parses a flat walkthrough video URL into either a direct HTML5 video
 * source (relative `/videos/...` or https `.mp4`/`.webm`/`.ogg`/Firebase Storage)
 * or a clean YouTube/Vimeo embed URL. Rejects javascript:/data: and unsafe protocols.
 */
export function parseVideoSource(rawUrl?: string | null): ParsedVideoSource {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return { kind: 'invalid' };

  // Allow safe root-relative paths such as /videos/flat-tour-1.mp4
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    if (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(trimmed)) {
      return { kind: 'direct', src: trimmed };
    }
    return { kind: 'invalid' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { kind: 'invalid' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { kind: 'invalid' };
  }

  const host = parsed.hostname.toLowerCase();

  // YouTube formats: youtube.com/watch?v=ID, youtu.be/ID, youtube.com/embed/ID, youtube.com/shorts/ID
  if (host === 'youtu.be' || host.endsWith('.youtu.be')) {
    const id = parsed.pathname.replace(/^\/+/, '').split('/')[0];
    if (/^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
      return {
        kind: 'youtube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
        watchUrl: `https://www.youtube.com/watch?v=${id}`,
      };
    }
    return { kind: 'invalid' };
  }

  if (host === 'youtube.com' || host === 'www.youtube.com' || host === 'm.youtube.com') {
    let id = parsed.searchParams.get('v') || '';
    if (!id) {
      const match = parsed.pathname.match(/^\/(embed|shorts)\/([a-zA-Z0-9_-]{6,20})/);
      if (match) id = match[2];
    }
    if (/^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
      return {
        kind: 'youtube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
        watchUrl: `https://www.youtube.com/watch?v=${id}`,
      };
    }
    return { kind: 'invalid' };
  }

  // Vimeo formats: vimeo.com/123456789 or player.vimeo.com/video/123456789
  if (host === 'vimeo.com' || host === 'www.vimeo.com' || host === 'player.vimeo.com') {
    const match = parsed.pathname.match(/\/(?:video\/)?(\d{6,12})/);
    if (match) {
      const id = match[1];
      return {
        kind: 'vimeo',
        embedUrl: `https://player.vimeo.com/video/${id}`,
        watchUrl: `https://vimeo.com/${id}`,
      };
    }
    return { kind: 'invalid' };
  }

  // Direct video files or Firebase Storage media download URLs
  if (
    /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(parsed.pathname) ||
    (host.includes('firebasestorage.googleapis.com') && parsed.searchParams.get('alt') === 'media')
  ) {
    return { kind: 'direct', src: trimmed };
  }

  return { kind: 'invalid' };
}

/**
 * Validates that an image URL is either a safe root-relative asset path
 * (`/images/...`, `/assets/...`) or an `https://` URL. Rejects unsafe protocols.
 */
export function isSafeImageUrl(rawUrl?: string | null): boolean {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed || trimmed.length > 1000) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return /^\/(images|assets|src\/assets\/images)\//i.test(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function sanitizeImageUrlList(raw: unknown, maxItems = MAX_DESCRIPTION_IMAGES): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const clean: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim().slice(0, 1000);
    if (!trimmed || !isSafeImageUrl(trimmed) || seen.has(trimmed)) continue;
    seen.add(trimmed);
    clean.push(trimmed);
    if (clean.length >= maxItems) break;
  }
  return clean;
}

/**
 * Normalizes multi-video walkthrough arrays with full backward compatibility
 * for legacy single-video fields (`videoUrl`, `videoTitle`, `videoPosterUrl`).
 */
export function normalizeListingVideos(
  rawVideos: unknown,
  legacy?: { videoUrl?: string; videoTitle?: string; videoPosterUrl?: string; fallbackTitle?: string }
): ListingVideoItem[] {
  const items: ListingVideoItem[] = [];
  const seenUrls = new Set<string>();

  if (Array.isArray(rawVideos)) {
    for (let i = 0; i < rawVideos.length; i += 1) {
      const entry = rawVideos[i];
      if (!entry || typeof entry !== 'object') continue;
      const record = entry as Record<string, unknown>;
      const url = typeof record.url === 'string' ? record.url.trim().slice(0, 1000) : '';
      if (!url || seenUrls.has(url)) continue;
      if (parseVideoSource(url).kind === 'invalid') continue;
      seenUrls.add(url);
      const title =
        typeof record.title === 'string' && record.title.trim()
          ? record.title.trim().slice(0, 140)
          : `Walkthrough Video ${items.length + 1}`;
      const rawPoster = typeof record.posterUrl === 'string' ? record.posterUrl.trim().slice(0, 1000) : '';
      const posterUrl = rawPoster && isSafeImageUrl(rawPoster) ? rawPoster : '';
      const id =
        typeof record.id === 'string' && record.id.trim()
          ? record.id.trim().slice(0, 60)
          : `vid-${items.length + 1}`;
      items.push({ id, url, title, posterUrl });
      if (items.length >= MAX_LISTING_VIDEOS) break;
    }
  }

  if (items.length === 0 && legacy?.videoUrl) {
    const legacyUrl = legacy.videoUrl.trim().slice(0, 1000);
    if (parseVideoSource(legacyUrl).kind !== 'invalid') {
      const rawPoster = (legacy.videoPosterUrl || '').trim().slice(0, 1000);
      items.push({
        id: 'vid-1',
        url: legacyUrl,
        title:
          (legacy.videoTitle || '').trim().slice(0, 140) ||
          (legacy.fallbackTitle ? `${legacy.fallbackTitle} — Walkthrough Tour` : 'Flat Walkthrough Tour'),
        posterUrl: rawPoster && isSafeImageUrl(rawPoster) ? rawPoster : '',
      });
    }
  }

  return items;
}

export function getListingVideos(
  listing: Pick<Listing, 'videos' | 'videoUrl' | 'videoTitle' | 'videoPosterUrl' | 'title'>
): ListingVideoItem[] {
  return normalizeListingVideos(listing.videos, {
    videoUrl: listing.videoUrl,
    videoTitle: listing.videoTitle,
    videoPosterUrl: listing.videoPosterUrl,
    fallbackTitle: listing.title,
  });
}

export interface ReviewDistributionRow {
  stars: 5 | 4 | 3 | 2 | 1;
  count: number;
  percentage: number;
}

export interface ReviewStats {
  averageRating: number;
  totalCount: number;
  verifiedCount: number;
  distribution: ReviewDistributionRow[];
}

export function computeReviewStats(reviews: ListingReview[]): ReviewStats {
  const valid = reviews.filter(
    (r) => Number.isFinite(r.rating) && r.rating >= 1 && r.rating <= 5
  );
  const totalCount = valid.length;
  const counts: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

  let sum = 0;
  let verifiedCount = 0;
  for (const r of valid) {
    const rounded = Math.max(1, Math.min(5, Math.round(r.rating))) as 1 | 2 | 3 | 4 | 5;
    counts[rounded] += 1;
    sum += rounded;
    if (r.verifiedVisit) verifiedCount += 1;
  }

  const averageRating = totalCount > 0 ? Math.round((sum / totalCount) * 10) / 10 : 0;

  const distribution: ReviewDistributionRow[] = ([5, 4, 3, 2, 1] as const).map((stars) => ({
    stars,
    count: counts[stars],
    percentage: totalCount > 0 ? Math.round((counts[stars] / totalCount) * 100) : 0,
  }));

  return {
    averageRating,
    totalCount,
    verifiedCount,
    distribution,
  };
}

export interface ReviewDraftInput {
  authorName: string;
  authorRole: ReviewerRole;
  rating: number;
  title: string;
  comment: string;
  pros?: string;
  cons?: string;
  stayDuration?: string;
  imageUrls?: string[];
}

export function validateReviewForm(input: ReviewDraftInput): ValidationErrors {
  const errors: ValidationErrors = {};

  const name = input.authorName.trim();
  if (name.length < 2 || name.length > 100) {
    errors.authorName = 'Enter your name (2 to 100 characters).';
  }

  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
    errors.rating = 'Select a rating between 1 and 5 stars.';
  }

  const title = input.title.trim();
  if (title.length < 3 || title.length > 120) {
    errors.title = 'Headline must be between 3 and 120 characters.';
  }

  const comment = input.comment.trim();
  if (comment.length < 10 || comment.length > MAX_REVIEW_COMMENT_LENGTH) {
    errors.comment = `Review must be between 10 and ${MAX_REVIEW_COMMENT_LENGTH.toLocaleString()} characters.`;
  }

  if ((input.pros || '').trim().length > 300) {
    errors.pros = 'Highlights must be 300 characters or fewer.';
  }

  if ((input.cons || '').trim().length > 300) {
    errors.cons = 'Things to improve must be 300 characters or fewer.';
  }

  if ((input.stayDuration || '').trim().length > 60) {
    errors.stayDuration = 'Stay / visit timeframe must be 60 characters or fewer.';
  }

  if (input.imageUrls && input.imageUrls.length > MAX_REVIEW_IMAGES) {
    errors.imageUrls = `You can attach up to ${MAX_REVIEW_IMAGES} pictures per review.`;
  } else if (input.imageUrls && input.imageUrls.some((url) => !isSafeImageUrl(url))) {
    errors.imageUrls = 'One or more review image URLs are invalid. Use https:// or uploaded photos.';
  }

  return errors;
}

export function parseLineList(raw: string, maxItems = 12, maxItemLength = 160): string[] {
  return raw
    .split(/\r?\n|,/)
    .map((item) => item.trim().slice(0, maxItemLength))
    .filter(Boolean)
    .slice(0, maxItems);
}
