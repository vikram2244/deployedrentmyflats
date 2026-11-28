import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Crosshair,
  Film,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { auth } from '../firebase/config';
import { createListing, fetchListingById, updateListing } from '../firebase/firestore';
import { uploadDescriptionImage } from '../firebase/storage';
import { getFriendlyFirestoreMessage } from '../firebase/errors';
import { useAuth } from '../context/AuthContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useToast } from '../context/ToastContext';
import {
  AMENITY_OPTIONS,
  FACING_OPTIONS,
  FURNISHING_OPTIONS,
  PROPERTY_TYPE_OPTIONS,
  type AreaUnit,
  type CurrencyCode,
  type FacingDirection,
  type FurnishingStatus,
  type Listing,
  type ListingStatus,
  type ListingType,
  type ListingVideoItem,
  type PropertyType,
} from '../types';
import { ASSETS } from '../data/sampleListings';
import { slugify } from '../utils/listingLogic';
import {
  getListingVideos,
  MAX_DESCRIPTION_IMAGES,
  MAX_DESCRIPTION_LENGTH,
  MAX_LISTING_VIDEOS,
  parseLineList,
  parseVideoSource,
} from '../utils/propertyDetails';
import {
  validateListingStep,
  type ListingDraftInput,
  type ValidationErrors,
} from '../utils/validation';
import { formatArea, formatPrice } from '../utils/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { CityLocalitySelector } from '../components/location/CityLocalitySelector';
import { Button } from '../components/ui/Button';
import { Input, Select, Textarea } from '../components/ui/FormFields';
import { ImageUploader } from '../components/listings/ImageUploader';
import { PhotoAttachmentInput } from '../components/ui/PhotoAttachmentInput';
import { SafeImage } from '../components/ui/SafeImage';

const DRAFT_STORAGE_KEY = 'vtb-listing-wizard-draft';
const STEPS = [
  { id: 1, label: 'Basics' },
  { id: 2, label: 'Details' },
  { id: 3, label: 'Location' },
  { id: 4, label: 'Photos & Videos' },
  { id: 5, label: 'Price & Terms' },
  { id: 6, label: 'Review' },
] as const;

const SAMPLE_VIDEO_PRESETS = [
  { label: 'Living Room & Balcony Tour', url: ASSETS.tourVideo1, posterUrl: '/images/flat-2.jpg' },
  { label: 'Kitchen & Bedrooms Walkthrough', url: ASSETS.tourVideo2, posterUrl: '/images/flat-3.jpg' },
  { label: 'Society & Exterior Overview', url: ASSETS.tourVideo3, posterUrl: '/images/flat-4.jpg' },
];

const LOCAL_PHOTO_PRESETS = [
  '/images/flat-1.jpg',
  '/images/flat-2.jpg',
  '/images/flat-3.jpg',
  '/images/flat-4.jpg',
  '/images/flat-5.jpg',
  '/images/flat-6.jpg',
];

function createEmptyDraft(ownerName: string, ownerEmail: string, ownerPhone: string): ListingDraftInput {
  return {
    title: '',
    description: '',
    descriptionImages: [],
    price: 0,
    currency: 'INR',
    listingType: 'rent',
    negotiable: true,
    status: 'draft',
    propertyType: 'Apartment',
    bedrooms: 2,
    bathrooms: 2,
    area: 1250,
    areaUnit: 'sqft',
    floorNumber: 4,
    totalFloors: 10,
    furnishing: 'Semi-Furnished',
    parking: '1 Covered Bay',
    propertyAge: '2 years',
    amenities: ['Parking', 'Lift', 'Security'],
    address: '',
    locality: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    latitude: undefined,
    longitude: undefined,
    imageUrls: [],
    coverImage: '',
    videoUrl: '',
    videoTitle: '',
    videoPosterUrl: '',
    videos: [],
    securityDeposit: undefined,
    maintenanceFee: undefined,
    carpetArea: undefined,
    balconies: 1,
    facing: '',
    availableFrom: 'Immediate',
    preferredTenants: 'Families & Working Professionals',
    leaseTerm: '11 months renewable',
    waterSupply: '24x7 Corporation + Borewell',
    powerBackup: 'Full DG Backup',
    flooringType: 'Vitrified Tiles',
    societyName: '',
    reraId: '',
    gatedSecurity: true,
    petFriendly: false,
    nearbyLandmarks: [],
    houseRules: [],
    ownerName,
    ownerContactVisible: false,
    ownerPhone,
    ownerEmail,
  };
}

