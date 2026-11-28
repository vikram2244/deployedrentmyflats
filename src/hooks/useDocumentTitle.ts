import { useEffect } from 'react';
import { useSiteConfig } from '../context/SiteConfigContext';

type SeoOptions = {
  image?: string;
  noIndex?: boolean;
  structuredData?: Record<string, unknown>;
};

function setMeta(attribute: 'name' | 'property', key: string, content: string) {
  let meta = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute(attribute, key);
    document.head.appendChild(meta);
  }
  meta.content = content;
}

function isPrivatePath(pathname: string) {
  return /^\/(?:admin(?:\/|$)|dashboard(?:\/|$)|saved(?:\/|$)|compare(?:\/|$)|enquiries(?:\/|$)|profile(?:\/|$)|my-listings(?:\/|$)|login(?:\/|$)|register(?:\/|$)|forgot-password(?:\/|$)|forms\/.+)$/.test(pathname);
}

function getSiteOrigin(configuredUrl: string) {
  try {
    const url = new URL(configuredUrl || window.location.origin, window.location.origin);
    if (url.protocol === 'http:' || url.protocol === 'https:') return url.origin;
  } catch {
    // Fall back to the active host if an admin entered an invalid site URL.
  }
  return window.location.origin;
}

function getAbsoluteHttpUrl(value: string, baseUrl: string) {
  try {
    const url = new URL(value, baseUrl);
    if (url.protocol === 'http:' || url.protocol === 'https:') return url.toString();
  } catch {
    // Use the default site image if an image URL is invalid.
  }
  return new URL('/images/hero-flat.jpg', baseUrl).toString();
}

export function useDocumentTitle(title: string, description?: string, options: SeoOptions = {}) {
  const { settings } = useSiteConfig();
  const structuredDataJson = options.structuredData ? JSON.stringify(options.structuredData) : '';

  useEffect(() => {
    const brandName = settings.siteName || 'Rent My Flats';
    const pageTitle = title.trim();
    const documentTitle = pageTitle
      ? pageTitle.toLocaleLowerCase().includes(brandName.toLocaleLowerCase())
        ? pageTitle
        : `${pageTitle} | ${brandName}`
      : settings.seoDefaultTitle || `${brandName} — Rental Flats & Property Management`;
    const metaDescription = (description || settings.seoDefaultDescription || '').trim().slice(0, 320);
    const siteOrigin = getSiteOrigin(settings.websiteUrl);
    const routePath = window.location.pathname.toLowerCase().replace(/\/$/, '') || '/';
    const canonicalUrl = new URL(routePath, `${siteOrigin}/`).toString();
    const noIndex = options.noIndex ?? isPrivatePath(window.location.pathname.toLowerCase());
    const imageUrl = getAbsoluteHttpUrl(options.image || '/images/hero-flat.jpg', `${siteOrigin}/`);

    document.title = documentTitle;
    if (metaDescription) setMeta('name', 'description', metaDescription);
    setMeta('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow');
    setMeta('property', 'og:title', documentTitle);
    setMeta('property', 'og:description', metaDescription);
    setMeta('property', 'og:type', 'website');
    setMeta('property', 'og:site_name', brandName);
    setMeta('property', 'og:locale', 'en_IN');
    setMeta('property', 'og:image', imageUrl);
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', documentTitle);
    setMeta('name', 'twitter:description', metaDescription);
    setMeta('name', 'twitter:image', imageUrl);

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (noIndex) {
      canonical?.remove();
      document.head.querySelector('meta[property="og:url"]')?.remove();
    } else {
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.rel = 'canonical';
        document.head.appendChild(canonical);
      }
      canonical.href = canonicalUrl;
      setMeta('property', 'og:url', canonicalUrl);
    }

    const schemaScriptId = 'site-seo-structured-data';
    document.getElementById(schemaScriptId)?.remove();
    if (!noIndex && structuredDataJson) {
      const script = document.createElement('script');
      script.id = schemaScriptId;
      script.type = 'application/ld+json';
      script.textContent = structuredDataJson;
      document.head.appendChild(script);
    }
  }, [
    description,
    options.image,
    options.noIndex,
    settings.seoDefaultDescription,
    settings.seoDefaultTitle,
    settings.siteName,
    settings.websiteUrl,
    structuredDataJson,
    title,
  ]);
}
