import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Building2,
  Calendar,
  Camera,
  Car,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit3,
  ExternalLink,
  Flag,
  Heart,
  Layers,
  Mail,
  MapPin,
  Maximize,
  Phone,
  Printer,
  Scale,
  Share2,
  Sofa,
  Star,
  X,
} from 'lucide-react';
import {
  submitContactMessage,
  submitEnquiry,
  subscribeListingById,
  subscribeListingReviews,
} from '../firebase/firestore';
import { getFriendlyFirestoreMessage } from '../firebase/errors';
import { useAuth } from '../context/AuthContext';
import { useCompare } from '../context/CompareContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useToast } from '../context/ToastContext';
import type { Listing, ListingReview } from '../types';
import { formatArea, formatExactCurrency, formatPrice } from '../utils/format';
import { getSimilarListings, slugify } from '../utils/listingLogic';
import { computeReviewStats } from '../utils/propertyDetails';
import { validateEnquiryForm, type ValidationErrors } from '../utils/validation';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { Button } from '../components/ui/Button';
import { Input, Textarea } from '../components/ui/FormFields';
import { FeaturedBadge, StatusBadge } from '../components/ui/Badge';
import { DetailPageSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { Gallery } from '../components/listings/Gallery';
import { ListingCard } from '../components/listings/ListingCard';
import { FlatVideoSection } from '../components/listings/FlatVideoSection';
import { FlatMoreDetailsSection } from '../components/listings/FlatMoreDetailsSection';
import { FlatReviewsSection } from '../components/listings/FlatReviewsSection';
import { ImageLightbox } from '../components/ui/ImageLightbox';
import { SafeImage } from '../components/ui/SafeImage';

export function PropertyDetailPage() {
  const { listingId = '' } = useParams();
  const navigate = useNavigate();
  const { user, profile, isAdmin, savedIds, toggleSaveFlat } = useAuth();
  const { toggleCompare, isInCompare } = useCompare();
  const { settings, publishedListings: allListings } = useSiteConfig();
  const { showToast } = useToast();

  const [listing, setListing] = useState<Listing | null>(null);
  const [reviews, setReviews] = useState<ListingReview[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [loading, setLoading] = useState(true);

  // Enquiry Form State
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [message, setMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [enquirySent, setEnquirySent] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.phone) setSenderPhone((prev) => prev || profile.phone || '');
  }, [profile?.phone]);

  // Report Listing Modal State
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Inaccurate price or specifications');
  const [reportDetails, setReportDetails] = useState('');
  const [reportEmail, setReportEmail] = useState('');
  const [reporting, setReporting] = useState(false);

  // Large description expand & description-photo lightbox
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [descLightboxIndex, setDescLightboxIndex] = useState<number | null>(null);

  useDocumentTitle(
    listing ? listing.title : 'Flat Details',
    listing ? `${listing.title} in ${listing.locality}, ${listing.city}.` : undefined,
    {
      image: listing?.coverImage || listing?.imageUrls[0] || settings.heroImageUrl,
      noIndex: !loading && !listing,
    }
  );

  // Reviews update live via onSnapshot; callback retained for child component interface
  const loadReviews = async () => {};

  useEffect(() => {
    setLoading(true);
    setEnquirySent(false);
    setSubmitError(null);

    const unsubListing = subscribeListingById(listingId, (found) => {
      setListing(found);
      setLoading(false);
    });

    return () => {
      unsubListing();
    };
  }, [listingId]);

  useEffect(() => {
    if (!listingId) {
      setReviews([]);
      setReviewsLoading(false);
      return;
    }
    setReviewsLoading(true);
    const unsubReviews = subscribeListingReviews(
      listingId,
      { viewerUid: user?.uid, isAdminUser: isAdmin },
      (list) => {
        setReviews(list);
        setReviewsLoading(false);
      }
    );
    return () => {
      unsubReviews();
    };
  }, [listingId, user?.uid, isAdmin]);

  useEffect(() => {
    if (listing) {
      setMessage(
        `Hello, I am interested in "${listing.title}" in ${listing.locality}. Could you please share availability for a viewing?`
      );
    }
  }, [listing]);

  const similarListings = useMemo(
    () => (listing ? getSimilarListings(listing, allListings, 3) : []),
    [listing, allListings]
  );

  const reviewStats = useMemo(
    () => computeReviewStats(reviews.filter((r) => r.status === 'published')),
    [reviews]
  );

  if (loading) return <DetailPageSkeleton />;

  if (!listing) {
    return (
      <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-16">
        <EmptyState
          icon={<Building2 className="w-6 h-6" aria-hidden="true" />}
          title="Listing not found"
          description="This flat may have been removed, archived, or is no longer published."
          action={
            <Link to="/properties">
              <Button variant="primary">Browse available flats</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const saved = savedIds.has(listing.id);
  const compared = isInCompare(listing.id);
  const citySlug = listing.citySlug || slugify(listing.city);
  const localitySlug = listing.localitySlug || slugify(listing.locality);

  const handleSave = async () => {
    if (!user) {
      showToast('Sign in to save flats to your shortlist.', 'info');
      navigate(`/login?returnTo=${encodeURIComponent(`/properties/${listing.id}`)}`);
      return;
    }
    try {
      const next = await toggleSaveFlat(listing.id);
      showToast(next ? 'Saved to your list.' : 'Removed from saved flats.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save flat.', 'error');
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast('Listing link copied to clipboard.', 'success');
    } catch {
      showToast('Copy the URL from your browser address bar to share.', 'info');
    }
  };

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const errors = validateEnquiryForm({ senderName, senderEmail, senderPhone, message });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    if (!user) {
      showToast('Please sign in to send an enquiry to the owner.', 'info');
      navigate(`/login?returnTo=${encodeURIComponent(`/properties/${listing.id}`)}`);
      return;
    }

    if (!user.emailVerified) {
      setSubmitError('Please verify your email address in your Dashboard before sending enquiries.');
      return;
    }

    setSubmitting(true);
    try {
      await submitEnquiry({
        listingId: listing.id,
        listingTitle: listing.title,
        ownerUid: listing.ownerUid,
        senderUid: user.uid,
        senderName,
        senderEmail,
        senderPhone,
        message,
      });
      setEnquirySent(true);
      showToast('Your enquiry was sent to the owner.', 'success');
    } catch (err) {
      setSubmitError(getFriendlyFirestoreMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reportDetails.trim().length < 10) {
      showToast('Please provide at least 10 characters explaining the issue.', 'error');
      return;
    }
    setReporting(true);
    try {
      await submitContactMessage({
        name: profile?.displayName || user?.displayName || 'Listing Reporter',
        email: reportEmail.trim() || 'reporter@rentmyflats.in',
        phone: profile?.phone || '',
        subject: `[Report Listing] ${listing.id}: ${reportReason}`,
        message: `Listing: ${listing.title} (${listing.id})\nReason: ${reportReason}\n\nDetails:\n${reportDetails.trim()}`,
        senderUid: user?.uid || '',
      });
      setReportOpen(false);
      setReportDetails('');
      showToast('Report submitted to administrators for review.', 'success');
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setReporting(false);
    }
  };

  const mapQuery = encodeURIComponent(
    listing.latitude && listing.longitude
      ? `${listing.latitude},${listing.longitude}`
      : `${listing.address}, ${listing.locality}, ${listing.city}, ${listing.state} ${listing.postalCode}`
  );

  const specs = [
    { icon: BedDouble, label: 'Bedrooms', value: listing.bedrooms === 0 ? 'Studio' : `${listing.bedrooms} BHK` },
    { icon: Bath, label: 'Bathrooms', value: String(listing.bathrooms) },
    { icon: Maximize, label: 'Floor area', value: formatArea(listing.area, listing.areaUnit) },
    { icon: Layers, label: 'Floor', value: `${listing.floorNumber} of ${listing.totalFloors}` },
    { icon: Sofa, label: 'Furnishing', value: listing.furnishing },
    { icon: Car, label: 'Parking', value: listing.parking || 'Available' },
    { icon: Building2, label: 'Property type', value: listing.propertyType },
    { icon: Calendar, label: 'Property age', value: listing.propertyAge || 'New' },
  ];

  return (
    <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-8 lg:py-12">
      {/* Breadcrumb */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 no-print">
        <div className="flex flex-wrap items-center gap-2 text-sm text-[var(--muted)]">
          <Link to="/properties" className="inline-flex items-center gap-1.5 hover:text-[var(--ink)]">
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Flats
          </Link>
          <span>/</span>
          <Link to={`/cities/${citySlug}`} className="hover:text-[var(--ink)]">
            {listing.city}
          </Link>
          <span>/</span>
          <Link to={`/areas/${citySlug}/${localitySlug}`} className="text-[var(--ink)] font-medium hover:text-[var(--accent)]">
            {listing.locality}
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(isAdmin || (user && listing.ownerUid === user.uid)) && (
            <Link to={`/my-listings/${listing.id}/edit`}>
              <Button variant="secondary" size="sm">
                <Edit3 className="w-4 h-4" aria-hidden="true" />
                Edit listing
              </Button>
            </Link>
          )}
          <Button variant="ghost" size="sm" onClick={() => window.print()}>
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Print specs</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={handleShare} aria-label="Copy listing link">
            <Share2 className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Share</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setReportOpen(true)}>
            <Flag className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Report</span>
          </Button>
        </div>
      </div>

      {/* Main 65/35 Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        <div className="lg:col-span-8 space-y-8">
          <Gallery
            images={listing.imageUrls.length > 0 ? listing.imageUrls : [listing.coverImage]}
            title={listing.title}
          />

          <div className="border-b border-[var(--stone)] pb-6">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              {listing.featured && <FeaturedBadge />}
              <StatusBadge status={listing.status} />
              <span className="text-xs font-medium text-[var(--muted)]">
                {listing.listingType === 'rent' ? 'Residential Lease' : 'Freehold Sale'}
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-[36px] font-medium text-[var(--ink)] leading-tight">
              {listing.title}
            </h1>

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-[var(--muted)]">
              <p className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[var(--accent)] shrink-0" aria-hidden="true" />
                <span>
                  {listing.locality}, {listing.city}, {listing.state}
                </span>
              </p>
              {reviewStats.totalCount > 0 && (
                <a
                  href="#reviews"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ink)] hover:text-[var(--accent)] tabular-nums"
                >
                  <Star
                    className="w-3.5 h-3.5 text-[#C88A1E] fill-[#C88A1E]"
                    aria-hidden="true"
                  />
                  <span>{reviewStats.averageRating.toFixed(1)}</span>
                  <span className="text-[var(--muted)] font-normal">
                    ({reviewStats.totalCount}{' '}
                    {reviewStats.totalCount === 1 ? 'review' : 'reviews'})
                  </span>
                </a>
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-baseline gap-3">
              <p className="text-3xl font-bold text-[var(--accent)] tabular-nums">
                {formatPrice(listing.price, listing.currency, listing.listingType)}
              </p>
              <span className="text-xs text-[var(--muted)] tabular-nums">
                ({formatExactCurrency(listing.price, listing.currency)})
              </span>
              {listing.negotiable && (
                <span className="text-xs font-medium text-[var(--muted)]">· Negotiable</span>
              )}
            </div>
          </div>

          <section aria-labelledby="specs-heading">
            <h2 id="specs-heading" className="font-display text-2xl font-medium text-[var(--ink)]">
              Specifications
            </h2>
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              {specs.map(({ icon: Icon, label, value }) => (
                <div
                  key={label}
                  className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-4"
                >
                  <Icon className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
                  <p className="mt-2 text-xs text-[var(--muted)]">{label}</p>
                  <p className="mt-0.5 text-sm font-semibold text-[var(--ink)] tabular-nums">
                    {value}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section aria-labelledby="about-flat-heading" className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h2 id="about-flat-heading" className="font-display text-2xl font-medium text-[var(--ink)]">
                About this residence
              </h2>
              {(isAdmin || (user && listing.ownerUid === user.uid)) && (
                <Link
                  to={`/my-listings/${listing.id}/edit?step=1`}
                  className="text-xs font-semibold text-[var(--accent)] hover:underline no-print"
                >
                  Edit description &amp; photos
                </Link>
              )}
            </div>

            {(() => {
              const paragraphs = listing.description
                .split(/\n{2,}/)
                .map((p) => p.trim())
                .filter(Boolean);
              const isLong = listing.description.length > 1600 && paragraphs.length > 3;
              const visibleParagraphs =
                isLong && !descriptionExpanded ? paragraphs.slice(0, 3) : paragraphs;

              return (
                <div className="max-w-[72ch] space-y-4 text-[15px] leading-[1.75] text-[var(--ink-soft)]">
                  {visibleParagraphs.map((para, idx) => {
                    const lines = para.split('\n');
                    const firstLine = lines[0] || '';
                    const looksLikeSubheading =
                      lines.length > 1 && firstLine.length <= 72 && firstLine.endsWith(':');
                    if (looksLikeSubheading) {
                      return (
                        <div key={idx} className="space-y-1.5">
                          <h3 className="text-base font-semibold text-[var(--ink)]">
                            {firstLine.replace(/:$/, '')}
                          </h3>
                          <p className="whitespace-pre-line">{lines.slice(1).join('\n')}</p>
                        </div>
                      );
                    }
                    return (
                      <p key={idx} className="whitespace-pre-line">
                        {para}
                      </p>
                    );
                  })}

                  {isLong && (
                    <button
                      type="button"
                      onClick={() => setDescriptionExpanded((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)] hover:underline cursor-pointer no-print"
                    >
                      {descriptionExpanded ? (
                        <>
                          Show less
                          <ChevronUp className="w-4 h-4" aria-hidden="true" />
                        </>
                      ) : (
                        <>
                          Read full description ({paragraphs.length - 3} more{' '}
                          {paragraphs.length - 3 === 1 ? 'section' : 'sections'})
                          <ChevronDown className="w-4 h-4" aria-hidden="true" />
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })()}

            {/* Description Showcase Pictures */}
            {listing.descriptionImages && listing.descriptionImages.length > 0 && (
              <div className="pt-2 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.07em] text-[var(--muted)] inline-flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
                  Residence highlights &amp; interior photos ({listing.descriptionImages.length})
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                  {listing.descriptionImages.map((src, idx) => (
                    <button
                      key={`${src}-${idx}`}
                      type="button"
                      onClick={() => setDescLightboxIndex(idx)}
                      aria-label={`View residence description photo ${idx + 1}`}
                      className="group relative aspect-[4/3] rounded-[4px] overflow-hidden border border-[var(--stone)] bg-[var(--stone)]/30 hover:border-[var(--accent)] cursor-pointer text-left"
                    >
                      <SafeImage
                        src={src}
                        alt={`${listing.title} interior detail ${idx + 1}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          {listing.amenities.length > 0 && (
            <section aria-labelledby="amenities-heading">
              <h2 id="amenities-heading" className="font-display text-2xl font-medium text-[var(--ink)]">
                Building &amp; flat amenities
              </h2>
              <ul className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                {listing.amenities.map((amenity) => (
                  <li
                    key={amenity}
                    className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-[4px] border border-[var(--stone)] bg-[var(--paper-elevated)] text-sm text-[var(--ink)]"
                  >
                    <Check className="w-4 h-4 text-[var(--accent)] shrink-0" aria-hidden="true" />
                    <span>{amenity}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="location-heading">
            <h2 id="location-heading" className="font-display text-2xl font-medium text-[var(--ink)]">
              Location &amp; neighbourhood
            </h2>
            <div className="mt-4 bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-[4px] bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[var(--ink)]">{listing.address}</p>
                  <p className="mt-0.5 text-sm text-[var(--muted)]">
                    {listing.locality}, {listing.city}, {listing.state} {listing.postalCode},{' '}
                    {listing.country}
                  </p>
                  {listing.latitude !== undefined && listing.longitude !== undefined && (
                    <p className="mt-1.5 text-xs font-mono-num text-[var(--muted)]">
                      {listing.latitude.toFixed(4)}° N, {listing.longitude.toFixed(4)}° E
                    </p>
                  )}
                </div>
              </div>
              {settings.features.mapsEnabled && (
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[4px] border border-[var(--stone)] hover:border-[var(--ink)] text-sm font-semibold text-[var(--ink)] whitespace-nowrap shrink-0 no-print"
                >
                  Open in Maps
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              )}
            </div>
          </section>

          {/* Sample Video Walkthrough */}
          <FlatVideoSection
            listing={listing}
            canEdit={Boolean(isAdmin || (user && listing.ownerUid === user.uid))}
          />

          {/* More Flat Details */}
          <FlatMoreDetailsSection listing={listing} />

          {/* Flat Reviews & Ratings */}
          <FlatReviewsSection
            listing={listing}
            reviews={reviews}
            loading={reviewsLoading}
            onReviewsChanged={loadReviews}
          />
        </div>

        {/* Right Column (35% Sticky Contact & Actions) */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
          <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-6 shadow-sm">
            <div className="pb-4 border-b border-[var(--stone)]">
              <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
                Listed by owner
              </p>
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <p className="text-base font-semibold text-[var(--ink)]">{listing.ownerName}</p>
                {listing.status === 'published' && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--success)]">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Verified
                  </span>
                )}
              </div>

              {listing.ownerContactVisible ? (
                <div className="mt-3 space-y-1.5 text-xs text-[var(--ink-soft)]">
                  {listing.ownerPhone && (
                    <p className="flex items-center gap-2 tabular-nums">
                      <Phone className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
                      {listing.ownerPhone}
                    </p>
                  )}
                  {listing.ownerEmail && (
                    <p className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
                      {listing.ownerEmail}
                    </p>
                  )}
                </div>
              ) : (
                <p className="mt-2 text-xs text-[var(--muted)]">
                  Direct contact details are kept private by owner preference. Send an enquiry
                  below and the owner will respond.
                </p>
              )}
            </div>

            <div className="mt-5 no-print">
              {enquirySent ? (
                <div className="py-6 text-center space-y-3" role="status">
                  <div className="w-11 h-11 mx-auto rounded-[4px] bg-[var(--success-soft)] text-[var(--success)] flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-xl font-medium text-[var(--ink)]">
                    Your enquiry was sent
                  </h3>
                  <p className="text-sm text-[var(--muted)] leading-relaxed">
                    The owner will be notified. You can track this enquiry anytime from your
                    Enquiries page.
                  </p>
                  <div className="pt-2">
                    <Link to="/enquiries">
                      <Button variant="secondary" size="sm">
                        View my enquiries
                      </Button>
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleEnquirySubmit} noValidate className="space-y-4">
                  <h3 className="text-sm font-semibold text-[var(--ink)]">Send an enquiry</h3>

                  {submitError && (
                    <div
                      role="alert"
                      className="p-3 rounded-[4px] border border-[var(--danger)]/30 bg-[var(--danger-soft)] text-xs text-[var(--danger)] leading-relaxed"
                    >
                      {submitError}
                    </div>
                  )}

                  <Input
                    label="Your name"
                    required
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    error={fieldErrors.senderName}
                    placeholder="Full name"
                  />

                  <Input
                    label="Email address"
                    type="email"
                    required
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    error={fieldErrors.senderEmail}
                    placeholder="you@example.com"
                  />

                  <Input
                    label="Phone number (optional)"
                    type="tel"
                    value={senderPhone}
                    onChange={(e) => setSenderPhone(e.target.value)}
                    error={fieldErrors.senderPhone}
                    placeholder="+91 98450 00000"
                  />

                  <Textarea
                    label="Message"
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    error={fieldErrors.message}
                  />

                  <Button type="submit" variant="accent" fullWidth loading={submitting}>
                    {user ? 'Send enquiry' : 'Sign in & send enquiry'}
                  </Button>
                </form>
              )}
            </div>
          </div>

          <div
            className={`grid gap-3 no-print ${
              settings.features.comparisonEnabled ? 'grid-cols-2' : 'grid-cols-1'
            }`}
          >
            <Button
              variant={saved ? 'accent' : 'secondary'}
              fullWidth
              onClick={handleSave}
              aria-pressed={saved}
            >
              <Heart className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
              {saved ? 'Saved' : 'Save flat'}
            </Button>
            {settings.features.comparisonEnabled && (
              <Button
                variant={compared ? 'primary' : 'secondary'}
                fullWidth
                onClick={() => {
                  const res = toggleCompare(listing);
                  if (res === 'added') showToast('Added to comparison tray.', 'info');
                  if (res === 'removed') showToast('Removed from comparison tray.', 'info');
                  if (res === 'full') showToast('Compare up to 4 flats at a time.', 'error');
                }}
                aria-pressed={compared}
              >
                <Scale className="w-4 h-4" aria-hidden="true" />
                {compared ? 'Comparing' : 'Compare'}
              </Button>
            )}
          </div>
        </aside>
      </div>

      {/* Similar Listings */}
      {similarListings.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[var(--stone)] no-print">
          <h2 className="font-display text-2xl sm:text-3xl font-medium text-[var(--ink)]">
            Similar flats you may consider
          </h2>
          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
            {similarListings.map((item) => (
              <ListingCard key={item.id} listing={item} />
            ))}
          </div>
        </section>
      )}

      {/* Report Listing Modal */}
      {reportOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0E1B2A]/60 flex items-center justify-center p-4"
          onClick={() => setReportOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-listing-title"
            className="w-full max-w-md bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--stone)]">
              <h2 id="report-listing-title" className="font-display text-xl font-medium text-[var(--ink)]">
                Report this listing
              </h2>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                aria-label="Close report dialog"
                className="w-9 h-9 inline-flex items-center justify-center rounded-[4px] text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleReportSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="report-reason" className="block text-xs font-semibold text-[var(--ink)] mb-1.5">
                  Reason
                </label>
                <select
                  id="report-reason"
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full h-10 px-3 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-sm text-[var(--ink)]"
                >
                  <option>Inaccurate price or specifications</option>
                  <option>Wrong city or locality mapping</option>
                  <option>Property already sold or rented</option>
                  <option>Suspected duplicate or spam listing</option>
                </select>
              </div>
              <Input
                label="Your email"
                type="email"
                required
                value={reportEmail}
                onChange={(e) => setReportEmail(e.target.value)}
                placeholder="you@example.com"
              />
              <Textarea
                label="Details"
                required
                rows={4}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Describe what needs administrator review…"
              />
              <div className="flex justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={() => setReportOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="danger" size="sm" loading={reporting}>
                  Submit report
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ImageLightbox
        images={listing.descriptionImages || []}
        index={descLightboxIndex}
        title={`${listing.title} — Description Photos`}
        onClose={() => setDescLightboxIndex(null)}
        onChangeIndex={setDescLightboxIndex}
      />
    </div>
  );
}
