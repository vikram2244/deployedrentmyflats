import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Camera,
  Check,
  CheckCircle2,
  Edit3,
  EyeOff,
  Plus,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react';
import {
  adminCreateReview,
  adminDeleteReview,
  adminUpdateReview,
  subscribeAdminListings,
  subscribeAdminReviews,
} from '../../firebase/firestore';
import { uploadReviewImage } from '../../firebase/storage';
import { getFriendlyFirestoreMessage } from '../../firebase/errors';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  REVIEWER_ROLE_OPTIONS,
  type Listing,
  type ListingReview,
  type ReviewerRole,
  type ReviewStatus,
} from '../../types';
import { formatDate } from '../../utils/format';
import {
  MAX_REVIEW_COMMENT_LENGTH,
  MAX_REVIEW_IMAGES,
  validateReviewForm,
} from '../../utils/propertyDetails';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { AdminLayout } from './AdminLayout';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormFields';
import { ImageLightbox } from '../../components/ui/ImageLightbox';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { PhotoAttachmentInput } from '../../components/ui/PhotoAttachmentInput';
import { SafeImage } from '../../components/ui/SafeImage';
import { TableRowSkeleton } from '../../components/ui/Skeleton';

interface ReviewEditorState {
  id?: string;
  listingId: string;
  listingTitle: string;
  authorName: string;
  authorRole: ReviewerRole;
  rating: number;
  title: string;
  comment: string;
  pros: string;
  cons: string;
  stayDuration: string;
  imageUrls: string[];
  verifiedVisit: boolean;
  status: ReviewStatus;
  adminReply: string;
}

const EMPTY_EDITOR: ReviewEditorState = {
  listingId: '',
  listingTitle: '',
  authorName: '',
  authorRole: 'Tenant',
  rating: 5,
  title: '',
  comment: '',
  pros: '',
  cons: '',
  stayDuration: '',
  imageUrls: [],
  verifiedVisit: true,
  status: 'published',
  adminReply: '',
};

