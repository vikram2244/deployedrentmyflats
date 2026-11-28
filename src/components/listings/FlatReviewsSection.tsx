import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Camera,
  CheckCircle2,
  Edit3,
  MessageSquareText,
  ShieldCheck,
  Star,
  ThumbsDown,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import {
  adminUpdateReview,
  deleteListingReview,
  submitListingReview,
  updateOwnListingReview,
} from '../../firebase/firestore';
import { uploadReviewImage } from '../../firebase/storage';
import { getFriendlyFirestoreMessage } from '../../firebase/errors';
import { useAuth } from '../../context/AuthContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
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
  computeReviewStats,
  MAX_REVIEW_COMMENT_LENGTH,
  MAX_REVIEW_IMAGES,
  validateReviewForm,
} from '../../utils/propertyDetails';
import type { ValidationErrors } from '../../utils/validation';
import { Button } from '../ui/Button';
import { Input, Select, Textarea } from '../ui/FormFields';
import { ImageLightbox } from '../ui/ImageLightbox';
import { PhotoAttachmentInput } from '../ui/PhotoAttachmentInput';
import { SafeImage } from '../ui/SafeImage';

interface FlatReviewsSectionProps {
  listing: Listing;
  reviews: ListingReview[];
  loading: boolean;
  onReviewsChanged: () => Promise<void>;
}

function StarRow({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'md' }) {
  const cls = size === 'md' ? 'w-5 h-5' : 'w-4 h-4';
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`${cls} ${
            n <= Math.round(rating)
              ? 'text-[#C88A1E] fill-[#C88A1E]'
              : 'text-[var(--stone)]'
          }`}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

