import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Edit3,
  ExternalLink,
  Plus,
  Star,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  adminUpdateListingModeration,
  deleteListingDoc,
  subscribeAdminListings,
} from '../../firebase/firestore';
import { getFriendlyFirestoreMessage } from '../../firebase/errors';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type { Listing, ListingStatus } from '../../types';
import { formatDate, formatPrice } from '../../utils/format';
import { paginateItems } from '../../utils/listingLogic';
import { getListingVideos } from '../../utils/propertyDetails';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { AdminLayout } from './AdminLayout';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/Badge';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { Textarea } from '../../components/ui/FormFields';
import { Pagination } from '../../components/ui/Pagination';
import { TableRowSkeleton } from '../../components/ui/Skeleton';

const PAGE_SIZE = 10;

export function AdminListingsPage() {
  useDocumentTitle('Manage Listings — Admin', 'Review, approve, reject, feature, and manage all listings.');

  const { user } = useAuth();
  const { showToast } = useToast();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ListingStatus>('all');
  const [sortBy, setSortBy] = useState<'updated' | 'price_desc' | 'price_asc'>('updated');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Modals
  const [rejectTarget, setRejectTarget] = useState<Listing | null>(null);
  const [rejectNote, setRejectNote] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Listing | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setLoading(true);
    return subscribeAdminListings(
      (data) => {
        setListings(data);
        setLoading(false);
      },
      (err) => {
        showToast(getFriendlyFirestoreMessage(err), 'error');
        setLoading(false);
      }
    );
  }, [showToast]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return listings
      .filter((item) => {
        if (statusFilter !== 'all' && item.status !== statusFilter) return false;
        if (q) {
          const hay = `${item.title} ${item.city} ${item.locality} ${item.ownerName}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price_asc') return a.price - b.price;
        if (sortBy === 'price_desc') return b.price - a.price;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  }, [listings, search, statusFilter, sortBy]);

  const paginated = useMemo(() => paginateItems(filtered, page, PAGE_SIZE), [filtered, page]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const applyModeration = async (
    listingId: string,
    changes: { status?: ListingStatus; featured?: boolean; adminReviewNotes?: string },
    successMsg: string
  ) => {
    setBusy(true);
    try {
      const actor = user ? { uid: user.uid, email: user.email || '' } : undefined;
      await adminUpdateListingModeration(listingId, changes, actor);
      setListings((prev) =>
        prev.map((item) =>
          item.id === listingId
            ? {
                ...item,
                status: changes.status ?? item.status,
                featured: changes.featured ?? item.featured,
                adminReviewNotes: changes.adminReviewNotes ?? item.adminReviewNotes,
              }
            : item
        )
      );
      showToast(successMsg, 'success');
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleBulkStatus = async (status: ListingStatus) => {
    if (selectedIds.size === 0) return;
    setBusy(true);
    try {
      const actor = user ? { uid: user.uid, email: user.email || '' } : undefined;
      await Promise.all(
        Array.from(selectedIds).map((id) => adminUpdateListingModeration(id, { status }, actor))
      );
      setListings((prev) =>
        prev.map((item) => (selectedIds.has(item.id) ? { ...item, status } : item))
      );
      setSelectedIds(new Set());
      showToast(`Updated ${selectedIds.size} listings to ${status.replace('_', ' ')}.`, 'success');
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectTarget) return;
    if (rejectNote.trim().length < 5) {
      showToast('Enter a clear rejection note for the owner (at least 5 characters).', 'error');
      return;
    }
    await applyModeration(
      rejectTarget.id,
      { status: 'rejected', adminReviewNotes: rejectNote.trim() },
      'Listing rejected with review feedback.'
    );
    setRejectTarget(null);
    setRejectNote('');
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await deleteListingDoc(deleteTarget.id);
      setListings((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      showToast('Listing deleted.', 'info');
      setDeleteTarget(null);
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminLayout
      title="Listings management"
      subtitle="Approve, reject with notes, feature, mark sold, or archive any flat listing."
      action={
        <Link to="/my-listings/new">
          <Button variant="accent" size="sm">
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add listing
          </Button>
        </Link>
      }
    >
      {/* Toolbar */}
      <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
          <label htmlFor="admin-listings-search" className="sr-only">
            Search listings
          </label>
          <input
            id="admin-listings-search"
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search title, city, owner…"
            className="flex-1 min-h-[40px] px-3 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-sm text-[var(--ink)]"
          />

          <select
            aria-label="Filter by listing status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | ListingStatus);
              setPage(1);
            }}
            className="min-h-[40px] px-3 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-sm text-[var(--ink)]"
          >
            <option value="all">All statuses</option>
            <option value="pending_review">Pending review</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="rejected">Rejected</option>
            <option value="sold">Sold</option>
            <option value="rented">Rented</option>
            <option value="archived">Archived</option>
          </select>

          <select
            aria-label="Sort listings"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'updated' | 'price_desc' | 'price_asc')}
            className="min-h-[40px] px-3 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-sm text-[var(--ink)]"
          >
            <option value="updated">Sort: Recently updated</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="price_asc">Price: Low to High</option>
          </select>
        </div>

        {selectedIds.size > 0 && (
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-semibold text-[var(--ink)] tabular-nums">
              {selectedIds.size} selected
            </span>
            <Button
              variant="accent"
              size="sm"
              disabled={busy}
              onClick={() => void handleBulkStatus('published')}
            >
              Publish
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={busy}
              onClick={() => void handleBulkStatus('archived')}
            >
              Archive
            </Button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[var(--stone)] text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
              <th className="px-4 py-3 w-10">
                <span className="sr-only">Select</span>
              </th>
              <th className="px-4 py-3">Property</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Updated</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--stone)]">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => <TableRowSkeleton key={i} cols={6} />)
            ) : paginated.items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-sm text-[var(--muted)]">
                  No Firestore listings match this filter. Click “Add listing” above or initialize
                  your Firebase database in Admin → Settings.
                </td>
              </tr>
            ) : (
              paginated.items.map((item) => (
                <tr key={item.id} className="hover:bg-[var(--paper)]/60">
                  <td className="px-4 py-3.5">
                    <input
                      type="checkbox"
                      aria-label={`Select ${item.title}`}
                      checked={selectedIds.has(item.id)}
                      onChange={() => toggleSelect(item.id)}
                      className="w-4 h-4 accent-[var(--accent)]"
                    />
                  </td>
                  <td className="px-4 py-3.5 min-w-[240px]">
                    <p className="font-semibold text-[var(--ink)] line-clamp-1">{item.title}</p>
                    <p className="text-xs text-[var(--muted)]">
                      {item.locality}, {item.city} · Owner: {item.ownerName}
                    </p>
                    <p className="mt-1 text-[11px] text-[var(--muted)] tabular-nums">
                      {item.imageUrls.length} gallery · {(item.descriptionImages || []).length}{' '}
                      desc photos · {getListingVideos(item).length} videos
                    </p>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1.5">
                      <StatusBadge status={item.status} />
                      {item.featured && (
                        <span className="text-[11px] font-semibold text-[var(--copper)]">★</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-[var(--accent)] tabular-nums whitespace-nowrap">
                    {formatPrice(item.price, item.currency, item.listingType)}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[var(--muted)] tabular-nums whitespace-nowrap">
                    {formatDate(item.updatedAt)}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center justify-end gap-1.5 flex-wrap">
                      {item.status !== 'published' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void applyModeration(
                              item.id,
                              { status: 'published', adminReviewNotes: '' },
                              'Listing approved and published.'
                            )
                          }
                          className="h-8 px-2.5 rounded-[4px] border border-[var(--success)]/40 text-xs font-semibold text-[var(--success)] hover:bg-[var(--success-soft)] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          Approve
                        </button>
                      )}

                      {item.status !== 'rejected' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            setRejectTarget(item);
                            setRejectNote(item.adminReviewNotes || '');
                          }}
                          className="h-8 px-2.5 rounded-[4px] border border-[var(--danger)]/30 text-xs font-medium text-[var(--danger)] hover:bg-[var(--danger-soft)] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          Reject
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void applyModeration(
                            item.id,
                            { featured: !item.featured },
                            item.featured ? 'Removed from featured.' : 'Marked as featured.'
                          )
                        }
                        aria-label={item.featured ? `Unfeature ${item.title}` : `Feature ${item.title}`}
                        className={`h-8 px-2.5 rounded-[4px] border text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                          item.featured
                            ? 'border-[var(--copper)] text-[var(--copper)] bg-[var(--copper-soft)]/50'
                            : 'border-[var(--stone)] text-[var(--ink-soft)] hover:border-[var(--ink)]'
                        }`}
                      >
                        <Star className="w-3.5 h-3.5" aria-hidden="true" />
                        {item.featured ? 'Featured' : 'Feature'}
                      </button>

                      {item.status !== 'sold' && item.listingType === 'sale' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void applyModeration(item.id, { status: 'sold' }, 'Marked as sold.')
                          }
                          className="h-8 px-2.5 rounded-[4px] border border-[var(--stone)] text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
                        >
                          Sold
                        </button>
                      )}

                      {item.status !== 'rented' && item.listingType === 'rent' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void applyModeration(item.id, { status: 'rented' }, 'Marked as rented.')
                          }
                          className="h-8 px-2.5 rounded-[4px] border border-[var(--stone)] text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
                        >
                          Rented
                        </button>
                      )}

                      <Link
                        to={`/properties/${item.id}`}
                        aria-label={`View ${item.title}`}
                        className="h-8 w-8 rounded-[4px] border border-[var(--stone)] inline-flex items-center justify-center text-[var(--ink-soft)] hover:text-[var(--ink)] hover:border-[var(--ink)]"
                      >
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>

                      <Link
                        to={`/my-listings/${item.id}/edit`}
                        aria-label={`Edit ${item.title}`}
                        className="h-8 w-8 rounded-[4px] border border-[var(--stone)] inline-flex items-center justify-center text-[var(--ink)] hover:border-[var(--ink)]"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setDeleteTarget(item)}
                        aria-label={`Delete ${item.title}`}
                        className="h-8 w-8 rounded-[4px] border border-[var(--danger)]/30 inline-flex items-center justify-center text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination
        currentPage={paginated.currentPage}
        totalPages={paginated.totalPages}
        onPageChange={setPage}
      />

      {/* Reject with Review Note Modal */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Reject listing with review note"
        size="sm"
      >
        <p className="text-sm text-[var(--muted)] mb-4">
          Explain clearly what the owner needs to update on{' '}
          <strong className="text-[var(--ink)]">{rejectTarget?.title}</strong>.
        </p>
        <Textarea
          label="Review note"
          required
          rows={4}
          value={rejectNote}
          onChange={(e) => setRejectNote(e.target.value)}
          placeholder="e.g. Please upload clear interior photographs and confirm exact carpet area."
        />
        <div className="mt-5 flex justify-end gap-2.5">
          <Button variant="secondary" onClick={() => setRejectTarget(null)}>
            Cancel
          </Button>
          <Button variant="danger" loading={busy} onClick={handleConfirmReject}>
            Reject listing
          </Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={busy}
        title="Delete listing permanently?"
        description={`Delete "${deleteTarget?.title}" from Cloud Firestore? This cannot be undone.`}
        confirmLabel="Delete listing"
      />
    </AdminLayout>
  );
}
