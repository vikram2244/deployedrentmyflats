import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { getEnabledCities, sanitizeSafeUrl } from '../../utils/listingLogic';
import { BrandLogo } from '../brand/BrandLogo';

export function Footer() {
  const { settings, cities } = useSiteConfig();
  const enabledCities = getEnabledCities(cities).slice(0, 6);

  const exploreLinks = [...settings.navigation.footerExploreLinks]
    .filter((l) => {
      if (!l.enabled) return false;
      if (l.to.includes('type=sale') && !settings.features.salesEnabled) return false;
      if (l.to.includes('type=rent') && !settings.features.rentalsEnabled) return false;
      if (l.to === '/services' && !settings.features.servicesPageEnabled) return false;
      return Boolean(sanitizeSafeUrl(l.to));
    })
    .sort((a, b) => a.order - b.order);

  const ownerLinks = [...settings.navigation.footerOwnerLinks]
    .filter((l) => {
      if (!l.enabled) return false;
      if (l.to === '/forms' && !settings.features.formsEnabled) return false;
      return Boolean(sanitizeSafeUrl(l.to));
    })
    .sort((a, b) => a.order - b.order);

  const phoneHref = `tel:${settings.contactPhone.replace(/[^+\d]/g, '')}`;

  return (
    <footer className="no-print border-t border-[var(--stone)] bg-[var(--paper-elevated)] mt-12 sm:mt-16">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14">
        <div className="grid grid-cols-2 lg:grid-cols-12 gap-x-6 gap-y-9 lg:gap-10">
          {/* Brand Column */}
          <div className="col-span-2 lg:col-span-4 space-y-4">
            <Link to="/" aria-label={`${settings.siteName} home`} className="inline-block">
              <BrandLogo size="sm" />
            </Link>
            <p className="text-sm text-[var(--muted)] leading-relaxed max-w-sm">
              {settings.tagline}
            </p>
            <div className="space-y-2 text-xs text-[var(--muted)]">
              {settings.contactPhone && (
                <p className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" aria-hidden="true" />
                  <a href={phoneHref} className="hover:text-[var(--ink)] tabular-nums">
                    {settings.contactPhone}
                  </a>
                </p>
              )}
              {settings.contactEmail && (
                <p className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" aria-hidden="true" />
                  <a href={`mailto:${settings.contactEmail}`} className="hover:text-[var(--ink)] break-all">
                    {settings.contactEmail}
                  </a>
                </p>
              )}
              {settings.officeAddress && (
                <p className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[var(--accent)] shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="leading-relaxed">{settings.officeAddress}</span>
                </p>
              )}
            </div>
          </div>

          {/* Explore Links */}
          <div className="col-span-1 lg:col-span-2">
            <h2 className="text-xs font-semibold text-[var(--ink)]">
              Explore
            </h2>
            <ul className="mt-3.5 space-y-2.5 text-sm text-[var(--muted)]">
              {exploreLinks.map((item) => (
                <li key={item.id}>
                  <Link to={sanitizeSafeUrl(item.to) || '/'} className="hover:text-[var(--ink)] transition-colors">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Active Cities */}
          <div className="col-span-1 lg:col-span-3">
            <h2 className="text-xs font-semibold text-[var(--ink)]">
              Active Cities
            </h2>
            <ul className="mt-3.5 space-y-2.5 text-sm text-[var(--muted)]">
              {enabledCities.map((city) => (
                <li key={city.id}>
                  <Link to={`/cities/${city.slug}`} className="hover:text-[var(--ink)] transition-colors">
                    {city.name}, {city.state}
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/cities" className="text-[var(--accent)] font-medium hover:underline">
                  All active cities
                </Link>
              </li>
            </ul>
          </div>

          {/* Owners & Company */}
          <div className="col-span-2 sm:col-span-1 lg:col-span-3">
            <h2 className="text-xs font-semibold text-[var(--ink)]">
              Owners &amp; Support
            </h2>
            <ul className="mt-3.5 grid grid-cols-2 sm:grid-cols-1 gap-x-4 gap-y-2.5 text-sm text-[var(--muted)]">
              {ownerLinks.map((item) => (
                <li key={item.id}>
                  <Link to={sanitizeSafeUrl(item.to) || '/'} className="hover:text-[var(--ink)] transition-colors">
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/about" className="hover:text-[var(--ink)] transition-colors">
                  About {settings.siteName}
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[var(--ink)] transition-colors">
                  Contact Desk
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal Row */}
        <div className="mt-10 pt-6 border-t border-[var(--stone)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[var(--muted)]">
          <p>
            © {new Date().getFullYear()} {settings.siteName}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/faq" className="hover:text-[var(--ink)]">
              FAQ
            </Link>
            <Link to="/privacy" className="hover:text-[var(--ink)]">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-[var(--ink)]">
              Terms of Use
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