export function FlatReviewsSection({
  listing,
  reviews,
  loading,
  onReviewsChanged,
}: FlatReviewsSectionProps) {
  const { user, profile, isAdmin } = useAuth();
  const { settings } = useSiteConfig();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const publishedReviews = useMemo(
    () => reviews.filter((r) => r.status === 'published'),
    [reviews]
  );
  const stats = useMemo(() => computeReviewStats(publishedReviews), [publishedReviews]);

  const [formOpen, setFormOpen] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [editingAsAdmin, setEditingAsAdmin] = useState(false);
  const [authorName, setAuthorName] = useState('');
  const [authorRole, setAuthorRole] = useState<ReviewerRole>('Verified Visitor');
  const [rating, setRating] = useState<number>(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [pros, setPros] = useState('');
  const [cons, setCons] = useState('');
  const [stayDuration, setStayDuration] = useState('');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [verifiedVisit, setVerifiedVisit] = useState(false);
  const [reviewStatus, setReviewStatus] = useState<ReviewStatus>('published');
  const [adminReply, setAdminReply] = useState('');
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Lightbox viewer for attached review photos
  const [lightboxState, setLightboxState] = useState<{
    images: string[];
    index: number;
    title: string;
  } | null>(null);

  const openNewForm = () => {
    if (!user) {
      showToast('Sign in to write a review for this flat.', 'info');
      navigate(`/login?returnTo=${encodeURIComponent(`/properties/${listing.id}`)}`);
      return;
    }
    setEditingReviewId(null);
    setEditingAsAdmin(isAdmin);
    setAuthorName('');
    setAuthorRole('Verified Visitor');
    setRating(5);
    setTitle('');
    setComment('');
    setPros('');
    setCons('');
    setStayDuration('');
    setImageUrls([]);
    setVerifiedVisit(isAdmin);
    setReviewStatus('published');
    setAdminReply('');
    setFieldErrors({});
    setSubmitError(null);
    setFormOpen(true);
  };

  const openEditForm = (review: ListingReview) => {
    setEditingReviewId(review.id);
    setEditingAsAdmin(isAdmin);
    setAuthorName(review.authorName);
    setAuthorRole(review.authorRole);
    setRating(review.rating);
    setTitle(review.title);
    setComment(review.comment);
    setPros(review.pros);
    setCons(review.cons);
    setStayDuration(review.stayDuration);
    setImageUrls(review.imageUrls || []);
    setVerifiedVisit(review.verifiedVisit);
    setReviewStatus(review.status);
    setAdminReply(review.adminReply || '');
    setFieldErrors({});
    setSubmitError(null);
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const errors = validateReviewForm({
      authorName,
      authorRole,
      rating,
      title,
      comment,
      pros,
      cons,
      stayDuration,
      imageUrls,
    });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    if (!user) {
      navigate(`/login?returnTo=${encodeURIComponent(`/properties/${listing.id}`)}`);
      return;
    }
    if (!user.emailVerified) {
      setSubmitError('Please verify your email address in your Dashboard before posting reviews.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingReviewId) {
        if (isAdmin) {
          await adminUpdateReview(
            editingReviewId,
            {
              listingTitle: listing.title,
              authorName,
              authorRole,
              rating,
              title,
              comment,
              pros,
              cons,
              stayDuration,
              imageUrls,
              verifiedVisit,
              status: reviewStatus,
              adminReply,
            },
            { uid: user.uid, email: user.email || '' }
          );
          showToast('Review updated by administrator.', 'success');
        } else {
          await updateOwnListingReview(editingReviewId, {
            authorName,
            authorRole,
            rating,
            title,
            comment,
            pros,
            cons,
            stayDuration,
            imageUrls,
          });
          showToast('Your review was updated.', 'success');
        }
      } else {
        await submitListingReview({
          listingId: listing.id,
          listingTitle: listing.title,
          authorUid: user.uid,
          authorName,
          authorRole,
          rating,
          title,
          comment,
          pros,
          cons,
          stayDuration,
          imageUrls,
          verifiedVisit: isAdmin ? verifiedVisit : false,
          status: isAdmin ? reviewStatus : 'published',
          adminReply: isAdmin ? adminReply : '',
          isAdminUser: isAdmin,
        });
        showToast('Thank you! Your review has been published.', 'success');
      }
      setFormOpen(false);
      setEditingReviewId(null);
      await onReviewsChanged();
    } catch (err) {
      setSubmitError(getFriendlyFirestoreMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (reviewId: string) => {
    setDeletingId(reviewId);
    try {
      await deleteListingReview(reviewId);
      showToast('Review deleted.', 'info');
      await onReviewsChanged();
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section
      id="reviews"
      aria-labelledby="reviews-heading"
      className="pt-4 border-t border-[var(--stone)] space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
            Resident &amp; visitor feedback
          </p>
          <h2
            id="reviews-heading"
            className="mt-1 font-display text-2xl font-medium text-[var(--ink)]"
          >
            Flat reviews &amp; photos
          </h2>
        </div>

        <div className="flex items-center gap-2 no-print">
          {isAdmin && (
            <Link to="/admin/reviews">
              <Button variant="secondary" size="sm">
                Manage all reviews
              </Button>
            </Link>
          )}
          <Button variant="accent" size="sm" onClick={openNewForm}>
            <MessageSquareText className="w-4 h-4" aria-hidden="true" />
            Write a review
          </Button>
        </div>
      </div>

      {/* Rating Summary & Breakdown */}
      <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
        <div className="sm:col-span-4 sm:border-r sm:border-[var(--stone)] sm:pr-6">
          <div className="flex items-baseline gap-2.5">
            <span className="font-display text-4xl font-semibold text-[var(--ink)] tabular-nums">
              {stats.totalCount > 0 ? stats.averageRating.toFixed(1) : '—'}
            </span>
            <span className="text-xs text-[var(--muted)]">out of 5</span>
          </div>
          <div className="mt-2">
            <StarRow rating={stats.averageRating} size="md" />
          </div>
          <p className="mt-2.5 text-xs text-[var(--muted)] tabular-nums">
            {stats.totalCount === 0
              ? 'No reviews yet'
              : `${stats.totalCount} published ${stats.totalCount === 1 ? 'review' : 'reviews'}`}
            {stats.verifiedCount > 0 ? ` · ${stats.verifiedCount} verified visits` : ''}
          </p>
        </div>

        <div className="sm:col-span-8 space-y-2">
          {stats.distribution.map((row) => (
            <div key={row.stars} className="flex items-center gap-3 text-xs">
              <span className="w-12 text-[var(--ink-soft)] font-medium tabular-nums shrink-0">
                {row.stars} {row.stars === 1 ? 'star' : 'stars'}
              </span>
              <div className="flex-1 h-2 bg-[var(--stone)]/60 rounded-[2px] overflow-hidden">
                <div
                  className="h-full bg-[#C88A1E] transition-all duration-200"
                  style={{ width: `${row.percentage}%` }}
                />
              </div>
              <span className="w-8 text-right text-[var(--muted)] tabular-nums shrink-0">
                {row.count}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Write / Edit Review Form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-5 sm:p-6 space-y-4 no-print"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--stone)]">
            <h3 className="font-display text-xl font-medium text-[var(--ink)]">
              {editingReviewId
                ? editingAsAdmin
                  ? 'Edit review (Admin)'
                  : 'Edit your review'
                : 'Share your experience & photos'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                setEditingReviewId(null);
              }}
              className="text-xs font-semibold text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              Cancel
            </button>
          </div>

          {submitError && (
            <div
              role="alert"
              className="p-3 rounded-[4px] border border-[var(--danger)]/30 bg-[var(--danger-soft)] text-xs text-[var(--danger)]"
            >
              {submitError}
            </div>
          )}

          <div>
            <p className="text-sm font-medium text-[var(--ink)] mb-1.5">
              Overall rating <span className="text-[var(--danger)]">*</span>
            </p>
            <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Star rating">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={rating === n}
                  aria-label={`${n} ${n === 1 ? 'star' : 'stars'}`}
                  onClick={() => setRating(n)}
                  className={`h-10 px-3 rounded-[4px] border inline-flex items-center gap-1 text-xs font-semibold cursor-pointer transition-colors ${
                    rating >= n
                      ? 'border-[#C88A1E] bg-[#C88A1E]/10 text-[var(--ink)]'
                      : 'border-[var(--stone)] bg-[var(--paper)] text-[var(--muted)]'
                  }`}
                >
                  <Star
                    className={`w-4 h-4 ${
                      rating >= n ? 'text-[#C88A1E] fill-[#C88A1E]' : 'text-[var(--muted)]'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="tabular-nums">{n}</span>
                </button>
              ))}
            </div>
            {fieldErrors.rating && (
              <p className="mt-1 text-xs text-[var(--danger)]">{fieldErrors.rating}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Your name"
              required
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              error={fieldErrors.authorName}
              placeholder="Full name"
            />
            <Select
              label="Your relation to flat"
              value={authorRole}
              onChange={(e) => setAuthorRole(e.target.value as ReviewerRole)}
            >
              {REVIEWER_ROLE_OPTIONS.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </Select>
            <Input
              label="Stay / visit timeframe (optional)"
              value={stayDuration}
              onChange={(e) => setStayDuration(e.target.value)}
              error={fieldErrors.stayDuration}
              placeholder="e.g. Visited Oct 2026 / Stayed 1 year"
            />
          </div>

          <Input
            label="Review headline"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            error={fieldErrors.title}
            placeholder="Summarize your impression in one line"
          />

          <Textarea
            label="Detailed review"
            required
            rows={5}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            error={fieldErrors.comment}
            placeholder="Comment on ventilation, maintenance, water & power backup, society security, and commute…"
            helperText={`${comment.length.toLocaleString()} / ${MAX_REVIEW_COMMENT_LENGTH.toLocaleString()} characters (minimum 10)`}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Highlights / pros (optional)"
              value={pros}
              onChange={(e) => setPros(e.target.value)}
              error={fieldErrors.pros}
              placeholder="e.g. Bright living room, helpful security staff"
            />
            <Input
              label="Things to note / cons (optional)"
              value={cons}
              onChange={(e) => setCons(e.target.value)}
              error={fieldErrors.cons}
              placeholder="e.g. Peak-hour road traffic near main gate"
            />
          </div>

          {/* Review Pictures Attachment */}
          <div className="pt-3 border-t border-[var(--stone)]">
            <PhotoAttachmentInput
              label="Attach review pictures (optional)"
              helperText="Upload photos from your visit or stay (JPEG, PNG, WebP up to 5 MB) or paste an image URL. Up to 6 photos."
              value={imageUrls}
              maxPhotos={MAX_REVIEW_IMAGES}
              onChange={setImageUrls}
              onUploadFile={
                user
                  ? (file, onProgress) => uploadReviewImage(user.uid, listing.id, file, onProgress)
                  : undefined
              }
              quickPickUrls={isAdmin ? listing.imageUrls : []}
              error={fieldErrors.imageUrls}
              compact
            />
          </div>

          {/* Admin-only Moderation Controls inside Inline Form */}
          {isAdmin && (
            <div className="pt-3 border-t border-[var(--stone)] space-y-3 bg-[var(--paper)] p-4 rounded-[4px]">
              <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--accent)]">
                Administrator controls
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <Select
                  label="Visibility status"
                  value={reviewStatus}
                  onChange={(e) => setReviewStatus(e.target.value as ReviewStatus)}
                >
                  <option value="published">Published (visible publicly)</option>
                  <option value="pending">Pending review</option>
                  <option value="hidden">Hidden</option>
                </Select>
                <label className="flex items-center gap-2.5 text-sm text-[var(--ink)] cursor-pointer sm:pt-5">
                  <input
                    type="checkbox"
                    checked={verifiedVisit}
                    onChange={(e) => setVerifiedVisit(e.target.checked)}
                    className="w-4 h-4 accent-[var(--accent)]"
                  />
                  <span>Mark as verified visit / tenancy</span>
                </label>
              </div>
              <Textarea
                label="Official management reply (optional)"
                rows={2}
                value={adminReply}
                onChange={(e) => setAdminReply(e.target.value)}
                placeholder="Public management response displayed beneath this review…"
              />
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setFormOpen(false);
                setEditingReviewId(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" variant="accent" size="sm" loading={submitting}>
              {editingReviewId ? 'Save changes' : 'Publish review'}
            </Button>
          </div>
        </form>
      )}

      {/* Reviews List */}
      {loading ? (
        <div className="space-y-3">
          <div className="h-28 shimmer-stone rounded-[4px]" />
          <div className="h-28 shimmer-stone rounded-[4px]" />
        </div>
      ) : reviews.length === 0 ? (
        <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-8 text-center">
          <p className="text-sm font-semibold text-[var(--ink)]">
            No reviews yet for this residence
          </p>
          <p className="mt-1 text-xs text-[var(--muted)] max-w-md mx-auto leading-relaxed">
            Have you visited or lived in {listing.societyName || listing.title}? Share honest
            feedback and pictures to help future tenants and buyers.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => {
            const isOwn = Boolean(user && review.authorUid === user.uid);
            const canEditReview = isAdmin || (isOwn && review.status !== 'hidden');
            const canDelete = isOwn || isAdmin;
            const reviewPhotos = review.imageUrls || [];

            return (
              <article
                key={review.id}
                className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-5 space-y-3.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StarRow rating={review.rating} />
                      <h3 className="text-base font-semibold text-[var(--ink)]">{review.title}</h3>
                    </div>
                    <p className="mt-1 text-xs text-[var(--muted)] flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-semibold text-[var(--ink-soft)]">
                        {review.authorName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{review.authorRole}</span>
                      {review.stayDuration && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{review.stayDuration}</span>
                        </>
                      )}
                      {review.verifiedVisit && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-semibold text-[var(--success)]">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Verified visit
                          </span>
                        </>
                      )}
                      {review.status !== 'published' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[var(--danger)] uppercase tracking-[0.04em]">
                            {review.status}
                          </span>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-[var(--muted)] tabular-nums">
                      {formatDate(review.createdAt)}
                    </span>
                    {canEditReview && (
                      <button
                        type="button"
                        onClick={() => openEditForm(review)}
                        aria-label={`Edit review "${review.title}"`}
                        className="h-8 px-2 rounded-[4px] border border-[var(--stone)] text-xs text-[var(--ink-soft)] hover:text-[var(--ink)] hover:border-[var(--ink)] inline-flex items-center gap-1 cursor-pointer no-print"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        Edit
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        disabled={deletingId === review.id}
                        onClick={() => void handleDelete(review.id)}
                        aria-label={`Delete review "${review.title}"`}
                        className="h-8 px-2 rounded-[4px] border border-[var(--danger)]/30 text-xs text-[var(--danger)] hover:bg-[var(--danger-soft)] inline-flex items-center gap-1 cursor-pointer no-print"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Delete
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-sm text-[var(--ink-soft)] leading-relaxed whitespace-pre-line">
                  {review.comment}
                </p>

                {/* Review Photos Gallery */}
                {reviewPhotos.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)] inline-flex items-center gap-1">
                      <Camera className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
                      Reviewer photos ({reviewPhotos.length})
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      {reviewPhotos.map((src, idx) => (
                        <button
                          key={`${src}-${idx}`}
                          type="button"
                          onClick={() =>
                            setLightboxState({
                              images: reviewPhotos,
                              index: idx,
                              title: `${review.authorName} — ${review.title}`,
                            })
                          }
                          aria-label={`Enlarge review photo ${idx + 1} by ${review.authorName}`}
                          className="group relative w-24 h-20 sm:w-28 sm:h-22 rounded-[4px] overflow-hidden border border-[var(--stone)] hover:border-[var(--accent)] bg-[var(--stone)]/30 cursor-pointer"
                        >
                          <SafeImage
                            src={src}
                            alt={`Review photo ${idx + 1} by ${review.authorName}`}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {(review.pros || review.cons) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {review.pros && (
                      <div className="p-3 rounded-[4px] bg-[var(--paper)] border border-[var(--stone)] text-xs">
                        <p className="font-semibold text-[var(--success)] flex items-center gap-1.5">
                          <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
                          Highlights
                        </p>
                        <p className="mt-1 text-[var(--ink-soft)] leading-relaxed">{review.pros}</p>
                      </div>
                    )}
                    {review.cons && (
                      <div className="p-3 rounded-[4px] bg-[var(--paper)] border border-[var(--stone)] text-xs">
                        <p className="font-semibold text-[var(--muted)] flex items-center gap-1.5">
                          <ThumbsDown className="w-3.5 h-3.5" aria-hidden="true" />
                          Worth noting
                        </p>
                        <p className="mt-1 text-[var(--ink-soft)] leading-relaxed">{review.cons}</p>
                      </div>
                    )}
                  </div>
                )}

                {review.adminReply && (
                  <div className="p-3.5 rounded-[4px] bg-[var(--paper)] border border-[var(--stone)] text-xs space-y-1">
                    <p className="font-semibold text-[var(--ink)] flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
                      Response from {settings.siteName}
                    </p>
                    <p className="text-[var(--ink-soft)] leading-relaxed">{review.adminReply}</p>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <ImageLightbox
        images={lightboxState?.images || []}
        index={lightboxState ? lightboxState.index : null}
        title={lightboxState?.title}
        onClose={() => setLightboxState(null)}
        onChangeIndex={(nextIdx) =>
          setLightboxState((prev) => (prev ? { ...prev, index: nextIdx } : null))
        }
      />
    </section>
  );
}
