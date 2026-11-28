import { Link } from 'react-router-dom';
import { ArrowRight, Building2, CheckCircle2, FileText, MapPin, ShieldCheck } from 'lucide-react';
import { ASSETS } from '../data/sampleListings';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { BrandCredentials } from '../components/brand/BrandCredentials';
import { Button } from '../components/ui/Button';
import { SafeImage } from '../components/ui/SafeImage';

export function AboutPage() {
  const { settings, pages, cities } = useSiteConfig();
  const aboutPage = pages.about;
  const activeCities = cities.filter((c) => c.enabled);

  useDocumentTitle(
    aboutPage.seoTitle || `About ${settings.siteName}`,
    aboutPage.seoDescription || aboutPage.summary || settings.seoDefaultDescription
  );

  const scopeItems = [
    settings.features.salesEnabled ? 'Flats for Sale' : null,
    settings.features.rentalsEnabled ? 'Flats for Rent' : null,
    settings.features.propertyManagementEnabled ? 'Property Management Services' : null,
    settings.features.comparisonEnabled ? 'Side-by-Side Flat Comparison' : null,
  ].filter(Boolean) as string[];

  return (
    <div>
      {/* Editorial Intro */}
      <section className="max-w-[1280px] mx-auto px-6 lg:px-10 py-14 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
              {aboutPage.eyebrow || `${settings.siteName} · ${settings.tagline}`}
            </p>
            <h1 className="mt-3 font-display text-4xl sm:text-5xl font-medium text-[var(--ink)] leading-[1.1]">
              {aboutPage.title}
            </h1>
            <p className="mt-5 text-base text-[var(--ink-soft)] leading-relaxed max-w-xl">
              {aboutPage.summary}
            </p>

            {scopeItems.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2">
                {scopeItems.map((label) => (
                  <span
                    key={label}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[3px] text-xs font-semibold border border-[var(--stone)] bg-[var(--paper-elevated)] text-[var(--ink)]"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
                    {label}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/properties">
                <Button variant="primary" size="lg">
                  Browse active flats
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              </Link>
              {settings.features.formsEnabled && (
                <Link to="/forms">
                  <Button variant="secondary" size="lg">
                    <FileText className="w-4 h-4" aria-hidden="true" />
                    Client forms
                  </Button>
                </Link>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[320px] rounded-[4px] overflow-hidden border border-[var(--stone)]">
              <SafeImage
                src={settings.heroImageUrl || ASSETS.duplex}
                alt={`Curated residences represented by ${settings.siteName}`}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Admin-Managed About Sections */}
      {aboutPage.sections.length > 0 && (
        <section
          id="verification"
          className="border-t border-[var(--stone)] bg-[var(--paper-elevated)]"
        >
          <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-14 lg:py-20">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {aboutPage.sections.map((sec, idx) => (
                <article
                  key={sec.id || idx}
                  className="p-6 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] space-y-3"
                >
                  {idx % 2 === 0 ? (
                    <ShieldCheck className="w-6 h-6 text-[var(--accent)]" aria-hidden="true" />
                  ) : (
                    <Building2 className="w-6 h-6 text-[var(--accent)]" aria-hidden="true" />
                  )}
                  <h2 className="font-display text-2xl font-medium text-[var(--ink)]">
                    {sec.heading}
                  </h2>
                  <p className="text-sm text-[var(--ink-soft)] leading-relaxed">{sec.body}</p>
                  {sec.bullets && sec.bullets.length > 0 && (
                    <ul className="pt-2 space-y-1.5 text-xs text-[var(--ink)]">
                      {sec.bullets.map((b, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-[var(--accent)] mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Active Cities Served */}
      {activeCities.length > 0 && (
        <section className="border-t border-[var(--stone)] bg-[var(--paper)]">
          <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-14">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
                  Active coverage
                </p>
                <h2 className="mt-2 font-display text-3xl font-medium text-[var(--ink)]">
                  Cities currently served by {settings.siteName}
                </h2>
              </div>
              <Link
                to="/cities"
                className="text-sm font-semibold text-[var(--accent)] hover:underline inline-flex items-center gap-1"
              >
                View all cities &amp; localities
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {activeCities.map((city) => (
                <Link
                  key={city.id}
                  to={`/cities/${city.slug}`}
                  className="p-5 rounded-[4px] border border-[var(--stone)] bg-[var(--paper-elevated)] hover:border-[var(--accent)] transition-colors space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-xl font-medium text-[var(--ink)]">
                      {city.name}
                    </span>
                    <MapPin className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
                  </div>
                  <p className="text-xs text-[var(--muted)]">
                    {city.state}, {city.country}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Optional Rent My Flats Brand Credentials (Only shown when Rent My Flats brand preset is explicitly selected by Admin) */}
      {settings.activeBrandPreset === 'rent_my_flats' && (
        <section className="border-t border-[var(--stone)] bg-[var(--paper-elevated)]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-20 space-y-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[var(--accent)]">
                Leadership &amp; Direct Desk
              </p>
              <h2 className="mt-2 font-display text-3xl font-medium text-[var(--ink)]">
                Managing Partner &amp; Official Contact Credentials
              </h2>
            </div>
            <BrandCredentials />
          </div>
        </section>
      )}
    </div>
  );
}
