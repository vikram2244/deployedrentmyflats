import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_CITIES,
  DEFAULT_FORM_CONFIGS,
  DEFAULT_HOMEPAGE_SECTIONS,
  DEFAULT_LOCALITIES,
  DEFAULT_SITE_PAGES,
  DEFAULT_SITE_SETTINGS,
} from '../data/defaultSiteData';
import {
  adminEnsureDatabaseInitialized,
  fetchAccessibleFormConfigs,
  fetchPublicCities,
  fetchPublicHomepageSections,
  fetchPublicLocalities,
  fetchPublicSitePages,
  fetchPublishedListings,
  fetchSiteSettings,
  subscribeAccessibleFormConfigs,
  subscribePublicCities,
  subscribePublicHomepageSections,
  subscribePublicLocalities,
  subscribePublicSitePages,
  subscribePublishedListings,
  subscribePublishedReviews,
  subscribeSiteSettings,
} from '../firebase/firestore';
import { useAuth } from './AuthContext';
import type {
  CityRecord,
  FormConfigRecord,
  HomepageSectionRecord,
  Listing,
  ListingReview,
  LocalityRecord,
  SitePageRecord,
  SitePageSlug,
  SiteSettings,
} from '../types';

interface SiteConfigContextValue {
  settings: SiteSettings;
  cities: CityRecord[];
  localities: LocalityRecord[];
  homepageSections: HomepageSectionRecord[];
  pages: Record<SitePageSlug, SitePageRecord>;
  forms: FormConfigRecord[];
  publishedListings: Listing[];
  listingsLoading: boolean;
  publishedReviews: ListingReview[];
  reviewsLoading: boolean;
  loading: boolean;
  usingSampleLocations: boolean;
  usingDefaultSettings: boolean;
  previewActive: boolean;
  setPreviewSettings: (draft: SiteSettings | null) => void;
  setPreviewSections: (sections: HomepageSectionRecord[] | null) => void;
  setPreviewPage: (slug: SitePageSlug, page: SitePageRecord | null) => void;
  clearPreview: () => void;
  refreshSiteConfig: (isAdminUser?: boolean) => Promise<void>;
}

const SiteConfigContext = createContext<SiteConfigContextValue | null>(null);