export function AdminReviewsPage() {
  useDocumentTitle(
    'Manage Flat Reviews — Admin',
    'Create, edit, approve, hide, verify, reply to, and delete flat reviews in Firebase Firestore.'
  );

  const { user } = useAuth();
  const { showToast } = useToast();

  const [reviews, setReviews] = useState<ListingReview[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [search, setSearch] = useState('');
  const [listingFilter, setListingFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ReviewStatus>('all');
  const [ratingFilter, setRatingFilter] = useState<'all' | '5' | '4' | '3' | '2' | '1'>('all');

  const [editorOpen, setEditorOpen] = useState(false);
  const [editor, setEditor] = useState<ReviewEditorState>(EMPTY_EDITOR);
  const [deleteTarget, setDeleteTarget] = useState<ListingReview | null>(null);
  const [lightboxState, setLightboxState] = useState<{
    images: string[];
    index: number;
    title: string;
  } | null>(null);

  useEffect(() => {
    setLoading(true);
    const unsubReviews = subscribeAdminReviews(
      (allReviews) => {
        setReviews(allReviews);
        setLoading(false);
      },
      (err) => {
        showToast(getFriendlyFirestoreMessage(err), 'error');
        setLoading(false);
      }
    );
    const unsubListings = subscribeAdminListings(
      (allListings) => setListings(allListings),
      (err) => showToast(getFriendlyFirestoreMessage(err), 'error')
    );
    return () => {
      unsubReviews();
      unsubListings();
    };
  }, [showToast]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reviews.filter((r) => {
      if (listingFilter !== 'all' && r.listingId !== listingFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (ratingFilter !== 'all' && String(r.rating) !== ratingFilter) return false;
      if (q) {
        const hay = `${r.title} ${r.comment} ${r.authorName} ${r.listingTitle} ${r.adminReply}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [reviews, search, listingFilter, statusFilter, ratingFilter]);

  const openCreateModal = () => {
    const firstListing = listings[0];
    setEditor({
      ...EMPTY_EDITOR,
      listingId: firstListing?.id || '',
      listingTitle: firstListing?.title || '',
    });
    setEditorOpen(true);
  };

  const openEditModal = (rev: ListingReview) => {
    setEditor({
      id: rev.id,
      listingId: rev.listingId,
      listingTitle: rev.listingTitle,
      authorName: rev.authorName,
      authorRole: rev.authorRole,
      rating: rev.rating,
      title: rev.title,
      comment: rev.comment,
      pros: rev.pros,
      cons: rev.cons,
      stayDuration: rev.stayDuration,
      imageUrls: rev.imageUrls || [],
      verifiedVisit: rev.verifiedVisit,
      status: rev.status,
      adminReply: rev.adminReply,
    });
    setEditorOpen(true);
  };

  const handleSaveEditor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!editor.listingId) {
      showToast('Select a flat listing for this review.', 'error');
      return;
    }

    const validationErrors = validateReviewForm({
      authorName: editor.authorName,
      authorRole: editor.authorRole,
      rating: editor.rating,
      title: editor.title,
      comment: editor.comment,
      pros: editor.pros,
      cons: editor.cons,
      stayDuration: editor.stayDuration,
      imageUrls: editor.imageUrls,
    });
    const firstErr = Object.values(validationErrors)[0];
    if (firstErr) {
      showToast(firstErr, 'error');
      return;
    }

    const actor = { uid: user.uid, email: user.email || '' };
    const matchedListing = listings.find((l) => l.id === editor.listingId);
    const resolvedTitle = matchedListing?.title || editor.listingTitle || 'Flat Listing';

    setBusy(true);
    try {
      if (editor.id) {
        await adminUpdateReview(
          editor.id,
          {
            listingTitle: resolvedTitle,
            authorName: editor.authorName,
            authorRole: editor.authorRole,
            rating: editor.rating,
            title: editor.title,
            comment: editor.comment,
            pros: editor.pros,
            cons: editor.cons,
            stayDuration: editor.stayDuration,
            imageUrls: editor.imageUrls,
            verifiedVisit: editor.verifiedVisit,
            status: editor.status,
            adminReply: editor.adminReply,
          },
          actor
        );
        showToast('Review updated in Cloud Firestore.', 'success');
      } else {
        await adminCreateReview(
          {
            listingId: editor.listingId,
            listingTitle: resolvedTitle,
            authorName: editor.authorName,
            authorRole: editor.authorRole,
            rating: editor.rating,
            title: editor.title,
            comment: editor.comment,
            pros: editor.pros,
            cons: editor.cons,
            stayDuration: editor.stayDuration,
            imageUrls: editor.imageUrls,
            verifiedVisit: editor.verifiedVisit,
            status: editor.status,
            adminReply: editor.adminReply,
          },
          actor
        );
        showToast('New review added to Cloud Firestore.', 'success');
      }
      setEditorOpen(false);
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleQuickPatch = async (
    rev: ListingReview,
    changes: Partial<{ status: ReviewStatus; verifiedVisit: boolean }>,
    msg: string
  ) => {
    setBusy(true);
    try {
      const actor = user ? { uid: user.uid, email: user.email || '' } : undefined;
      await adminUpdateReview(rev.id, changes, actor);
      setReviews((prev) =>
        prev.map((item) => (item.id === rev.id ? { ...item, ...changes } : item))
      );
      showToast(msg, 'success');
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      const actor = user ? { uid: user.uid, email: user.email || '' } : undefined;
      await adminDeleteReview(deleteTarget.id, actor);
      setReviews((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      showToast('Review permanently deleted from Firestore.', 'info');
      setDeleteTarget(null);
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminLayout
      title="Flat reviews management"
      subtitle="Full CRUD control over every tenant and visitor review across all flats, including verification and official replies."
      action={
        <Button
          variant="accent"
          size="sm"
          onClick={openCreateModal}
          disabled={listings.length === 0}
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Add review
        </Button>
      }
    >
      {/* Filters Toolbar */}
      <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <input
          aria-label="Search reviews"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search author, headline, flat title, reply…"
          className="md:col-span-4 min-h-[40px] px-3 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-sm text-[var(--ink)]"
        />

        <select
          aria-label="Filter by flat listing"
          value={listingFilter}
          onChange={(e) => setListingFilter(e.target.value)}
          className="md:col-span-4 min-h-[40px] px-3 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-sm text-[var(--ink)]"
        >
          <option value="all">All flats ({listings.length})</option>
          {listings.map((l) => (
            <option key={l.id} value={l.id}>
              {l.title}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | ReviewStatus)}
          className="md:col-span-2 min-h-[40px] px-3 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-sm text-[var(--ink)]"
        >
          <option value="all">All statuses</option>
          <option value="published">Published</option>
          <option value="pending">Pending</option>
          <option value="hidden">Hidden</option>
        </select>

        <select
          aria-label="Filter by rating"
          value={ratingFilter}
          onChange={(e) =>
            setRatingFilter(e.target.value as 'all' | '5' | '4' | '3' | '2' | '1')
          }
          className="md:col-span-2 min-h-[40px] px-3 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-sm text-[var(--ink)]"
        >
          <option value="all">All ratings</option>
          <option value="5">5 stars</option>
          <option value="4">4 stars</option>
          <option value="3">3 stars</option>
          <option value="2">2 stars</option>
          <option value="1">1 star</option>
        </select>
      </div>

      {/* Reviews Table */}
      <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[var(--stone)] text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
              <th className="px-4 py-3">Review &amp; flat</th>
              <th className="px-4 py-3">Rating</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--stone)]">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => <TableRowSkeleton key={i} cols={5} />)
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-sm text-[var(--muted)]">
                  No reviews in Firestore match these filters. Use “Add review” or initialize the
                  database in Admin → Settings.
                </td>
              </tr>
            ) : (
              filtered.map((rev) => (
                <tr key={rev.id} className="hover:bg-[var(--paper)]/60 align-top">
                  <td className="px-4 py-3.5 min-w-[280px] max-w-[440px]">
                    <p className="font-semibold text-[var(--ink)]">{rev.title}</p>
                    <p className="mt-0.5 text-xs text-[var(--muted)]">
                      {rev.authorName} · {rev.authorRole}
                      {rev.stayDuration ? ` · ${rev.stayDuration}` : ''}
                    </p>
                    <p className="mt-1 text-xs text-[var(--ink-soft)] line-clamp-2">
                      {rev.comment}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                      <Link
                        to={`/properties/${rev.listingId}`}
                        className="font-semibold text-[var(--accent)] hover:underline"
                      >
                        Flat: {rev.listingTitle}
                      </Link>
                      {rev.imageUrls && rev.imageUrls.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-[var(--ink-soft)] font-medium tabular-nums">
                          <Camera className="w-3 h-3 text-[var(--accent)]" aria-hidden="true" />
                          {rev.imageUrls.length} {rev.imageUrls.length === 1 ? 'photo' : 'photos'}
                        </span>
                      )}
                      {rev.adminReply && (
                        <span className="inline-flex items-center gap-1 text-[var(--ink-soft)] font-medium">
                          <ShieldCheck className="w-3 h-3 text-[var(--accent)]" aria-hidden="true" />
                          Replied
                        </span>
                      )}
                    </div>
                    {rev.imageUrls && rev.imageUrls.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {rev.imageUrls.slice(0, 4).map((src, idx) => (
                          <button
                            key={`${src}-${idx}`}
                            type="button"
                            onClick={() =>
                              setLightboxState({
                                images: rev.imageUrls || [],
                                index: idx,
                                title: `${rev.authorName} — ${rev.title}`,
                              })
                            }
                            aria-label={`Preview photo ${idx + 1} from ${rev.authorName}`}
                            className="w-11 h-9 rounded-[3px] overflow-hidden border border-[var(--stone)] hover:border-[var(--accent)] cursor-pointer"
                          >
                            <SafeImage src={src} alt="" className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                    )}
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 font-semibold text-[var(--ink)] tabular-nums">
                      <Star
                        className="w-4 h-4 text-[#C88A1E] fill-[#C88A1E]"
                        aria-hidden="true"
                      />
                      {rev.rating}.0
                    </span>
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <div className="space-y-1">
                      <span
                        className={`block text-xs font-semibold uppercase tracking-[0.05em] ${
                          rev.status === 'published'
                            ? 'text-[var(--success)]'
                            : rev.status === 'hidden'
                              ? 'text-[var(--danger)]'
                              : 'text-[var(--copper)]'
                        }`}
                      >
                        {rev.status}
                      </span>
                      {rev.verifiedVisit && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--success)]">
                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                          Verified visit
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="px-4 py-3.5 text-xs text-[var(--muted)] tabular-nums whitespace-nowrap">
                    {formatDate(rev.createdAt)}
                  </td>

                  <td className="px-4 py-3.5">
                    <div className="flex items-center justify-end gap-1.5 flex-wrap">
                      {rev.status !== 'published' ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void handleQuickPatch(
                              rev,
                              { status: 'published' },
                              'Review published.'
                            )
                          }
                          className="h-8 px-2.5 rounded-[4px] border border-[var(--success)]/40 text-xs font-semibold text-[var(--success)] hover:bg-[var(--success-soft)] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          Publish
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void handleQuickPatch(rev, { status: 'hidden' }, 'Review hidden.')
                          }
                          className="h-8 px-2.5 rounded-[4px] border border-[var(--stone)] text-xs font-medium text-[var(--ink-soft)] hover:border-[var(--ink)] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                          Hide
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void handleQuickPatch(
                            rev,
                            { verifiedVisit: !rev.verifiedVisit },
                            rev.verifiedVisit
                              ? 'Removed verified visit mark.'
                              : 'Marked as verified visit.'
                          )
                        }
                        className={`h-8 px-2.5 rounded-[4px] border text-xs font-medium cursor-pointer ${
                          rev.verifiedVisit
                            ? 'border-[var(--success)]/40 text-[var(--success)]'
                            : 'border-[var(--stone)] text-[var(--ink-soft)] hover:border-[var(--ink)]'
                        }`}
                      >
                        {rev.verifiedVisit ? 'Verified' : 'Verify'}
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => openEditModal(rev)}
                        aria-label={`Edit review ${rev.title}`}
                        className="h-8 px-2.5 rounded-[4px] border border-[var(--stone)] text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        Edit / Reply
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setDeleteTarget(rev)}
                        aria-label={`Delete review ${rev.title}`}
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

      {/* Create / Edit Review Modal */}
      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editor.id ? 'Edit review & management reply' : 'Add review to flat'}
        size="lg"
      >
        <form onSubmit={handleSaveEditor} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Flat listing"
              required
              disabled={Boolean(editor.id)}
              value={editor.listingId}
              onChange={(e) => {
                const selected = listings.find((l) => l.id === e.target.value);
                setEditor((prev) => ({
                  ...prev,
                  listingId: e.target.value,
                  listingTitle: selected?.title || '',
                }));
              }}
            >
              <option value="">Select flat…</option>
              {listings.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title} ({l.locality})
                </option>
              ))}
            </Select>

            <Select
              label="Moderation status"
              value={editor.status}
              onChange={(e) =>
                setEditor((prev) => ({ ...prev, status: e.target.value as ReviewStatus }))
              }
            >
              <option value="published">Published (visible publicly)</option>
              <option value="pending">Pending review</option>
              <option value="hidden">Hidden</option>
            </Select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Reviewer name"
              required
              value={editor.authorName}
              onChange={(e) => setEditor((prev) => ({ ...prev, authorName: e.target.value }))}
            />
            <Select
              label="Reviewer role"
              value={editor.authorRole}
              onChange={(e) =>
                setEditor((prev) => ({ ...prev, authorRole: e.target.value as ReviewerRole }))
              }
            >
              {REVIEWER_ROLE_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </Select>
            <Select
              label="Star rating"
              value={String(editor.rating)}
              onChange={(e) => setEditor((prev) => ({ ...prev, rating: Number(e.target.value) }))}
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'Star' : 'Stars'}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Headline"
              required
              value={editor.title}
              onChange={(e) => setEditor((prev) => ({ ...prev, title: e.target.value }))}
            />
            <Input
              label="Stay / visit timeframe"
              value={editor.stayDuration}
              onChange={(e) => setEditor((prev) => ({ ...prev, stayDuration: e.target.value }))}
              placeholder="e.g. Stayed 18 months / Visited Oct 2026"
            />
          </div>

          <Textarea
            label="Review comment"
            required
            rows={4}
            value={editor.comment}
            onChange={(e) => setEditor((prev) => ({ ...prev, comment: e.target.value }))}
            helperText={`${editor.comment.length.toLocaleString()} / ${MAX_REVIEW_COMMENT_LENGTH.toLocaleString()} characters`}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Highlights / pros"
              value={editor.pros}
              onChange={(e) => setEditor((prev) => ({ ...prev, pros: e.target.value }))}
            />
            <Input
              label="Worth noting / cons"
              value={editor.cons}
              onChange={(e) => setEditor((prev) => ({ ...prev, cons: e.target.value }))}
            />
          </div>

          <div className="pt-2 border-t border-[var(--stone)]">
            <PhotoAttachmentInput
              label="Review pictures (optional)"
              helperText="Upload photos, paste https:// or /images/... URLs, or quick-pick from the flat's photos (up to 6)."
              value={editor.imageUrls}
              maxPhotos={MAX_REVIEW_IMAGES}
              onChange={(urls) => setEditor((prev) => ({ ...prev, imageUrls: urls }))}
              onUploadFile={
                user
                  ? (file, onProgress) =>
                      uploadReviewImage(user.uid, editor.listingId || 'admin', file, onProgress)
                  : undefined
              }
              quickPickUrls={
                listings.find((l) => l.id === editor.listingId)?.imageUrls || [
                  '/images/flat-1.jpg',
                  '/images/flat-2.jpg',
                  '/images/flat-3.jpg',
                  '/images/flat-4.jpg',
                ]
              }
              compact
            />
          </div>

          <Textarea
            label="Official management reply (optional)"
            rows={2}
            value={editor.adminReply}
            onChange={(e) => setEditor((prev) => ({ ...prev, adminReply: e.target.value }))}
            placeholder="Public reply shown beneath the review on the flat details page…"
          />

          <label className="flex items-center gap-2.5 text-sm text-[var(--ink)] cursor-pointer">
            <input
              type="checkbox"
              checked={editor.verifiedVisit}
              onChange={(e) =>
                setEditor((prev) => ({ ...prev, verifiedVisit: e.target.checked }))
              }
              className="w-4 h-4 accent-[var(--accent)]"
            />
            <span>Mark as verified property visit / tenancy</span>
          </label>

          <div className="pt-3 border-t border-[var(--stone)] flex justify-end gap-2.5">
            <Button type="button" variant="secondary" onClick={() => setEditorOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="accent" loading={busy}>
              {editor.id ? 'Save changes' : 'Create review'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={busy}
        title="Delete review permanently?"
        description={`Delete "${deleteTarget?.title}" by ${deleteTarget?.authorName} from Cloud Firestore?`}
        confirmLabel="Delete review"
      />

      <ImageLightbox
        images={lightboxState?.images || []}
        index={lightboxState ? lightboxState.index : null}
        title={lightboxState?.title}
        onClose={() => setLightboxState(null)}
        onChangeIndex={(nextIdx) =>
          setLightboxState((prev) => (prev ? { ...prev, index: nextIdx } : null))
        }
      />
    </AdminLayout>
  );
}
