import React, { useEffect, useState } from 'react';
import { Database, Eye, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { BRAND_PRESETS, DEFAULT_SITE_SETTINGS } from '../../data/defaultSiteData';
import {
  adminFetchAllListings,
  adminInitializeFullDatabase,
  adminSeedInitialListingsAndReviews,
  fetchSiteSettings,
  saveSiteSettings,
} from '../../firebase/firestore';
import { getFriendlyFirestoreMessage } from '../../firebase/errors';
import { useAuth } from '../../context/AuthContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';
import type { BrandPresetKey, CurrencyCode, Listing, SiteSettings } from '../../types';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { AdminLayout } from './AdminLayout';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormFields';

export function AdminSettingsPage() {
  useDocumentTitle(
    'Brand & Site Settings — Admin',
    'Configure active brand, business scope, hero, contact info, SEO defaults, and live preview.'
  );

  const { user } = useAuth();
  const { cities, refreshSiteConfig, previewActive, setPreviewSettings, clearPreview } =
    useSiteConfig();
  const { showToast } = useToast();

  const [draft, setDraft] = useState<Omit<SiteSettings, 'updatedAt'>>(() => {
    const { updatedAt: _u, ...rest } = DEFAULT_SITE_SETTINGS;
    return rest;
  });
  const [publishedListings, setPublishedListings] = useState<Listing[]>([]);
  const [saving, setSaving] = useState(false);
  const [seedingListings, setSeedingListings] = useState(false);
  const [seedingCms, setSeedingCms] = useState(false);

  const loadData = async () => {
    const [siteRes, allListings] = await Promise.all([
      fetchSiteSettings(),
      adminFetchAllListings().catch(() => []),
    ]);
    const { updatedAt: _u, ...rest } = siteRes.settings;
    setDraft(rest);
    setPublishedListings(allListings.filter((l) => l.status === 'published'));
  };

  useEffect(() => {
    void loadData();
  }, []);

  const applyBrandPreset = (presetKey: BrandPresetKey) => {
    if (presetKey === 'custom') {
      setDraft((prev) => ({ ...prev, activeBrandPreset: 'custom' }));
      return;
    }
    const preset = BRAND_PRESETS[presetKey];
    setDraft((prev) => ({
      ...prev,
      ...preset,
      activeBrandPreset: presetKey,
      features: {
        ...prev.features,
        ...(preset.features || {}),
      },
    }));
    showToast(`Applied ${preset.siteName} preset to draft. Click Save or Preview.`, 'info');
  };

  const toggleFeature = (key: keyof SiteSettings['features']) => {
    setDraft((prev) => ({
      ...prev,
      features: {
        ...prev.features,
        [key]: !prev.features[key],
      },
    }));
  };

  const toggleFeaturedId = (id: string) => {
    setDraft((prev) => {
      const exists = prev.featuredListingIds.includes(id);
      return {
        ...prev,
        featuredListingIds: exists
          ? prev.featuredListingIds.filter((x) => x !== id)
          : [...prev.featuredListingIds, id].slice(0, 12),
      };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSiteSettings(
        draft,
        user ? { uid: user.uid, email: user.email || '' } : undefined
      );
      clearPreview();
      await refreshSiteConfig(true);
      showToast('Site settings saved to Firestore and live across the website.', 'success');
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePreview = () => {
    setPreviewSettings({ ...draft, updatedAt: new Date().toISOString() });
    showToast('Live preview enabled! Navigate to Home or About to inspect changes before saving.', 'info');
  };

  const handlePopulateFlatsAndReviews = async () => {
    if (!user) return;
    setSeedingListings(true);
    try {
      const res = await adminSeedInitialListingsAndReviews(user.uid, user.email || '');
      showToast(
        `Saved ${res.listings} flats (with walkthrough videos & extended specs) and ${res.reviews} reviews directly into Cloud Firestore.`,
        'success'
      );
      await loadData();
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setSeedingListings(false);
    }
  };

  const handleInitializeFullDb = async () => {
    if (!user) return;
    setSeedingCms(true);
    try {
      const res = await adminInitializeFullDatabase({ uid: user.uid, email: user.email || '' });
      await refreshSiteConfig(true);
      await loadData();
      showToast(
        `Full Firebase database initialized: ${res.listings} flats, ${res.reviews} reviews, ${res.cities} cities, ${res.localities} localities, CMS pages, and forms.`,
        'success'
      );
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setSeedingCms(false);
    }
  };

  return (
    <AdminLayout
      title="Brand, business scope & site settings"
      subtitle="Canonical brand configuration stored in siteSettings/public. Changes update header, footer, auth screens, page titles, and printable forms consistently."
      action={
        <div className="flex flex-wrap gap-2">
          {previewActive && (
            <Button variant="ghost" size="sm" onClick={clearPreview}>
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Exit preview
            </Button>
          )}
          <Button variant="secondary" size="sm" onClick={handlePreview}>
            <Eye className="w-4 h-4" aria-hidden="true" />
            Live preview
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSave} className="space-y-6">
        {/* 1. Canonical Brand & Visual Identity */}
        <section className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-[var(--ink)]">
              1. Active brand &amp; visual identity
            </h2>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              Choose Rent My Flats (default), switch cleanly to VTB Buildings as an alternate
              brand preset, or configure a custom brand—never mixing brands accidentally.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { key: 'rent_my_flats' as const, label: 'Rent My Flats (Default)', sub: 'Rental Flats & Property Management' },
              { key: 'vtb_buildings' as const, label: 'VTB Buildings', sub: 'Alternate Sales & Rentals Preset' },
              { key: 'custom' as const, label: 'Custom Brand', sub: 'Edit all fields manually' },
            ].map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => applyBrandPreset(p.key)}
                className={`p-3.5 rounded-[4px] border text-left transition-colors cursor-pointer ${
                  draft.activeBrandPreset === p.key
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]/35'
                    : 'border-[var(--stone)] bg-[var(--paper)] hover:border-[var(--ink)]'
                }`}
              >
                <p className="text-sm font-semibold text-[var(--ink)]">{p.label}</p>
                <p className="text-xs text-[var(--muted)] mt-0.5">{p.sub}</p>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Brand name"
              required
              value={draft.siteName}
              onChange={(e) => setDraft({ ...draft, siteName: e.target.value })}
            />
            <Input
              label="Short monogram"
              required
              value={draft.shortName}
              onChange={(e) => setDraft({ ...draft, shortName: e.target.value })}
              placeholder="RMF"
            />
            <Select
              label="Default currency"
              value={draft.currency}
              onChange={(e) => setDraft({ ...draft, currency: e.target.value as CurrencyCode })}
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="GBP">GBP (£)</option>
              <option value="EUR">EUR (€)</option>
            </Select>
          </div>

          <Input
            label="Brand tagline"
            required
            value={draft.tagline}
            onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <Input
                label="Custom logo URL (optional — upload via Media Library)"
                value={draft.logoUrl}
                onChange={(e) => setDraft({ ...draft, logoUrl: e.target.value })}
                placeholder="Leave blank to use clean SVG architectural mark"
              />
            </div>
            <div>
              <label
                htmlFor="accent-hex"
                className="block text-sm font-medium text-[var(--ink)] mb-1.5"
              >
                Accent color
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="accent-hex"
                  type="color"
                  value={/^#[0-9A-Fa-f]{6}$/.test(draft.accentColor) ? draft.accentColor : '#0F766E'}
                  onChange={(e) => setDraft({ ...draft, accentColor: e.target.value })}
                  className="h-11 w-14 rounded-[4px] border border-[var(--stone)] cursor-pointer bg-white p-1"
                />
                <input
                  aria-label="Accent hex value"
                  value={draft.accentColor}
                  onChange={(e) => setDraft({ ...draft, accentColor: e.target.value })}
                  className="flex-1 h-11 px-3 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-sm font-mono-num"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 2. Business Scope & Feature Flags */}
        <section className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--ink)]">
              2. Business scope &amp; active modules
            </h2>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              Controls public search tabs, listing filters, navigation visibility, and optional
              property management copy.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(
              [
                ['salesEnabled', 'Flats for Sale', 'Show Sale listings and Buy navigation'],
                ['rentalsEnabled', 'Flats for Rent', 'Show Rental listings and Rent navigation'],
                [
                  'propertyManagementEnabled',
                  'Property Management Services',
                  'Highlight tenant & owner management offerings',
                ],
                ['comparisonEnabled', 'Flat Comparison Tool', 'Allow comparing up to 4 flats'],
                ['formsEnabled', 'Client Forms Module', 'Show public client forms at /forms'],
                ['servicesPageEnabled', 'Services Page (/services)', 'Display /services route'],
                ['mapsEnabled', 'Location Maps', 'Display map/coordinates section on detail pages'],
              ] as const
            ).map(([key, title, desc]) => (
              <label
                key={key}
                className="flex items-start gap-3 p-3.5 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={draft.features[key]}
                  onChange={() => toggleFeature(key)}
                  className="w-4 h-4 mt-0.5 accent-[var(--accent)]"
                />
                <div>
                  <span className="block text-sm font-semibold text-[var(--ink)]">{title}</span>
                  <span className="block text-xs text-[var(--muted)]">{desc}</span>
                </div>
              </label>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <Select
              label="Default homepage search mode"
              value={draft.defaultSearchListingType}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  defaultSearchListingType: e.target.value as SiteSettings['defaultSearchListingType'],
                })
              }
            >
              <option value="all">All Enabled Types</option>
              <option value="sale">Flats for Sale</option>
              <option value="rent">Flats for Rent</option>
            </Select>
            <Select
              label="Default search city"
              value={draft.defaultCitySlug}
              onChange={(e) => setDraft({ ...draft, defaultCitySlug: e.target.value })}
            >
              <option value="">All enabled cities</option>
              {cities
                .filter((c) => c.enabled)
                .map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
            </Select>
          </div>
        </section>

        {/* 3. Hero Banner & Announcement */}
        <section className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-6 space-y-4">
          <h2 className="text-base font-semibold text-[var(--ink)]">
            3. Homepage hero &amp; announcement
          </h2>

          <Input
            label="Announcement strip (optional)"
            value={draft.announcement}
            onChange={(e) => setDraft({ ...draft, announcement: e.target.value })}
            placeholder="Leave empty to hide top announcement bar"
          />

          <Input
            label="Hero headline"
            required
            value={draft.heroHeadline}
            onChange={(e) => setDraft({ ...draft, heroHeadline: e.target.value })}
          />

          <Textarea
            label="Hero subheadline"
            required
            rows={2}
            value={draft.heroSubhead}
            onChange={(e) => setDraft({ ...draft, heroSubhead: e.target.value })}
          />

          <Input
            label="Hero image URL"
            value={draft.heroImageUrl}
            onChange={(e) => setDraft({ ...draft, heroImageUrl: e.target.value })}
            placeholder="/images/hero-flat.jpg"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Primary CTA label"
              value={draft.heroPrimaryCtaLabel}
              onChange={(e) => setDraft({ ...draft, heroPrimaryCtaLabel: e.target.value })}
            />
            <Input
              label="Primary CTA URL"
              value={draft.heroPrimaryCtaUrl}
              onChange={(e) => setDraft({ ...draft, heroPrimaryCtaUrl: e.target.value })}
            />
            <Input
              label="Secondary CTA label"
              value={draft.heroSecondaryCtaLabel}
              onChange={(e) => setDraft({ ...draft, heroSecondaryCtaLabel: e.target.value })}
            />
            <Input
              label="Secondary CTA URL"
              value={draft.heroSecondaryCtaUrl}
              onChange={(e) => setDraft({ ...draft, heroSecondaryCtaUrl: e.target.value })}
            />
          </div>
        </section>

        {/* 4. Contact, Social & SEO Defaults */}
        <section className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-6 space-y-4">
          <h2 className="text-base font-semibold text-[var(--ink)]">
            4. Contact details, social &amp; SEO metadata
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Contact email"
              type="email"
              required
              value={draft.contactEmail}
              onChange={(e) => setDraft({ ...draft, contactEmail: e.target.value })}
            />
            <Input
              label="Contact phone"
              required
              value={draft.contactPhone}
              onChange={(e) => setDraft({ ...draft, contactPhone: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Office address"
              required
              value={draft.officeAddress}
              onChange={(e) => setDraft({ ...draft, officeAddress: e.target.value })}
            />
            <Input
              label="Website URL"
              value={draft.websiteUrl}
              onChange={(e) => setDraft({ ...draft, websiteUrl: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--stone)]">
            <Input
              label="Default SEO title"
              value={draft.seoDefaultTitle}
              onChange={(e) => setDraft({ ...draft, seoDefaultTitle: e.target.value })}
            />
            <Input
              label="Default SEO description"
              value={draft.seoDefaultDescription}
              onChange={(e) => setDraft({ ...draft, seoDefaultDescription: e.target.value })}
            />
          </div>
        </section>

        {/* 5. Optional Admin-Entered Marketing Claims (Explicitly Labeled) */}
        <section className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[var(--ink)]">
                5. Optional marketing highlights (Admin-claimed)
              </h2>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                Live Firestore counts are shown automatically. Leave this empty unless you want to
                display explicitly labeled admin-entered marketing notes.
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() =>
                setDraft((prev) => ({
                  ...prev,
                  marketingStats: [
                    ...prev.marketingStats,
                    { id: `stat-${Date.now()}`, label: '', value: '', isManualClaim: true },
                  ],
                }))
              }
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add note
            </Button>
          </div>

          {draft.marketingStats.map((stat, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-4">
                <Input
                  label="Value"
                  value={stat.value}
                  onChange={(e) => {
                    const next = [...draft.marketingStats];
                    next[idx] = { ...stat, value: e.target.value };
                    setDraft({ ...draft, marketingStats: next });
                  }}
                  placeholder="e.g. Direct Owners"
                />
              </div>
              <div className="sm:col-span-7">
                <Input
                  label="Label"
                  value={stat.label}
                  onChange={(e) => {
                    const next = [...draft.marketingStats];
                    next[idx] = { ...stat, label: e.target.value };
                    setDraft({ ...draft, marketingStats: next });
                  }}
                  placeholder="e.g. Manual review before publication"
                />
              </div>
              <div className="sm:col-span-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      marketingStats: draft.marketingStats.filter((_, i) => i !== idx),
                    })
                  }
                  aria-label="Remove stat"
                >
                  <Trash2 className="w-4 h-4 text-[var(--danger)]" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ))}
        </section>

        {/* 6. Featured Listings Selection */}
        <section className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-6 space-y-3">
          <h2 className="text-base font-semibold text-[var(--ink)]">
            6. Homepage featured flats ({draft.featuredListingIds.length} selected)
          </h2>
          {publishedListings.length === 0 ? (
            <p className="text-xs text-[var(--muted)]">
              No live published listings in Firestore yet. Initialize the Firebase database below or
              publish a new flat from Admin → Listings.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {publishedListings.map((item) => {
                const checked = draft.featuredListingIds.includes(item.id);
                return (
                  <label
                    key={item.id}
                    className={`flex items-start gap-2.5 p-3 rounded-[4px] border text-sm cursor-pointer ${
                      checked
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]/35'
                        : 'border-[var(--stone)] bg-[var(--paper)]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleFeaturedId(item.id)}
                      className="w-4 h-4 mt-0.5 accent-[var(--accent)]"
                    />
                    <span className="min-w-0">
                      <span className="block font-medium text-[var(--ink)] truncate">
                        {item.title}
                      </span>
                      <span className="block text-xs text-[var(--muted)]">
                        {item.locality}, {item.city}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          )}

          <div className="pt-4 border-t border-[var(--stone)] flex justify-end gap-2.5">
            <Button type="button" variant="secondary" onClick={handlePreview}>
              <Eye className="w-4 h-4" aria-hidden="true" />
              Preview unsaved changes
            </Button>
            <Button type="submit" variant="accent" loading={saving}>
              <Save className="w-4 h-4" aria-hidden="true" />
              Save settings to Firestore
            </Button>
          </div>
        </section>
      </form>

      {/* Firebase Cloud Firestore Database Initializers */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-5 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[var(--ink)]">
              Initialize complete Firebase database
            </h2>
            <p className="mt-1 text-xs text-[var(--muted)] leading-relaxed">
              Populates Cloud Firestore with all starter flats (including walkthrough videos and
              extended details), verified reviews, active cities &amp; localities, homepage
              sections, CMS pages, forms, and brand settings.
            </p>
          </div>
          <Button
            variant="accent"
            size="sm"
            loading={seedingCms}
            onClick={handleInitializeFullDb}
          >
            <Database className="w-4 h-4" aria-hidden="true" />
            Initialize full Firebase DB
          </Button>
        </div>

        <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-5 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[var(--ink)]">
              Sync starter flats, videos &amp; reviews to Firestore
            </h2>
            <p className="mt-1 text-xs text-[var(--muted)] leading-relaxed">
              Writes all starter flats (with walkthrough videos, deposit/maintenance terms, nearby
              landmarks, and house rules) plus resident reviews directly into Firestore for Admin
              CRUD management.
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            loading={seedingListings}
            onClick={handlePopulateFlatsAndReviews}
          >
            <Database className="w-4 h-4" aria-hidden="true" />
            Populate flats &amp; reviews
          </Button>
        </div>
      </div>
    </AdminLayout>
  );
}
