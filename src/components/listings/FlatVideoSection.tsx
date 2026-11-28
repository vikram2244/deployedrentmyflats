import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, Film, Play, PlayCircle, PlusCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Listing } from '../../types';
import { getListingVideos, parseVideoSource } from '../../utils/propertyDetails';
import { SafeImage } from '../ui/SafeImage';

interface FlatVideoSectionProps {
  listing: Listing;
  canEdit?: boolean;
}

export function FlatVideoSection({ listing, canEdit = false }: FlatVideoSectionProps) {
  const videos = useMemo(() => getListingVideos(listing), [listing]);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex(0);
  }, [listing.id, videos.length]);

  const safeIndex = Math.min(activeIndex, Math.max(0, videos.length - 1));
  const activeVideo = videos[safeIndex];
  const parsed = activeVideo ? parseVideoSource(activeVideo.url) : { kind: 'invalid' as const };
  const fallbackPoster = listing.coverImage || listing.imageUrls[0] || '';
  const activePoster = activeVideo?.posterUrl || fallbackPoster;
  const activeTitle =
    activeVideo?.title?.trim() || `${listing.title} — Walkthrough Tour ${safeIndex + 1}`;

  return (
    <section aria-labelledby="video-walkthrough-heading" className="pt-2">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
            Flat walkthroughs
          </p>
          <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
            <h2
              id="video-walkthrough-heading"
              className="font-display text-2xl font-medium text-[var(--ink)]"
            >
              Sample video tours
            </h2>
            {videos.length > 0 && (
              <span className="text-xs font-semibold text-[var(--muted)] tabular-nums">
                ({videos.length} {videos.length === 1 ? 'video' : 'videos'})
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {parsed.kind !== 'invalid' && (
            <p className="text-xs text-[var(--muted)]">
              {parsed.kind === 'direct'
                ? 'HD MP4 walkthrough · Streamed directly'
                : parsed.kind === 'youtube'
                  ? 'Embedded YouTube walkthrough'
                  : 'Embedded Vimeo walkthrough'}
            </p>
          )}
          {canEdit && (
            <Link
              to={`/my-listings/${listing.id}/edit?step=4`}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[4px] border border-[var(--stone)] hover:border-[var(--ink)] text-xs font-semibold text-[var(--ink)] whitespace-nowrap no-print"
            >
              <PlusCircle className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
              {videos.length > 0 ? 'Manage videos' : 'Add videos'}
            </Link>
          )}
        </div>
      </div>

      {videos.length > 0 && parsed.kind !== 'invalid' ? (
        <div className="mt-4 space-y-4">
          {/* Primary Active Player */}
          <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] overflow-hidden">
            <div className="relative aspect-video bg-[#0E1B2A]">
              {parsed.kind === 'direct' ? (
                <video
                  key={parsed.src}
                  controls
                  playsInline
                  preload="metadata"
                  poster={activePoster || undefined}
                  className="w-full h-full object-cover"
                  aria-label={activeTitle}
                >
                  <source src={parsed.src} type="video/mp4" />
                  Your browser does not support embedded HTML5 video playback.
                </video>
              ) : (
                <iframe
                  key={parsed.embedUrl}
                  src={parsed.embedUrl}
                  title={activeTitle}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  loading="lazy"
                  className="w-full h-full border-0"
                />
              )}
            </div>

            <div className="px-4 py-3.5 border-t border-[var(--stone)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <PlayCircle className="w-4 h-4 text-[var(--accent)] shrink-0" aria-hidden="true" />
                <p className="text-sm font-medium text-[var(--ink)] truncate">
                  {videos.length > 1 && (
                    <span className="text-xs font-semibold text-[var(--muted)] mr-1.5 tabular-nums">
                      {safeIndex + 1}/{videos.length} ·
                    </span>
                  )}
                  {activeTitle}
                </p>
              </div>

              {parsed.kind === 'direct' ? (
                <p className="text-xs text-[var(--muted)] shrink-0">
                  {listing.bedrooms === 0 ? 'Studio' : `${listing.bedrooms} BHK`} · {listing.locality},{' '}
                  {listing.city}
                </p>
              ) : (
                <a
                  href={parsed.watchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline shrink-0"
                >
                  Open video
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          {/* Multi-Video Playlist Selector */}
          {videos.length > 1 && (
            <div
              role="tablist"
              aria-label="Choose walkthrough video"
              className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3"
            >
              {videos.map((vid, idx) => {
                const isSelected = idx === safeIndex;
                const vidParsed = parseVideoSource(vid.url);
                const thumb = vid.posterUrl || fallbackPoster;
                return (
                  <button
                    key={`${vid.id || vid.url}-${idx}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveIndex(idx)}
                    className={`group text-left rounded-[4px] border overflow-hidden transition-colors cursor-pointer bg-[var(--paper-elevated)] ${
                      isSelected
                        ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]'
                        : 'border-[var(--stone)] hover:border-[var(--ink)]'
                    }`}
                  >
                    <div className="relative aspect-video bg-[#0E1B2A]">
                      {thumb ? (
                        <SafeImage
                          src={thumb}
                          alt={vid.title}
                          className="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-opacity"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-white/60">
                          <Film className="w-6 h-6" aria-hidden="true" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0E1B2A]/75 via-transparent to-transparent" />
                      <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] bg-[#0E1B2A]/85 text-[11px] font-semibold text-white tabular-nums">
                        <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                        Video {idx + 1}
                      </span>
                      <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded-[3px] bg-[#0E1B2A]/75 text-[10px] font-medium uppercase tracking-[0.05em] text-white/90">
                        {vidParsed.kind === 'youtube'
                          ? 'YouTube'
                          : vidParsed.kind === 'vimeo'
                            ? 'Vimeo'
                            : 'MP4'}
                      </span>
                    </div>
                    <div className="p-2.5">
                      <p
                        className={`text-xs font-semibold line-clamp-2 leading-snug ${
                          isSelected ? 'text-[var(--accent)]' : 'text-[var(--ink)]'
                        }`}
                      >
                        {vid.title}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="mt-4 bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-[4px] bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
              <Film className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--ink)]">
                Video walkthroughs not attached yet
              </p>
              <p className="mt-0.5 text-xs text-[var(--muted)] leading-relaxed max-w-prose">
                Schedule an in-person or live video tour using the enquiry form, or attach up to 6
                MP4 / YouTube / Vimeo walkthrough videos from the listing editor.
              </p>
            </div>
          </div>
          {canEdit && (
            <Link
              to={`/my-listings/${listing.id}/edit?step=4`}
              className="inline-flex items-center justify-center h-9 px-3.5 rounded-[4px] border border-[var(--stone)] hover:border-[var(--ink)] text-xs font-semibold text-[var(--ink)] whitespace-nowrap shrink-0 no-print"
            >
              Attach videos
            </Link>
          )}
        </div>
      )}
    </section>
  );
}