export function ListingFormPage() {
  const { listingId } = useParams();
  const [searchParams] = useSearchParams();
  const isEdit = Boolean(listingId);
  const navigate = useNavigate();
  const { user, profile, isAdmin } = useAuth();
  const { settings, cities, localities } = useSiteConfig();
  const { showToast } = useToast();

  useDocumentTitle(
    isEdit ? 'Edit Listing' : 'Create Flat Listing',
    `Submit or update a residential flat listing on ${settings.siteName}.`
  );

  const [manualLocationMode, setManualLocationMode] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);

  const requestedStep = Number(searchParams.get('step') || '1');
  const [step, setStep] = useState(
    Number.isInteger(requestedStep) && requestedStep >= 1 && requestedStep <= 6 ? requestedStep : 1
  );
  const [adminTargetStatus, setAdminTargetStatus] = useState<ListingStatus>('published');
  const [existingListing, setExistingListing] = useState<Listing | null>(null);
  const [loadingEdit, setLoadingEdit] = useState(isEdit);
  const [form, setForm] = useState<ListingDraftInput>(() => {
    if (!isEdit) {
      try {
        const saved = window.localStorage.getItem(DRAFT_STORAGE_KEY);
        if (saved) {
          const draft = JSON.parse(saved) as ListingDraftInput;
          return { ...draft, ownerName: '', ownerEmail: '' };
        }
      } catch {
        // ignore invalid saved draft
      }
    }
    return createEmptyDraft('', '', profile?.phone || '');
  });

  const [errors, setErrors] = useState<ValidationErrors>({});
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Optional Gemini description writer state
  const [geminiAvailable, setGeminiAvailable] = useState(false);
  const [aiHighlights, setAiHighlights] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState<string | null>(null);

  // Check if server-side Gemini is configured
  useEffect(() => {
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.geminiConfigured === 'boolean') {
          setGeminiAvailable(data.geminiConfigured);
        }
      })
      .catch(() => setGeminiAvailable(false));
  }, []);

  // Load existing listing when editing
  useEffect(() => {
    if (!isEdit || !listingId) return;
    setLoadingEdit(true);
    fetchListingById(listingId)
      .then((found) => {
        if (!found) {
          showToast('Listing not found.', 'error');
          navigate('/my-listings');
          return;
        }
        if (user && found.ownerUid !== user.uid && !isAdmin) {
          showToast('You can only edit listings you own.', 'error');
          navigate('/my-listings');
          return;
        }
        setExistingListing(found);
        setAdminTargetStatus(found.status || 'published');
        const hydratedVideos = getListingVideos(found);
        setForm({
          title: found.title,
          description: found.description,
          descriptionImages: found.descriptionImages || [],
          price: found.price,
          currency: found.currency,
          listingType: found.listingType,
          negotiable: found.negotiable,
          status: found.status,
          propertyType: found.propertyType,
          bedrooms: found.bedrooms,
          bathrooms: found.bathrooms,
          area: found.area,
          areaUnit: found.areaUnit,
          floorNumber: found.floorNumber,
          totalFloors: found.totalFloors,
          furnishing: found.furnishing,
          parking: found.parking,
          propertyAge: found.propertyAge,
          amenities: found.amenities,
          address: found.address,
          locality: found.locality,
          localityId: found.localityId,
          localitySlug: found.localitySlug,
          city: found.city,
          cityId: found.cityId,
          citySlug: found.citySlug,
          state: found.state,
          postalCode: found.postalCode,
          country: found.country,
          latitude: found.latitude,
          longitude: found.longitude,
          imageUrls: found.imageUrls,
          coverImage: found.coverImage,
          videoUrl: hydratedVideos[0]?.url || found.videoUrl || '',
          videoTitle: hydratedVideos[0]?.title || found.videoTitle || '',
          videoPosterUrl: hydratedVideos[0]?.posterUrl || found.videoPosterUrl || '',
          videos: hydratedVideos,
          securityDeposit: found.securityDeposit,
          maintenanceFee: found.maintenanceFee,
          carpetArea: found.carpetArea,
          balconies: found.balconies,
          facing: found.facing || '',
          availableFrom: found.availableFrom || '',
          preferredTenants: found.preferredTenants || '',
          leaseTerm: found.leaseTerm || '',
          waterSupply: found.waterSupply || '',
          powerBackup: found.powerBackup || '',
          flooringType: found.flooringType || '',
          societyName: found.societyName || '',
          reraId: found.reraId || '',
          gatedSecurity: found.gatedSecurity ?? true,
          petFriendly: found.petFriendly ?? false,
          nearbyLandmarks: found.nearbyLandmarks || [],
          houseRules: found.houseRules || [],
          ownerName: found.ownerName,
          ownerContactVisible: found.ownerContactVisible,
          ownerPhone: found.ownerPhone,
          ownerEmail: found.ownerEmail,
        });
      })
      .finally(() => setLoadingEdit(false));
  }, [isEdit, listingId, user, isAdmin, navigate, showToast]);

  // Persist wizard draft in localStorage for new listings
  useEffect(() => {
    if (!isEdit) {
      try {
        window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(form));
      } catch {
        // ignore storage quota errors
      }
    }
  }, [form, isEdit]);

  const updateField = <K extends keyof ListingDraftInput>(key: K, value: ListingDraftInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const toggleAmenity = (amenity: string) => {
    const exists = form.amenities.includes(amenity);
    updateField(
      'amenities',
      exists ? form.amenities.filter((a) => a !== amenity) : [...form.amenities, amenity]
    );
  };

  const syncVideos = (nextVideos: ListingVideoItem[]) => {
    setForm((prev) => ({
      ...prev,
      videos: nextVideos,
      videoUrl: nextVideos[0]?.url || '',
      videoTitle: nextVideos[0]?.title || '',
      videoPosterUrl: nextVideos[0]?.posterUrl || '',
    }));
    setErrors((prev) => {
      if (!prev.videos && !prev.videoUrl) return prev;
      const copy = { ...prev };
      delete copy.videos;
      delete copy.videoUrl;
      return copy;
    });
  };

  const addVideoItem = (preset?: { url: string; label: string; posterUrl?: string }) => {
    const current = form.videos || [];
    if (current.length >= MAX_LISTING_VIDEOS) {
      showToast(`Maximum ${MAX_LISTING_VIDEOS} walkthrough videos per listing.`, 'info');
      return;
    }
    if (preset && current.some((v) => v.url === preset.url)) {
      showToast('That sample video is already added to this listing.', 'info');
      return;
    }
    const nextItem: ListingVideoItem = {
      id: `vid-${Date.now()}-${current.length + 1}`,
      url: preset?.url || '',
      title: preset?.label || `Walkthrough Video ${current.length + 1}`,
      posterUrl: preset?.posterUrl || '',
    };
    syncVideos([...current, nextItem]);
  };

  const updateVideoItem = (index: number, patch: Partial<ListingVideoItem>) => {
    const current = [...(form.videos || [])];
    if (!current[index]) return;
    current[index] = { ...current[index], ...patch };
    syncVideos(current);
  };

  const moveVideoItem = (index: number, delta: -1 | 1) => {
    const current = [...(form.videos || [])];
    const target = index + delta;
    if (target < 0 || target >= current.length) return;
    const [moved] = current.splice(index, 1);
    current.splice(target, 0, moved);
    syncVideos(current);
  };

  const removeVideoItem = (index: number) => {
    const current = (form.videos || []).filter((_, i) => i !== index);
    syncVideos(current);
  };

  const handleNextStep = () => {
    const stepErrors = validateListingStep(step, form);
    setErrors(stepErrors);
    if (Object.keys(stepErrors).length > 0) return;
    setStep((prev) => Math.min(6, prev + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGenerateDescription = async () => {
    setAiMessage(null);
    setAiLoading(true);
    try {
      const idToken = await auth.currentUser?.getIdToken();
      if (!idToken) {
        setAiMessage('Sign in again to use the writing assistant.');
        return;
      }

      const response = await fetch('/api/ai/generate-description', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          title: form.title,
          propertyType: form.propertyType,
          listingType: form.listingType,
          bedrooms: form.bedrooms,
          bathrooms: form.bathrooms,
          area: form.area,
          areaUnit: form.areaUnit,
          floorNumber: form.floorNumber,
          totalFloors: form.totalFloors,
          furnishing: form.furnishing,
          parking: form.parking,
          locality: form.locality,
          city: form.city,
          amenities: form.amenities,
          highlights: aiHighlights,
          brandName: settings.siteName,
        }),
      });

      const data = (await response.json()) as { description?: string; error?: string };
      if (!response.ok || !data.description) {
        setAiMessage(data.error || 'Could not generate a suggestion right now.');
        return;
      }

      updateField('description', data.description);
      showToast('Draft description inserted. Review and edit before submitting.', 'success');
    } catch {
      setAiMessage('Unable to reach the writing assistant. You can continue writing manually.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (targetStatus: ListingStatus) => {
    setSubmitError(null);
    const allErrors = validateListingStep(6, form);
    setErrors(allErrors);
    if (Object.keys(allErrors).length > 0) {
      setSubmitError('Please review all steps — some required fields need attention.');
      return;
    }

    if (!user) return;
    if (!user.emailVerified) {
      setSubmitError('Please verify your email address in your Dashboard before saving listings.');
      return;
    }

    setSaving(true);
    try {
      // Optional server-side location validation when using configured city/locality catalog
      if (!manualLocationMode && form.citySlug && form.localitySlug) {
        const matchedCity = cities.find((c) => c.slug === form.citySlug);
        const matchedLoc = localities.find((l) => l.slug === form.localitySlug);
        if (matchedCity && matchedLoc) {
          const valRes = await fetch('/api/validate/location', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              citySlug: matchedCity.slug,
              localitySlug: matchedLoc.slug,
              localityCitySlug: matchedLoc.citySlug,
              cityEnabled: matchedCity.enabled,
              localityEnabled: matchedLoc.enabled,
            }),
          }).catch(() => null);
          if (valRes && !valRes.ok) {
            const payload = (await valRes.json().catch(() => ({}))) as { error?: string };
            setSubmitError(payload.error || 'Selected locality does not match the chosen city.');
            setSaving(false);
            return;
          }
        }
      }

      if (isEdit && existingListing) {
        await updateListing(existingListing.id, existingListing, form, targetStatus, isAdmin);
        showToast(
          targetStatus === 'published'
            ? 'Listing updated and published live in Firebase.'
            : targetStatus === 'pending_review'
              ? 'Listing updated and submitted for review.'
              : 'Draft changes saved.',
          'success'
        );
      } else {
        await createListing(form, user.uid, targetStatus, isAdmin);
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
        showToast(
          targetStatus === 'published'
            ? 'Flat published live in Firebase Firestore.'
            : targetStatus === 'pending_review'
              ? 'Flat submitted for editorial review.'
              : 'Draft listing saved.',
          'success'
        );
      }
      navigate(isAdmin ? '/admin/listings' : '/my-listings');
    } catch (err) {
      setSubmitError(getFriendlyFirestoreMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loadingEdit) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-12 space-y-4">
        <div className="h-8 w-64 shimmer-stone rounded-[2px]" />
        <div className="h-80 shimmer-stone rounded-[4px]" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-10 lg:py-14">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <Link
          to={isAdmin ? '/admin/listings' : '/my-listings'}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--muted)] hover:text-[var(--ink)]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          {isAdmin ? 'Back to admin listings' : 'Back to my listings'}
        </Link>
        <div className="flex items-center gap-3">
          {isAdmin && isEdit && (
            <Button
              type="button"
              variant="accent"
              size="sm"
              loading={saving}
              onClick={() => void handleSubmit(adminTargetStatus)}
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              Save changes
            </Button>
          )}
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted)] tabular-nums">
            Step {step} of 6
          </p>
        </div>
      </div>

      <h1 className="font-display text-3xl sm:text-4xl font-medium text-[var(--ink)]">
        {isEdit ? 'Edit flat listing' : 'List your flat'}
      </h1>
      <p className="mt-1.5 text-sm text-[var(--muted)]">
        {isAdmin
          ? 'Administrator mode: jump to any section, manage large descriptions, showcase pictures, and multiple walkthrough videos, and publish directly.'
          : isEdit
            ? 'Updated listings re-enter editorial review before appearing publicly.'
            : 'Your progress saves automatically on this device between steps.'}
      </p>

      {/* Progress Stepper */}
      <nav aria-label="Listing form steps" className="mt-6 mb-8">
        <div className="h-1.5 w-full bg-[var(--stone)] rounded-[2px] overflow-hidden">
          <div
            className="h-full bg-[var(--accent)] transition-all duration-200"
            style={{ width: `${(step / 6) * 100}%` }}
          />
        </div>
        <ol className="mt-3 grid grid-cols-3 sm:grid-cols-6 gap-2">
          {STEPS.map((s) => {
            const active = s.id === step;
            const canJump = isAdmin || isEdit || s.id < step;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (canJump) setStep(s.id);
                  }}
                  className={`w-full text-left text-xs font-medium py-1 transition-colors ${
                    active
                      ? 'text-[var(--accent)] font-semibold'
                      : canJump
                        ? 'text-[var(--ink)] cursor-pointer hover:text-[var(--accent)]'
                        : 'text-[var(--muted)]'
                  }`}
                >
                  <span className="tabular-nums">{s.id}.</span> {s.label}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Wizard Card */}
      <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-6 sm:p-8 space-y-6">
        {submitError && (
          <div
            role="alert"
            className="p-4 rounded-[4px] border border-[var(--danger)]/30 bg-[var(--danger-soft)] text-sm text-[var(--danger)]"
          >
            {submitError}
          </div>
        )}

        {/* STEP 1: BASICS */}
        {step === 1 && (
          <div className="space-y-5">
            <h2 className="font-display text-2xl font-medium text-[var(--ink)]">
              1. Listing basics
            </h2>

            <Input
              label="Listing headline"
              required
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              error={errors.title}
              placeholder="e.g. Sunlit 3 BHK Terrace Flat in Indiranagar"
              helperText="5 to 140 characters. Include bedroom count, flat style, and neighbourhood."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Listing purpose"
                required
                value={form.listingType}
                onChange={(e) => updateField('listingType', e.target.value as ListingType)}
              >
                <option value="sale">For Sale</option>
                <option value="rent">For Rent / Lease</option>
              </Select>

              <Select
                label="Property type"
                required
                value={form.propertyType}
                onChange={(e) => updateField('propertyType', e.target.value as PropertyType)}
              >
                {PROPERTY_TYPE_OPTIONS.map((pt) => (
                  <option key={pt} value={pt}>
                    {pt}
                  </option>
                ))}
              </Select>
            </div>

            {/* Optional Server-Side Gemini Writing Assistant */}
            {geminiAvailable && (
              <div className="p-4 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[var(--ink)] flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
                      Help me write a description
                    </p>
                    <p className="text-xs text-[var(--muted)]">
                      Optional drafting aid using only your flat’s specifications — never personal
                      data. You remain in full control of the final text.
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={aiLoading}
                    onClick={handleGenerateDescription}
                  >
                    Draft description
                  </Button>
                </div>
                <Input
                  label="Key highlights to mention (optional)"
                  value={aiHighlights}
                  onChange={(e) => setAiHighlights(e.target.value)}
                  placeholder="e.g. East-facing balcony, Italian marble flooring, quiet tree-lined lane"
                />
                {aiMessage && (
                  <p role="alert" className="text-xs text-[var(--danger)]">
                    {aiMessage}
                  </p>
                )}
              </div>
            )}

            <Textarea
              label="Detailed property description"
              required
              rows={10}
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              error={errors.description}
              placeholder={
                'Write a thorough multi-paragraph description covering layout, natural light, kitchen & interior finishes, society amenities, and neighbourhood connectivity.\n\nTip: Separate paragraphs with a blank line. A line ending with ":" (like "Interior Finishes:") automatically renders as a neat section heading.'
              }
              helperText={`${form.description.length.toLocaleString()} / ${MAX_DESCRIPTION_LENGTH.toLocaleString()} characters (minimum 20 — large multi-section descriptions supported)`}
            />

            <div className="pt-4 border-t border-[var(--stone)]">
              <PhotoAttachmentInput
                label="Description showcase pictures (optional)"
                helperText="Pictures attached here appear right inside the “About this residence” description section with click-to-zoom lightbox (up to 8 pictures)."
                value={form.descriptionImages || []}
                maxPhotos={MAX_DESCRIPTION_IMAGES}
                onChange={(urls) => updateField('descriptionImages', urls)}
                onUploadFile={
                  user
                    ? (file, onProgress) =>
                        uploadDescriptionImage(user.uid, listingId || 'draft', file, onProgress)
                    : undefined
                }
                quickPickUrls={
                  form.imageUrls.length > 0
                    ? Array.from(new Set([...form.imageUrls, ...LOCAL_PHOTO_PRESETS]))
                    : LOCAL_PHOTO_PRESETS
                }
                error={errors.descriptionImages}
              />
            </div>
          </div>
        )}

        {/* STEP 2: DETAILS */}
        {step === 2 && (
          <div className="space-y-5">
            <h2 className="font-display text-2xl font-medium text-[var(--ink)]">
              2. Flat specifications &amp; amenities
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <Input
                label="Bedrooms"
                type="number"
                min={0}
                max={20}
                required
                value={form.bedrooms}
                onChange={(e) => updateField('bedrooms', Number(e.target.value))}
                error={errors.bedrooms}
              />
              <Input
                label="Bathrooms"
                type="number"
                min={1}
                max={20}
                required
                value={form.bathrooms}
                onChange={(e) => updateField('bathrooms', Number(e.target.value))}
                error={errors.bathrooms}
              />
              <Input
                label="Area"
                type="number"
                min={100}
                max={100000}
                required
                value={form.area}
                onChange={(e) => updateField('area', Number(e.target.value))}
                error={errors.area}
              />
              <Select
                label="Area unit"
                value={form.areaUnit}
                onChange={(e) => updateField('areaUnit', e.target.value as AreaUnit)}
              >
                <option value="sqft">sqft</option>
                <option value="sqm">sqm</option>
              </Select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Floor number"
                type="number"
                min={0}
                max={200}
                required
                value={form.floorNumber}
                onChange={(e) => updateField('floorNumber', Number(e.target.value))}
                error={errors.floorNumber}
              />
              <Input
                label="Total floors in building"
                type="number"
                min={1}
                max={200}
                required
                value={form.totalFloors}
                onChange={(e) => updateField('totalFloors', Number(e.target.value))}
                error={errors.totalFloors}
              />
              <Select
                label="Furnishing status"
                value={form.furnishing}
                onChange={(e) => updateField('furnishing', e.target.value as FurnishingStatus)}
              >
                {FURNISHING_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </Select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Parking availability"
                value={form.parking}
                onChange={(e) => updateField('parking', e.target.value)}
                placeholder="e.g. 2 Covered Bays"
              />
              <Input
                label="Property age"
                value={form.propertyAge}
                onChange={(e) => updateField('propertyAge', e.target.value)}
                placeholder="e.g. 2 years / New construction"
              />
            </div>

            {/* Extended Building & Utility Specifications */}
            <div className="pt-4 border-t border-[var(--stone)] space-y-4">
              <h3 className="text-sm font-semibold text-[var(--ink)]">
                Extended flat &amp; society details (shown in “More flat details”)
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input
                  label="Society / project name"
                  value={form.societyName || ''}
                  onChange={(e) => updateField('societyName', e.target.value)}
                  placeholder="e.g. Prestige Lakeside Habitat"
                />
                <Input
                  label={`Carpet area (${form.areaUnit})`}
                  type="number"
                  min={0}
                  max={100000}
                  value={form.carpetArea ?? ''}
                  onChange={(e) =>
                    updateField('carpetArea', e.target.value === '' ? undefined : Number(e.target.value))
                  }
                  error={errors.carpetArea}
                  placeholder="e.g. 1080"
                />
                <Input
                  label="Balconies"
                  type="number"
                  min={0}
                  max={10}
                  value={form.balconies ?? ''}
                  onChange={(e) =>
                    updateField('balconies', e.target.value === '' ? undefined : Number(e.target.value))
                  }
                  error={errors.balconies}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Select
                  label="Entrance facing"
                  value={form.facing || ''}
                  onChange={(e) => updateField('facing', e.target.value as FacingDirection)}
                >
                  <option value="">Not specified</option>
                  {FACING_OPTIONS.map((dir) => (
                    <option key={dir} value={dir}>
                      {dir}
                    </option>
                  ))}
                </Select>
                <Input
                  label="Flooring type"
                  value={form.flooringType || ''}
                  onChange={(e) => updateField('flooringType', e.target.value)}
                  placeholder="e.g. Vitrified Tiles & Wooden Master"
                />
                <Input
                  label="RERA / registration ID"
                  value={form.reraId || ''}
                  onChange={(e) => updateField('reraId', e.target.value)}
                  placeholder="Optional registration code"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Water supply"
                  value={form.waterSupply || ''}
                  onChange={(e) => updateField('waterSupply', e.target.value)}
                  placeholder="e.g. 24x7 Cauvery + Borewell"
                />
                <Input
                  label="Power backup"
                  value={form.powerBackup || ''}
                  onChange={(e) => updateField('powerBackup', e.target.value)}
                  placeholder="e.g. 100% DG Power Backup"
                />
              </div>

              <div className="flex flex-wrap gap-6 pt-1">
                <label className="flex items-center gap-2.5 text-sm text-[var(--ink)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(form.gatedSecurity)}
                    onChange={(e) => updateField('gatedSecurity', e.target.checked)}
                    className="w-4 h-4 accent-[var(--accent)]"
                  />
                  <span>24×7 Gated Security</span>
                </label>
                <label className="flex items-center gap-2.5 text-sm text-[var(--ink)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(form.petFriendly)}
                    onChange={(e) => updateField('petFriendly', e.target.checked)}
                    className="w-4 h-4 accent-[var(--accent)]"
                  />
                  <span>Pet Friendly</span>
                </label>
              </div>
            </div>

            <div>
              <p className="text-sm font-medium text-[var(--ink)] mb-2.5">Amenities</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {AMENITY_OPTIONS.map((amenity) => {
                  const checked = form.amenities.includes(amenity);
                  return (
                    <label
                      key={amenity}
                      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-[4px] border text-sm cursor-pointer transition-colors ${
                        checked
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]/35 text-[var(--ink)] font-medium'
                          : 'border-[var(--stone)] bg-[var(--paper)] text-[var(--ink-soft)]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAmenity(amenity)}
                        className="w-4 h-4 accent-[var(--accent)]"
                      />
                      <span>{amenity}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: LOCATION */}
        {step === 3 && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-medium text-[var(--ink)]">
                3. Building address &amp; location
              </h2>
              <button
                type="button"
                onClick={() => setManualLocationMode((m) => !m)}
                className="text-xs font-semibold text-[var(--accent)] hover:underline self-start sm:self-auto cursor-pointer"
              >
                {manualLocationMode
                  ? 'Use configured City & Locality dropdowns'
                  : 'My city/area is not listed — enter manually'}
              </button>
            </div>

            {!manualLocationMode ? (
              <div className="space-y-2">
                <CityLocalitySelector
                  citySlug={form.citySlug || slugify(form.city)}
                  localitySlug={form.localitySlug || slugify(form.locality)}
                  allowAllCities={false}
                  allowAllLocalities={false}
                  cityLabel="City *"
                  localityLabel="Locality / Area *"
                  idPrefix="wizard-loc"
                  onChange={({ citySlug, localitySlug, city, locality }) => {
                    setForm((prev) => ({
                      ...prev,
                      citySlug,
                      cityId: city?.id || '',
                      city: city?.name || '',
                      state: city?.state || prev.state,
                      country: city?.country || prev.country || 'India',
                      localitySlug,
                      localityId: locality?.id || '',
                      locality: locality?.name || '',
                      postalCode: locality?.postalCodes[0] || prev.postalCode,
                    }));
                    setErrors((prev) => {
                      const next = { ...prev };
                      delete next.city;
                      delete next.locality;
                      return next;
                    });
                  }}
                />
                {(errors.city || errors.locality) && (
                  <p role="alert" className="text-xs text-[var(--danger)]">
                    {errors.city || errors.locality}
                  </p>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="City"
                  required
                  value={form.city}
                  onChange={(e) => {
                    updateField('city', e.target.value);
                    updateField('citySlug', slugify(e.target.value));
                    updateField('cityId', '');
                  }}
                  error={errors.city}
                  placeholder="e.g. Hyderabad"
                />
                <Input
                  label="Locality / neighbourhood"
                  required
                  value={form.locality}
                  onChange={(e) => {
                    updateField('locality', e.target.value);
                    updateField('localitySlug', slugify(e.target.value));
                    updateField('localityId', '');
                  }}
                  error={errors.locality}
                  placeholder="e.g. Jubilee Hills"
                />
              </div>
            )}

            <Input
              label="Street address / building name"
              required
              value={form.address}
              onChange={(e) => updateField('address', e.target.value)}
              error={errors.address}
              placeholder="e.g. Plot 48, Road No. 36, Jubilee Hills"
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="State / region"
                required
                value={form.state}
                onChange={(e) => updateField('state', e.target.value)}
                error={errors.state}
                placeholder="Telangana"
              />
              <Input
                label="Postal / PIN code"
                required
                value={form.postalCode}
                onChange={(e) => updateField('postalCode', e.target.value)}
                error={errors.postalCode}
                placeholder="500033"
              />
              <Input
                label="Country"
                required
                value={form.country}
                onChange={(e) => updateField('country', e.target.value)}
                error={errors.country}
                placeholder="India"
              />
            </div>

            <div className="pt-3 border-t border-[var(--stone)] space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <p className="text-xs text-[var(--muted)]">
                  Coordinates are optional. You may click below to fill approximate coordinates
                  from your device (never requested automatically).
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  loading={locatingGps}
                  onClick={() => {
                    if (!navigator.geolocation) {
                      showToast('Geolocation is not supported in this browser.', 'error');
                      return;
                    }
                    setLocatingGps(true);
                    navigator.geolocation.getCurrentPosition(
                      (pos) => {
                        updateField('latitude', Number(pos.coords.latitude.toFixed(6)));
                        updateField('longitude', Number(pos.coords.longitude.toFixed(6)));
                        showToast('Approximate coordinates filled. Verify before saving.', 'success');
                        setLocatingGps(false);
                      },
                      () => {
                        showToast('Location permission declined or unavailable.', 'info');
                        setLocatingGps(false);
                      },
                      { timeout: 8000 }
                    );
                  }}
                >
                  <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                  Use my location
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Latitude (optional)"
                  type="number"
                  step="any"
                  value={form.latitude ?? ''}
                  onChange={(e) =>
                    updateField('latitude', e.target.value === '' ? undefined : Number(e.target.value))
                  }
                  placeholder="12.9592"
                />
                <Input
                  label="Longitude (optional)"
                  type="number"
                  step="any"
                  value={form.longitude ?? ''}
                  onChange={(e) =>
                    updateField('longitude', e.target.value === '' ? undefined : Number(e.target.value))
                  }
                  placeholder="77.6974"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <Textarea
                  label="Nearby landmarks (one per line, optional)"
                  rows={4}
                  value={(form.nearbyLandmarks || []).join('\n')}
                  onChange={(e) => updateField('nearbyLandmarks', parseLineList(e.target.value, 12))}
                  placeholder={'ITPL Main Gate — 1.8 km\nHopefarm Metro Station — 2.1 km\nManipal Hospital — 2.6 km'}
                />
                <Textarea
                  label="House rules & handover notes (one per line, optional)"
                  rows={4}
                  value={(form.houseRules || []).join('\n')}
                  onChange={(e) => updateField('houseRules', parseLineList(e.target.value, 12))}
                  placeholder={'11-month agreement with standard renewal\nNo sub-letting without owner consent\nQuiet hours after 10:30 PM'}
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: PHOTOS & SAMPLE VIDEO */}
        {step === 4 && (
          <div className="space-y-6">
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-medium text-[var(--ink)]">
                4. Flat photographs &amp; sample video tour
              </h2>
              <p className="text-sm text-[var(--muted)]">
                Upload well-lit interior and balcony photos directly to Firebase Storage, reorder
                them, and choose your cover image.
              </p>
              <ImageUploader
                ownerUid={user?.uid || 'owner'}
                listingId={listingId || 'draft'}
                imageUrls={form.imageUrls}
                coverImage={form.coverImage}
                onChange={(urls, cover) => {
                  updateField('imageUrls', urls);
                  updateField('coverImage', cover);
                }}
                error={errors.imageUrls}
              />
            </div>

            <div className="pt-5 border-t border-[var(--stone)] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-[var(--ink)] flex items-center gap-2">
                    <Film className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
                    Walkthrough videos ({(form.videos || []).length} / {MAX_LISTING_VIDEOS})
                  </h3>
                  <p className="mt-0.5 text-xs text-[var(--muted)]">
                    Add 1 to {MAX_LISTING_VIDEOS} sample walkthrough videos (direct MP4/WebM,
                    Firebase Storage link, YouTube, or Vimeo). Visitors can switch between all
                    attached videos on the flat details page.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={(form.videos || []).length >= MAX_LISTING_VIDEOS}
                  onClick={() => addVideoItem()}
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  Add video
                </Button>
              </div>

              {/* Quick-Add Built-In Walkthrough Presets */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-[var(--muted)]">Quick-add sample tour:</span>
                {SAMPLE_VIDEO_PRESETS.map((preset) => {
                  const alreadyAdded = (form.videos || []).some((v) => v.url === preset.url);
                  return (
                    <button
                      key={preset.url}
                      type="button"
                      disabled={alreadyAdded || (form.videos || []).length >= MAX_LISTING_VIDEOS}
                      onClick={() => addVideoItem(preset)}
                      className={`h-8 px-3 rounded-[4px] border text-xs font-semibold transition-colors ${
                        alreadyAdded
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]/35 text-[var(--ink)] opacity-75 cursor-default'
                          : 'border-[var(--stone)] bg-[var(--paper)] text-[var(--ink-soft)] hover:border-[var(--ink)] cursor-pointer'
                      }`}
                    >
                      {alreadyAdded ? `Added: ${preset.label}` : `+ ${preset.label}`}
                    </button>
                  );
                })}
              </div>

              {(errors.videos || errors.videoUrl) && (
                <p role="alert" className="text-xs font-medium text-[var(--danger)]">
                  {errors.videos || errors.videoUrl}
                </p>
              )}

              {(form.videos || []).length === 0 ? (
                <div className="p-5 rounded-[4px] border border-dashed border-[var(--stone)] bg-[var(--paper)] text-center text-xs text-[var(--muted)]">
                  No walkthrough videos added yet. Click “Add video” or pick a sample tour above to
                  attach multiple room-by-room videos.
                </div>
              ) : (
                <div className="space-y-4">
                  {(form.videos || []).map((vid, idx) => {
                    const parsed = parseVideoSource(vid.url);
                    return (
                      <div
                        key={vid.id || `video-row-${idx}`}
                        className="p-4 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--stone)]">
                          <span className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--accent)] tabular-nums">
                            Video {idx + 1} of {(form.videos || []).length}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveVideoItem(idx, -1)}
                              aria-label={`Move video ${idx + 1} up`}
                              className="w-7 h-7 inline-flex items-center justify-center rounded-[4px] border border-[var(--stone)] text-[var(--ink)] disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === (form.videos || []).length - 1}
                              onClick={() => moveVideoItem(idx, 1)}
                              aria-label={`Move video ${idx + 1} down`}
                              className="w-7 h-7 inline-flex items-center justify-center rounded-[4px] border border-[var(--stone)] text-[var(--ink)] disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeVideoItem(idx)}
                              aria-label={`Remove video ${idx + 1}`}
                              className="w-7 h-7 inline-flex items-center justify-center rounded-[4px] border border-[var(--danger)]/30 text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <Input
                            label="Video URL"
                            required
                            value={vid.url}
                            onChange={(e) => updateVideoItem(idx, { url: e.target.value })}
                            placeholder="/videos/flat-tour-1.mp4 or https://youtube.com/watch?v=..."
                          />
                          <Input
                            label="Video caption / title"
                            value={vid.title}
                            onChange={(e) => updateVideoItem(idx, { title: e.target.value })}
                            placeholder="e.g. Living Room, Kitchen & Balcony Tour"
                          />
                        </div>

                        <Input
                          label="Poster thumbnail URL (optional — defaults to cover photo)"
                          value={vid.posterUrl || ''}
                          onChange={(e) => updateVideoItem(idx, { posterUrl: e.target.value })}
                          placeholder="e.g. /images/flat-2.jpg or https://..."
                        />

                        {parsed.kind === 'direct' && (
                          <div className="rounded-[4px] overflow-hidden border border-[var(--stone)] bg-[#0E1B2A] aspect-video max-w-md">
                            <video
                              key={parsed.src}
                              controls
                              playsInline
                              preload="metadata"
                              poster={vid.posterUrl || form.coverImage || undefined}
                              className="w-full h-full object-cover"
                            >
                              <source src={parsed.src} type="video/mp4" />
                            </video>
                          </div>
                        )}
                        {(parsed.kind === 'youtube' || parsed.kind === 'vimeo') && (
                          <div className="rounded-[4px] overflow-hidden border border-[var(--stone)] bg-[#0E1B2A] aspect-video max-w-md">
                            <iframe
                              key={parsed.embedUrl}
                              src={parsed.embedUrl}
                              title={vid.title || `Video walkthrough ${idx + 1}`}
                              className="w-full h-full border-0"
                              allowFullScreen
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 5: PRICE & CONTACT */}
        {step === 5 && (
          <div className="space-y-5">
            <h2 className="font-display text-2xl font-medium text-[var(--ink)]">
              5. Pricing &amp; contact visibility
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <Input
                  label={form.listingType === 'rent' ? 'Monthly rent' : 'Asking price'}
                  type="number"
                  min={1}
                  required
                  value={form.price || ''}
                  onChange={(e) => updateField('price', Number(e.target.value))}
                  error={errors.price}
                  placeholder={form.listingType === 'rent' ? '125000' : '25000000'}
                  helperText={
                    form.price > 0
                      ? `Displayed as ${formatPrice(form.price, form.currency, form.listingType)}`
                      : 'Enter full numeric value without commas'
                  }
                />
              </div>
              <Select
                label="Currency"
                value={form.currency}
                onChange={(e) => updateField('currency', e.target.value as CurrencyCode)}
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="GBP">GBP (£)</option>
                <option value="EUR">EUR (€)</option>
              </Select>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-[var(--ink)] cursor-pointer">
              <input
                type="checkbox"
                checked={form.negotiable}
                onChange={(e) => updateField('negotiable', e.target.checked)}
                className="w-4 h-4 accent-[var(--accent)]"
              />
              <span>Price is negotiable</span>
            </label>

            {/* Deposit, Maintenance & Occupancy Terms */}
            <div className="pt-4 border-t border-[var(--stone)] space-y-4">
              <h3 className="text-sm font-semibold text-[var(--ink)]">
                Deposit, maintenance &amp; occupancy terms (optional)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label={`Security deposit (${form.currency})`}
                  type="number"
                  min={0}
                  value={form.securityDeposit ?? ''}
                  onChange={(e) =>
                    updateField(
                      'securityDeposit',
                      e.target.value === '' ? undefined : Number(e.target.value)
                    )
                  }
                  error={errors.securityDeposit}
                  placeholder="e.g. 150000"
                />
                <Input
                  label={`Monthly maintenance (${form.currency})`}
                  type="number"
                  min={0}
                  value={form.maintenanceFee ?? ''}
                  onChange={(e) =>
                    updateField(
                      'maintenanceFee',
                      e.target.value === '' ? undefined : Number(e.target.value)
                    )
                  }
                  error={errors.maintenanceFee}
                  placeholder="e.g. 4200"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input
                  label="Available from"
                  value={form.availableFrom || ''}
                  onChange={(e) => updateField('availableFrom', e.target.value)}
                  placeholder="e.g. Immediate / 1st next month"
                />
                <Input
                  label="Lease / lock-in term"
                  value={form.leaseTerm || ''}
                  onChange={(e) => updateField('leaseTerm', e.target.value)}
                  placeholder="e.g. 11 months renewable"
                />
                <Input
                  label="Preferred tenants"
                  value={form.preferredTenants || ''}
                  onChange={(e) => updateField('preferredTenants', e.target.value)}
                  placeholder="e.g. Families & IT Professionals"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--stone)] space-y-4">
              <Input
                label="Owner display name"
                required
                value={form.ownerName}
                onChange={(e) => updateField('ownerName', e.target.value)}
                error={errors.ownerName}
              />

              <label className="flex items-start gap-2.5 text-sm text-[var(--ink)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.ownerContactVisible}
                  onChange={(e) => updateField('ownerContactVisible', e.target.checked)}
                  className="w-4 h-4 mt-0.5 accent-[var(--accent)]"
                />
                <span>
                  <strong>Publish my phone / email on this listing.</strong> Leave unchecked to keep
                  contact details private and receive enquiries securely through {settings.siteName}.
                </span>
              </label>

              {form.ownerContactVisible && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Public contact phone"
                    type="tel"
                    value={form.ownerPhone}
                    onChange={(e) => updateField('ownerPhone', e.target.value)}
                    error={errors.ownerPhone}
                    placeholder="+91 98450 00000"
                  />
                  <Input
                    label="Public contact email"
                    type="email"
                    value={form.ownerEmail}
                    onChange={(e) => updateField('ownerEmail', e.target.value)}
                    error={errors.ownerEmail}
                    placeholder="owner@example.com"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 6: REVIEW */}
        {step === 6 && (
          <div className="space-y-6">
            <h2 className="font-display text-2xl font-medium text-[var(--ink)]">
              6. Review &amp; {isAdmin ? 'publish' : 'submit'}
            </h2>
            <p className="text-sm text-[var(--muted)]">
              {isAdmin
                ? 'Confirm the preview below and choose the live Firebase status for this listing.'
                : 'Confirm your listing preview below. Submitting sends your flat to our editorial review queue before publication.'}
            </p>

            {/* Preview Card */}
            <div className="border border-[var(--stone)] rounded-[4px] overflow-hidden bg-[var(--paper)] grid grid-cols-1 md:grid-cols-12">
              <div className="md:col-span-5 aspect-[4/3] md:aspect-auto bg-[var(--stone)]/40">
                <SafeImage
                  src={form.coverImage || form.imageUrls[0] || ''}
                  alt={form.title || 'Flat cover preview'}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="md:col-span-7 p-5 space-y-2.5">
                <p className="text-xs font-medium text-[var(--muted)]">
                  {form.propertyType} · {form.listingType === 'rent' ? 'For Rent' : 'For Sale'}
                </p>
                <h3 className="font-display text-2xl font-medium text-[var(--ink)]">{form.title}</h3>
                <p className="text-sm text-[var(--muted)]">
                  {form.address}, {form.locality}, {form.city}
                </p>
                <p className="text-2xl font-bold text-[var(--accent)] tabular-nums">
                  {formatPrice(form.price, form.currency, form.listingType)}
                </p>
                <p className="text-xs font-medium text-[var(--ink-soft)] tabular-nums">
                  {form.bedrooms} bd · {form.bathrooms} ba · {formatArea(form.area, form.areaUnit)} ·{' '}
                  Floor {form.floorNumber}/{form.totalFloors} · {form.furnishing}
                </p>
                <p className="text-xs text-[var(--muted)] pt-2 border-t border-[var(--stone)] tabular-nums">
                  Media attached:{' '}
                  <strong className="text-[var(--ink)]">
                    {form.imageUrls.length} gallery photos · {(form.descriptionImages || []).length}{' '}
                    description photos · {(form.videos || []).length} walkthrough videos
                  </strong>
                </p>
                <p className="text-xs text-[var(--muted)]">
                  Contact display:{' '}
                  <strong className="text-[var(--ink)]">
                    {form.ownerContactVisible ? 'Public on listing' : 'Private (enquiries only)'}
                  </strong>
                </p>
              </div>
            </div>

            {isAdmin && (
              <div className="max-w-xs">
                <Select
                  label="Admin target status"
                  value={adminTargetStatus}
                  onChange={(e) => setAdminTargetStatus(e.target.value as ListingStatus)}
                >
                  <option value="published">Published (live immediately)</option>
                  <option value="draft">Draft</option>
                  <option value="pending_review">Pending review</option>
                  <option value="rented">Rented</option>
                  <option value="sold">Sold</option>
                  <option value="archived">Archived</option>
                </Select>
              </div>
            )}

            {Object.keys(errors).length > 0 && (
              <div className="p-4 rounded-[4px] border border-[var(--danger)]/30 bg-[var(--danger-soft)] text-xs text-[var(--danger)] space-y-1">
                <p className="font-semibold">Fix the following before submitting:</p>
                <ul className="list-disc pl-4 space-y-0.5">
                  {Object.entries(errors).map(([k, msg]) => (
                    <li key={k}>{msg}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Navigation Footer */}
        <div className="pt-5 border-t border-[var(--stone)] flex flex-wrap items-center justify-between gap-3">
          <div>
            {step > 1 && (
              <Button variant="secondary" onClick={() => setStep((s) => s - 1)} disabled={saving}>
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                Previous
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {step < 6 ? (
              <Button variant="primary" onClick={handleNextStep}>
                Continue
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            ) : (
              <>
                <Button
                  variant="secondary"
                  loading={saving}
                  onClick={() => void handleSubmit('draft')}
                >
                  Save as draft
                </Button>
                {isAdmin ? (
                  <Button
                    variant="accent"
                    loading={saving}
                    onClick={() => void handleSubmit(adminTargetStatus)}
                  >
                    <Check className="w-4 h-4" aria-hidden="true" />
                    {adminTargetStatus === 'published'
                      ? 'Save & publish live'
                      : `Save as ${adminTargetStatus.replace('_', ' ')}`}
                  </Button>
                ) : (
                  <Button
                    variant="accent"
                    loading={saving}
                    onClick={() => void handleSubmit('pending_review')}
                  >
                    <Check className="w-4 h-4" aria-hidden="true" />
                    Submit for review
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
