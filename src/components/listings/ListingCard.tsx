import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Scale, ArrowRight } from 'lucide-react';
import type { Listing } from '../../types';
import { formatArea, formatPrice, isNewListing } from '../../utils/format';
import { useAuth } from '../../context/AuthContext';
import { useCompare } from '../../context/CompareContext';
import { useToast } from '../../context/ToastContext';
import { FeaturedBadge, NewBadge } from '../ui/Badge';
import { SafeImage } from '../ui/SafeImage';

interface ListingCardProps {
  listing: Listing;
  variant?: 'grid' | 'list';
  showRemoveSaved?: boolean;
  onRemoveSaved?: (id: string) => void;
}

export function ListingCard({
  listing,
  variant = 'grid',
  showRemoveSaved = false,
  onRemoveSaved,
}: ListingCardProps) {
  const { user, savedIds, toggleSaveFlat } = useAuth();
  const { toggleCompare, isInCompare } = useCompare();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const saved = savedIds.has(listing.id);
  const compared = isInCompare(listing.id);
  const isNew = isNewListing(listing.createdAt);

  const handleSave = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (showRemoveSaved && onRemoveSaved) {
      onRemoveSaved(listing.id);
      return;
    }
    if (!user) {
      showToast('Sign in to save flats to your shortlist.', 'info');
      navigate(`/login?returnTo=${encodeURIComponent(`/properties/${listing.id}`)}`);
      return;
    }
    try {
      const next = await toggleSaveFlat(listing.id);
      showToast(next ? 'Saved to your list.' : 'Removed from saved flats.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update saved list.', 'error');
    }
  };

  const handleCompare = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const res = toggleCompare(listing);
    if (res === 'added') showToast('Added to comparison tray.', 'info');
    if (res === 'removed') showToast('Removed from comparison tray.', 'info');
    if (res === 'full') showToast('You can compare up to 4 flats at a time.', 'error');
  };

  if (variant === 'list') {
    return (
      <article className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] overflow-hidden flex flex-col md:flex-row card-lift group">
        <Link
          to={`/properties/${listing.id}`}
          className="relative w-full md:w-[280px] h-[210px] md:h-auto shrink-0 bg-[var(--stone)]/40 block overflow-hidden"
        >
          <SafeImage
            src={listing.coverImage || listing.imageUrls[0] || ''}
            alt={`${listing.title} in ${listing.locality}, ${listing.city}`}
            className="w-full h-full object-cover"
          />
          <div className="absolute top-3 left-3 flex items-center gap-1.5 flex-wrap">
            {listing.featured && <FeaturedBadge />}
            {isNew && <NewBadge />}
          </div>
        </Link>

        <div className="p-5 flex-1 flex flex-col justify-between min-w-0">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[var(--muted)]">
                  {listing.propertyType} · {listing.listingType === 'rent' ? 'For Rent' : 'For Sale'}
                </p>
                <Link
                  to={`/properties/${listing.id}`}
                  className="mt-1 block text-lg font-semibold text-[var(--ink)] hover:text-[var(--accent)] transition-colors line-clamp-1"
                >
                  {listing.title}
                </Link>
                <p className="mt-0.5 text-sm text-[var(--muted)]">
                  {listing.locality}, {listing.city}
                </p>
              </div>
              <div className="sm:text-right shrink-0">
                <p className="text-xl font-bold text-[var(--accent)] tabular-nums">
                  {formatPrice(listing.price, listing.currency, listing.listingType)}
                </p>
                {listing.negotiable && (
                  <p className="text-xs text-[var(--muted)]">Negotiable</p>
                )}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--ink-soft)] tabular-nums">
              <span>{listing.bedrooms === 0 ? 'Studio' : `${listing.bedrooms} bd`}</span>
              <span aria-hidden="true">·</span>
              <span>{listing.bathrooms} ba</span>
              <span aria-hidden="true">·</span>
              <span>{formatArea(listing.area, listing.areaUnit)}</span>
              <span aria-hidden="true">·</span>
              <span>{listing.furnishing}</span>
              <span aria-hidden="true">·</span>
              <span>
                Floor {listing.floorNumber}/{listing.totalFloors}
              </span>
            </div>

            <p className="mt-2.5 text-sm text-[var(--muted)] line-clamp-2 leading-relaxed">
              {listing.description}
            </p>
          </div>

          <div className="mt-4 pt-3.5 border-t border-[var(--stone)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSave}
                aria-label={saved ? `Remove ${listing.title} from saved flats` : `Save ${listing.title}`}
                aria-pressed={saved}
                className={`h-9 px-3 inline-flex items-center gap-1.5 rounded-[4px] border text-xs font-semibold cursor-pointer transition-colors ${
                  saved
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--stone)] text-[var(--ink-soft)] hover:border-[var(--ink)] hover:text-[var(--ink)]'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
                {saved ? 'Saved' : 'Save'}
              </button>

              <button
                type="button"
                onClick={handleCompare}
                aria-label={compared ? `Remove ${listing.title} from comparison` : `Compare ${listing.title}`}
                aria-pressed={compared}
                className={`h-9 px-3 inline-flex items-center gap-1.5 rounded-[4px] border text-xs font-semibold cursor-pointer transition-colors ${
                  compared
                    ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                    : 'border-[var(--stone)] text-[var(--ink-soft)] hover:border-[var(--ink)] hover:text-[var(--ink)]'
                }`}
              >
                <Scale className="w-3.5 h-3.5" aria-hidden="true" />
                {compared ? 'Comparing' : 'Compare'}
              </button>
            </div>

            <Link
              to={`/properties/${listing.id}`}
              className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--ink)] hover:text-[var(--accent)] whitespace-nowrap"
            >
              View details
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] overflow-hidden flex flex-col card-lift group">
      <div className="relative aspect-[4/3] w-full bg-[var(--stone)]/40 overflow-hidden">
        <Link to={`/properties/${listing.id}`} className="block w-full h-full">
          <SafeImage
            src={listing.coverImage || listing.imageUrls[0] || ''}
            alt={`${listing.title} in ${listing.locality}, ${listing.city}`}
            className="w-full h-full object-cover"
          />
        </Link>
        <div className="absolute top-3 left-3 flex items-center gap-1.5 flex-wrap">
          {listing.featured && <FeaturedBadge />}
          {!listing.featured && isNew && <NewBadge />}
        </div>
        <button
          type="button"
          onClick={handleSave}
          aria-label={
            showRemoveSaved
              ? `Remove ${listing.title} from saved flats`
              : saved
                ? `Unsave ${listing.title}`
                : `Save ${listing.title}`
          }
          aria-pressed={saved}
          className={`absolute top-3 right-3 w-10 h-10 rounded-[4px] inline-flex items-center justify-center transition-all cursor-pointer ${
            saved
              ? 'bg-[var(--accent)] text-white opacity-100'
              : 'bg-[var(--paper-elevated)]/90 text-[var(--ink)] opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 hover:bg-[var(--paper-elevated)]'
          }`}
        >
          <Heart className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
        </button>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <p className="text-lg font-bold text-[var(--accent)] tabular-nums">
            {formatPrice(listing.price, listing.currency, listing.listingType)}
          </p>
          <Link
            to={`/properties/${listing.id}`}
            className="mt-1 block text-base font-semibold text-[var(--ink)] hover:text-[var(--accent)] transition-colors line-clamp-1"
          >
            {listing.title}
          </Link>
          <p className="mt-0.5 text-sm text-[var(--muted)] truncate">
            {listing.locality}, {listing.city}
          </p>
        </div>

        <div className="mt-3 pt-3 border-t border-[var(--stone)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-soft)] tabular-nums truncate">
            <span>{listing.bedrooms === 0 ? 'Studio' : `${listing.bedrooms} bd`}</span>
            <span aria-hidden="true">·</span>
            <span>{listing.bathrooms} ba</span>
            <span aria-hidden="true">·</span>
            <span>{formatArea(listing.area, listing.areaUnit)}</span>
          </div>

          {showRemoveSaved && onRemoveSaved ? (
            <button
              type="button"
              onClick={() => onRemoveSaved(listing.id)}
              className="text-xs font-semibold text-[var(--danger)] hover:underline cursor-pointer shrink-0"
            >
              Remove
            </button>
          ) : (
            <button
              type="button"
              onClick={handleCompare}
              aria-label={compared ? `Remove ${listing.title} from compare` : `Compare ${listing.title}`}
              className={`text-xs font-semibold cursor-pointer shrink-0 ${
                compared ? 'text-[var(--accent)]' : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {compared ? 'Comparing' : '+ Compare'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
