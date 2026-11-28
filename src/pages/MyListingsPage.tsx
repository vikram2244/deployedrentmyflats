import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  Building2,
  Edit3,
  Eye,
  Plus,
  Send,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  deleteListingDoc,
  subscribeOwnerListings,
  updateListingStatusAsOwner,
} from '../firebase/firestore';
import { getFriendlyFirestoreMessage } from '../firebase/errors';
import type { Listing } from '../types';
import { formatDate, formatPrice } from '../utils/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { Button } from '../components/ui/Button';
import { StatusBadge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { ConfirmDialog } from '../components/ui/Modal';
import { SafeImage } from '../components/ui/SafeImage';
import { TableRowSkeleton } from '../components/ui/Skeleton';

export function MyListingsPage() {
  useDocumentTitle('My Listings', 'Manage your submitted residential flat listings on Rent My Flats.');

  const { user } = useAuth();
  const { showToast } = useToast();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Listing | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    setError(null);
    return subscribeOwnerListings(
      user.uid,
      (owned) => {
        setListings(owned);
        setLoading(false);
      },
      (err) => {
        setError(getFriendlyFirestoreMessage(err));
        setLoading(false);
      }
    );
  }, [user, retryKey]);

  const handleStatusChange = async (
    listing: Listing,
    nextStatus: 'pending_review' | 'archived'
  ) => {
    setBusyId(listing.id);
    try {
      await updateListingStatusAsOwner(listing.id, nextStatus);
      setListings((prev) =>
        prev.map((item) => (item.id === listing.id ? { ...item, status: nextStatus } : item))
      );
      showToast(
        nextStatus === 'pending_review'
          ? 'Submitted for admin review.'
          : 'Listing archived.',
        'success'
      );
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await deleteListingDoc(deleteTarget.id);
      setListings((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      showToast('Listing permanently deleted.', 'info');
      setDeleteTarget(null);
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-10 lg:py-14 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--stone)]">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-[var(--ink)]">
            My flat listings
          </h1>
          <p className="mt-1.5 text-sm text-[var(--muted)]">
            Create, preview, submit for editorial review, or archive your residential properties.
          </p>
        </div>
        <Link to="/my-listings/new">
          <Button variant="accent">
            <Plus className="w-4 h-4" aria-hidden="true" />
            Create listing
          </Button>
        </Link>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-[4px] border border-[var(--danger)]/30 bg-[var(--danger-soft)] text-sm text-[var(--danger)] flex items-center justify-between gap-4"
        >
          <span>{error}</span>
          <Button variant="secondary" size="sm" onClick={() => setRetryKey((k) => k + 1)}>
            Retry
          </Button>
        </div>
      )}

      {!loading && listings.length === 0 ? (
        <EmptyState
          icon={<Building2 className="w-6 h-6" aria-hidden="true" />}
          title="You haven’t listed a flat yet."
          description="Walk through our guided six-step wizard to upload photos, specify floor details, and reach direct buyers."
          action={
            <Link to="/my-listings/new">
              <Button variant="accent" size="lg">
                Create your first listing
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--stone)] text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
                <th className="px-4 py-3">Flat</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Views</th>
                <th className="px-4 py-3">Updated</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--stone)]">
              {loading
                ? Array.from({ length: 3 }).map((_, i) => <TableRowSkeleton key={i} cols={6} />)
                : listings.map((listing) => {
                    const canDelete = ['draft', 'rejected', 'archived'].includes(listing.status);
                    const canEdit = listing.status !== 'sold';

                    return (
                      <tr key={listing.id} className="hover:bg-[var(--paper)]/60 align-top">
                        <td className="px-4 py-4">
                          <div className="flex items-start gap-3.5 min-w-[240px]">
                            <div className="w-16 h-12 rounded-[4px] overflow-hidden border border-[var(--stone)] shrink-0 bg-[var(--stone)]/40">
                              <SafeImage
                                src={listing.coverImage || listing.imageUrls[0] || ''}
                                alt={listing.title}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-[var(--ink)] line-clamp-1">
                                {listing.title}
                              </p>
                              <p className="text-xs text-[var(--muted)] mt-0.5">
                                {listing.locality}, {listing.city}
                              </p>
                              {listing.status === 'rejected' && listing.adminReviewNotes && (
                                <p className="mt-1.5 inline-flex items-start gap-1.5 text-xs text-[var(--danger)]">
                                  <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                                  <span>Admin note: {listing.adminReviewNotes}</span>
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge
                            status={listing.status}
                            title={listing.adminReviewNotes || undefined}
                          />
                        </td>
                        <td className="px-4 py-4 font-semibold text-[var(--accent)] tabular-nums whitespace-nowrap">
                          {formatPrice(listing.price, listing.currency, listing.listingType)}
                        </td>
                        <td className="px-4 py-4 text-[var(--ink-soft)] tabular-nums">
                          {listing.viewsCount}
                        </td>
                        <td className="px-4 py-4 text-[var(--muted)] tabular-nums whitespace-nowrap">
                          {formatDate(listing.updatedAt)}
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            <Link
                              to={`/properties/${listing.id}`}
                              aria-label={`Preview ${listing.title}`}
                              className="h-8 px-2.5 inline-flex items-center gap-1 rounded-[4px] border border-[var(--stone)] text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)]"
                            >
                              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                              Preview
                            </Link>

                            {canEdit && (
                              <Link
                                to={`/my-listings/${listing.id}/edit`}
                                aria-label={`Edit ${listing.title}`}
                                className="h-8 px-2.5 inline-flex items-center gap-1 rounded-[4px] border border-[var(--stone)] text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)]"
                              >
                                <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                                Edit
                              </Link>
                            )}

                            {(listing.status === 'draft' || listing.status === 'rejected') && (
                              <button
                                type="button"
                                disabled={busyId === listing.id}
                                onClick={() => void handleStatusChange(listing, 'pending_review')}
                                className="h-8 px-2.5 inline-flex items-center gap-1 rounded-[4px] border border-[var(--accent)] text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)] cursor-pointer disabled:opacity-50"
                              >
                                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                                Submit
                              </button>
                            )}

                            {listing.status !== 'archived' && listing.status !== 'sold' && (
                              <button
                                type="button"
                                disabled={busyId === listing.id}
                                onClick={() => void handleStatusChange(listing, 'archived')}
                                className="h-8 px-2.5 inline-flex items-center gap-1 rounded-[4px] border border-[var(--stone)] text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer disabled:opacity-50"
                              >
                                <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                                Archive
                              </button>
                            )}

                            {canDelete && (
                              <button
                                type="button"
                                disabled={busyId === listing.id}
                                onClick={() => setDeleteTarget(listing)}
                                aria-label={`Delete ${listing.title}`}
                                className="h-8 px-2.5 inline-flex items-center gap-1 rounded-[4px] border border-[var(--danger)]/30 text-xs font-medium text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer disabled:opacity-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={Boolean(busyId)}
        title="Delete this listing?"
        description={
          deleteTarget
            ? `Permanently delete "${deleteTarget.title}"? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete listing"
      />
    </div>
  );
}
