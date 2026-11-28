import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, GitCompareArrows, Heart } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCompare } from '../context/CompareContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { ListingCard } from '../components/listings/ListingCard';
import { ListingCardSkeleton } from '../components/ui/Skeleton';

export function SavedFlatsPage() {
  const { settings, publishedListings, listingsLoading: loading } = useSiteConfig();
  useDocumentTitle('Saved Flats', `Review and manage your shortlisted flats on ${settings.siteName}.`);

  const { savedIds, toggleSaveFlat } = useAuth();
  const { compareItems } = useCompare();
  const { showToast } = useToast();

  const savedListings = useMemo(
    () => publishedListings.filter((item) => savedIds.has(item.id)),
    [publishedListings, savedIds]
  );

  const handleRemove = async (listingId: string) => {
    try {
      await toggleSaveFlat(listingId);
      showToast('Removed from saved flats.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to remove saved flat.', 'error');
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-10 lg:py-14 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--stone)]">
        <div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--ink)] mb-3"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back to dashboard
          </Link>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-[var(--ink)]">
            Saved flats
          </h1>
          <p className="mt-1.5 text-sm text-[var(--muted)]">
            {savedListings.length} shortlisted residence{savedListings.length === 1 ? '' : 's'}.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {settings.features.comparisonEnabled && (
            <Link to="/compare">
              <Button variant="secondary" size="sm">
                <GitCompareArrows className="w-4 h-4" aria-hidden="true" />
                Compare ({compareItems.length})
              </Button>
            </Link>
          )}
          <Link to="/properties">
            <Button variant="primary" size="sm">
              Explore more flats
            </Button>
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <ListingCardSkeleton key={i} />
          ))}
        </div>
      ) : savedListings.length === 0 ? (
        <EmptyState
          icon={<Heart className="w-6 h-6" aria-hidden="true" />}
          title="No saved flats yet"
          description="Tap the heart icon on any flat to build your personal shortlist and compare layouts side by side."
          action={
            <Link to="/properties">
              <Button variant="primary">Browse flats</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {savedListings.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              showRemoveSaved
              onRemoveSaved={handleRemove}
            />
          ))}
        </div>
      )}
    </div>
  );
}
