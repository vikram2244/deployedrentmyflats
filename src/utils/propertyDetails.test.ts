import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeReviewStats,
  getListingVideos,
  isSafeImageUrl,
  normalizeListingVideos,
  parseLineList,
  parseVideoSource,
  sanitizeImageUrlList,
  validateReviewForm,
} from './propertyDetails';
import type { ListingReview } from '../types';

test('parseVideoSource supports local MP4, Firebase Storage, YouTube, Vimeo, and rejects unsafe URLs', () => {
  assert.deepEqual(parseVideoSource('/videos/flat-tour-1.mp4'), {
    kind: 'direct',
    src: '/videos/flat-tour-1.mp4',
  });

  const yt = parseVideoSource('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  assert.equal(yt.kind, 'youtube');
  if (yt.kind === 'youtube') {
    assert.equal(yt.embedUrl, 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
  }

  const ytShort = parseVideoSource('https://youtu.be/abcDEF12345');
  assert.equal(ytShort.kind, 'youtube');

  const vimeo = parseVideoSource('https://vimeo.com/76979871');
  assert.equal(vimeo.kind, 'vimeo');
  if (vimeo.kind === 'vimeo') {
    assert.equal(vimeo.embedUrl, 'https://player.vimeo.com/video/76979871');
  }

  assert.equal(parseVideoSource('javascript:alert(1)').kind, 'invalid');
  assert.equal(parseVideoSource('data:video/mp4;base64,AAAA').kind, 'invalid');
  assert.equal(parseVideoSource('').kind, 'invalid');
  assert.equal(parseVideoSource('https://example.com/page.html').kind, 'invalid');
});

test('normalizeListingVideos and getListingVideos support multiple videos, deduping, unsafe URL filtering, and legacy fallback', () => {
  const multi = normalizeListingVideos([
    { url: '/videos/flat-tour-1.mp4', title: 'Living & Balcony', posterUrl: '/images/flat-1.jpg' },
    { url: 'https://youtu.be/abcDEF12345', title: 'Kitchen & Bedrooms' },
    { url: '/videos/flat-tour-1.mp4', title: 'Duplicate ignored' },
    { url: 'javascript:alert(1)', title: 'Malicious ignored' },
  ]);
  assert.equal(multi.length, 2);
  assert.equal(multi[0].title, 'Living & Balcony');
  assert.equal(multi[0].posterUrl, '/images/flat-1.jpg');
  assert.equal(multi[1].url, 'https://youtu.be/abcDEF12345');

  const legacyFallback = getListingVideos({
    title: '2BHK Whitefield',
    videoUrl: '/videos/flat-tour-2.mp4',
    videoTitle: 'Main Tour',
    videoPosterUrl: '/images/flat-2.jpg',
  });
  assert.equal(legacyFallback.length, 1);
  assert.equal(legacyFallback[0].url, '/videos/flat-tour-2.mp4');
  assert.equal(legacyFallback[0].title, 'Main Tour');
});

test('isSafeImageUrl and sanitizeImageUrlList allow safe paths/https and reject unsafe schemes', () => {
  assert.equal(isSafeImageUrl('/images/flat-1.jpg'), true);
  assert.equal(isSafeImageUrl('https://firebasestorage.googleapis.com/v0/b/app/o/x.jpg?alt=media'), true);
  assert.equal(isSafeImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeImageUrl('data:image/png;base64,AAAA'), false);
  assert.equal(isSafeImageUrl('http://insecure.example.com/a.jpg'), false);

  const sanitized = sanitizeImageUrlList(
    ['/images/flat-1.jpg', '/images/flat-1.jpg', 'javascript:alert(1)', 'https://cdn.example.com/room.webp'],
    6
  );
  assert.deepEqual(sanitized, ['/images/flat-1.jpg', 'https://cdn.example.com/room.webp']);
});

test('computeReviewStats calculates accurate average, verified count, and 5-to-1 breakdown', () => {
  const empty = computeReviewStats([]);
  assert.equal(empty.averageRating, 0);
  assert.equal(empty.totalCount, 0);
  assert.equal(empty.distribution.length, 5);
  assert.equal(empty.distribution[0].stars, 5);

  const sample: ListingReview[] = [
    {
      id: 'r1',
      listingId: 'flat-1',
      listingTitle: '2BHK Flat',
      authorUid: 'u1',
      authorName: 'Ananya',
      authorRole: 'Tenant',
      rating: 5,
      title: 'Great light and peaceful society',
      comment: 'Lived here for 14 months with zero water or power issues.',
      pros: 'East-facing balcony',
      cons: '',
      stayDuration: '14 months',
      imageUrls: ['/images/flat-2.jpg'],
      verifiedVisit: true,
      status: 'published',
      adminReply: '',
      createdAt: '2026-11-20T10:00:00.000Z',
      updatedAt: '2026-11-20T10:00:00.000Z',
    },
    {
      id: 'r2',
      listingId: 'flat-1',
      listingTitle: '2BHK Flat',
      authorUid: 'u2',
      authorName: 'Karthik',
      authorRole: 'Verified Visitor',
      rating: 4,
      title: 'Clean flat close to ORR',
      comment: 'Visited with family, society maintenance is very good.',
      pros: 'Close to IT park',
      cons: 'Peak hour traffic',
      stayDuration: 'Visited Nov 2026',
      verifiedVisit: true,
      status: 'published',
      adminReply: '',
      createdAt: '2026-11-22T10:00:00.000Z',
      updatedAt: '2026-11-22T10:00:00.000Z',
    },
    {
      id: 'r3',
      listingId: 'flat-1',
      listingTitle: '2BHK Flat',
      authorUid: 'u3',
      authorName: 'Meera',
      authorRole: 'Past Tenant',
      rating: 5,
      title: 'Smooth handover & deposit return',
      comment: 'Rent My Flats team documented everything clearly.',
      pros: 'Transparent paperwork',
      cons: '',
      stayDuration: '1 year',
      verifiedVisit: false,
      status: 'published',
      adminReply: '',
      createdAt: '2026-11-24T10:00:00.000Z',
      updatedAt: '2026-11-24T10:00:00.000Z',
    },
  ];

  const stats = computeReviewStats(sample);
  assert.equal(stats.totalCount, 3);
  assert.equal(stats.verifiedCount, 2);
  assert.equal(stats.averageRating, 4.7);
  assert.equal(stats.distribution[0].stars, 5);
  assert.equal(stats.distribution[0].count, 2);
  assert.equal(stats.distribution[0].percentage, 67);
  assert.equal(stats.distribution[1].stars, 4);
  assert.equal(stats.distribution[1].count, 1);
  assert.equal(stats.distribution[1].percentage, 33);
});

test('validateReviewForm enforces blueprint bounds, extended comment length, and review photo limits', () => {
  const bad = validateReviewForm({
    authorName: 'A',
    authorRole: 'Tenant',
    rating: 0,
    title: 'Ok',
    comment: 'Too short',
    imageUrls: [
      '/images/flat-1.jpg',
      '/images/flat-2.jpg',
      '/images/flat-3.jpg',
      '/images/flat-4.jpg',
      '/images/flat-5.jpg',
      '/images/flat-6.jpg',
      '/images/hero-flat.jpg',
    ],
  });
  assert.ok(bad.authorName);
  assert.ok(bad.rating);
  assert.ok(bad.title);
  assert.ok(bad.comment);
  assert.ok(bad.imageUrls);

  const ok = validateReviewForm({
    authorName: 'Priya Nair',
    authorRole: 'Tenant',
    rating: 5,
    title: 'Bright flat and helpful management',
    comment: 'A'.repeat(3500),
    pros: 'Covered parking and 24/7 power backup',
    cons: 'Visitor parking fills up on weekends',
    stayDuration: '11 months',
    imageUrls: ['/images/flat-1.jpg', 'https://example.com/balcony.jpg'],
  });
  assert.deepEqual(ok, {});
});

test('parseLineList trims, filters blanks, and enforces max count', () => {
  const list = parseLineList('Metro 1.2 km\n\nTech Park 800 m, Hospital 1.5 km', 12, 120);
  assert.deepEqual(list, ['Metro 1.2 km', 'Tech Park 800 m', 'Hospital 1.5 km']);
});