export function SiteConfigProvider({ children }: { children: React.ReactNode }) {
  const { user, isAdmin } = useAuth();
  const [liveSettings, setLiveSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [cities, setCities] = useState<CityRecord[]>(DEFAULT_CITIES);
  const [localities, setLocalities] = useState<LocalityRecord[]>(DEFAULT_LOCALITIES);
  const [liveSections, setLiveSections] = useState<HomepageSectionRecord[]>(
    DEFAULT_HOMEPAGE_SECTIONS
  );
  const [livePages, setLivePages] = useState<Record<SitePageSlug, SitePageRecord>>(
    DEFAULT_SITE_PAGES
  );
  const [forms, setForms] = useState<FormConfigRecord[]>(DEFAULT_FORM_CONFIGS);
  const [publishedListings, setPublishedListings] = useState<Listing[]>([]);
  const [listingsLoading, setListingsLoading] = useState(true);
  const [publishedReviews, setPublishedReviews] = useState<ListingReview[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [citiesUsingSamples, setCitiesUsingSamples] = useState(true);
  const [localitiesUsingSamples, setLocalitiesUsingSamples] = useState(true);
  const [usingDefaultSettings, setUsingDefaultSettings] = useState(true);

  // Admin Live Preview State (in-memory only, never leaks to other visitors)
  const [previewSettings, setPreviewSettings] = useState<SiteSettings | null>(null);
  const [previewSections, setPreviewSections] = useState<HomepageSectionRecord[] | null>(null);
  const [previewPages, setPreviewPages] = useState<Partial<Record<SitePageSlug, SitePageRecord>>>(
    {}
  );

  // Real-time Firestore onSnapshot listeners for all public collections & sections
  useEffect(() => {
    const unsubs = [
      subscribeSiteSettings((res) => {
        setLiveSettings(res.settings);
        setUsingDefaultSettings(res.isDefaultFallback);
        setLoading(false);
      }),
      subscribePublicCities((res) => {
        setCities(res.cities);
        setCitiesUsingSamples(res.usingSamples);
      }),
      subscribePublicLocalities((res) => {
        setLocalities(res.localities);
        setLocalitiesUsingSamples(res.usingSamples);
      }),
      subscribePublicHomepageSections((secs) => {
        setLiveSections(secs);
      }),
      subscribePublicSitePages((pgs) => {
        setLivePages(pgs);
      }),
      subscribePublishedListings(
        (items) => {
          setPublishedListings(items);
          setListingsLoading(false);
        },
        () => {
          setListingsLoading(false);
        }
      ),
      subscribePublishedReviews((items) => {
        setPublishedReviews(items);
        setReviewsLoading(false);
      }),
    ];

    return () => {
      unsubs.forEach((unsub) => unsub());
    };
  }, []);

  // Real-time listener for governed form configs (adapts when admin signs in/out)
  useEffect(() => {
    const unsub = subscribeAccessibleFormConfigs(isAdmin, (nextForms) => {
      setForms(nextForms);
    });
    return () => unsub();
  }, [isAdmin]);

  // Explicit refresh helper retained for Admin action callbacks
  const refreshSiteConfig = useCallback(async (isAdminUser = false) => {
    try {
      const [settingsRes, citiesRes, localitiesRes, sectionsRes, pagesRes, formsRes, listingsRes] =
        await Promise.all([
          fetchSiteSettings(),
          fetchPublicCities(),
          fetchPublicLocalities(),
          fetchPublicHomepageSections(),
          fetchPublicSitePages(),
          fetchAccessibleFormConfigs(isAdminUser),
          fetchPublishedListings(),
        ]);

      setLiveSettings(settingsRes.settings);
      setUsingDefaultSettings(settingsRes.isDefaultFallback);
      setCities(citiesRes.cities);
      setLocalities(localitiesRes.localities);
      setCitiesUsingSamples(citiesRes.usingSamples);
      setLocalitiesUsingSamples(localitiesRes.usingSamples);
      setLiveSections(sectionsRes);
      setLivePages(pagesRes);
      setForms(formsRes);
      setPublishedListings(listingsRes.listings);
      setListingsLoading(false);
    } catch (err) {
      console.warn('SiteConfig refresh fell back to live stream state:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Automatically initialize Firestore collections once when a verified Admin signs in
  useEffect(() => {
    if (!user || !isAdmin || !user.emailVerified) return;
    let active = true;
    adminEnsureDatabaseInitialized({ uid: user.uid, email: user.email || '' }).then((didInit) => {
      if (active && didInit) {
        void refreshSiteConfig(true);
      }
    });
    return () => {
      active = false;
    };
  }, [user, isAdmin, refreshSiteConfig]);

  const effectiveSettings = previewSettings || liveSettings;
  const effectiveSections = previewSections || liveSections;
  const effectivePages = useMemo<Record<SitePageSlug, SitePageRecord>>(
    () => ({
      ...livePages,
      ...previewPages,
    }),
    [livePages, previewPages]
  );

  const previewActive = Boolean(
    previewSettings || previewSections || Object.keys(previewPages).length > 0
  );

  const usingSampleLocations = citiesUsingSamples || localitiesUsingSamples;

  // Apply active brand accent CSS variable when configured cleanly as a hex color
  useEffect(() => {
    const root = document.documentElement;
    if (/^#[0-9A-Fa-f]{6}$/.test(effectiveSettings.accentColor)) {
      root.style.setProperty('--accent', effectiveSettings.accentColor);
    }
  }, [effectiveSettings.accentColor]);

  const setPreviewPage = useCallback((slug: SitePageSlug, page: SitePageRecord | null) => {
    setPreviewPages((prev) => {
      const next = { ...prev };
      if (page) {
        next[slug] = page;
      } else {
        delete next[slug];
      }
      return next;
    });
  }, []);

  const clearPreview = useCallback(() => {
    setPreviewSettings(null);
    setPreviewSections(null);
    setPreviewPages({});
  }, []);

  return (
    <SiteConfigContext.Provider
      value={{
        settings: effectiveSettings,
        cities,
        localities,
        homepageSections: effectiveSections,
        pages: effectivePages,
        forms,
        publishedListings,
        listingsLoading,
        publishedReviews,
        reviewsLoading,
        loading,
        usingSampleLocations,
        usingDefaultSettings,
        previewActive,
        setPreviewSettings,
        setPreviewSections,
        setPreviewPage,
        clearPreview,
        refreshSiteConfig,
      }}
    >
      {children}
    </SiteConfigContext.Provider>
  );
}

export function useSiteConfig() {
  const ctx = useContext(SiteConfigContext);
  if (!ctx) throw new Error('useSiteConfig must be used within SiteConfigProvider');
  return ctx;
}
