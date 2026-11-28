import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, FileText, ArrowRight, Ban } from 'lucide-react';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import type { SitePageSlug } from '../types';

interface CmsContentPageProps {
  slug: Extract<SitePageSlug, 'services' | 'faq' | 'privacy' | 'terms'>;
}

export function CmsContentPage({ slug }: CmsContentPageProps) {
  const { settings, pages, cities } = useSiteConfig();
  const page = pages[slug];
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const isServicesDisabled = slug === 'services' && !settings.features.servicesPageEnabled;

  useDocumentTitle(
    page?.seoTitle || page?.title || settings.siteName,
    page?.seoDescription || page?.summary || settings.seoDefaultDescription
  );

  if (isServicesDisabled || !page || !page.published) {
    return (
      <div className="max-w-[960px] mx-auto px-6 py-16">
        <EmptyState
          icon={<Ban className="w-6 h-6" aria-hidden="true" />}
          title="Page currently unavailable"
          description={
            isServicesDisabled
              ? `The Services page is currently turned off in ${settings.siteName} site settings.`
              : 'This page is currently unpublished by the site administrator.'
          }
          action={
            <Link to="/properties">
              <Button variant="primary">Browse active flats</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const activeCities = cities.filter((c) => c.enabled);

  return (
    <div className="max-w-[1040px] mx-auto px-6 lg:px-10 py-12 lg:py-16 space-y-12">
      {/* Page Header */}
      <header className="pb-8 border-b border-[var(--stone)] space-y-4">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
          {page.eyebrow || settings.siteName}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl lg:text-[44px] font-medium text-[var(--ink)] leading-[1.12]">
          {page.title}
        </h1>
        {page.summary && (
          <p className="text-base text-[var(--ink-soft)] leading-relaxed max-w-2xl">
            {page.summary}
          </p>
        )}

        {slug === 'services' && (
          <div className="pt-2 flex flex-wrap gap-2">
            {settings.features.salesEnabled && (
              <span className="px-3 py-1 rounded-[3px] text-xs font-semibold bg-[var(--paper-elevated)] border border-[var(--stone)] text-[var(--ink)]">
                Flats for Sale
              </span>
            )}
            {settings.features.rentalsEnabled && (
              <span className="px-3 py-1 rounded-[3px] text-xs font-semibold bg-[var(--paper-elevated)] border border-[var(--stone)] text-[var(--ink)]">
                Flats for Rent
              </span>
            )}
            {settings.features.propertyManagementEnabled && (
              <span className="px-3 py-1 rounded-[3px] text-xs font-semibold bg-[var(--accent-soft)] border border-[var(--accent)]/30 text-[var(--accent)]">
                Property Management Active
              </span>
            )}
          </div>
        )}
      </header>

      {/* Structured Sections (Safe React Rendering — Zero Raw HTML) */}
      {page.sections && page.sections.length > 0 && (
        <div className="space-y-8">
          {page.sections.map((section, idx) => (
            <section
              key={section.id || `sec-${idx}`}
              className="p-6 sm:p-8 rounded-[4px] border border-[var(--stone)] bg-[var(--paper-elevated)] space-y-3"
            >
              <h2 className="font-display text-2xl font-medium text-[var(--ink)]">
                {section.heading}
              </h2>
              {section.body && (
                <p className="text-sm sm:text-[15px] text-[var(--ink-soft)] leading-relaxed whitespace-pre-line">
                  {section.body}
                </p>
              )}
              {section.bullets && section.bullets.length > 0 && (
                <ul className="pt-2 space-y-2 text-sm text-[var(--ink)]">
                  {section.bullets.map((bullet, bIdx) => (
                    <li key={bIdx} className="flex items-start gap-2.5">
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] mt-2 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}

      {/* FAQ Accordion Items */}
      {page.faqItems && page.faqItems.length > 0 && (
        <section aria-label="Frequently asked questions" className="space-y-3">
          {page.faqItems.map((item, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div
                key={item.id || `faq-${idx}`}
                className="rounded-[4px] border border-[var(--stone)] bg-[var(--paper-elevated)] overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-[var(--paper)] transition-colors"
                >
                  <span className="font-semibold text-[var(--ink)] text-sm sm:text-base">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[var(--muted)] shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 pt-1 text-sm text-[var(--ink-soft)] leading-relaxed border-t border-[var(--stone)]/60">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}

      {/* Active Markets Callout for Services */}
      {slug === 'services' && activeCities.length > 0 && (
        <section className="p-6 sm:p-8 rounded-[4px] border border-[var(--stone)] bg-[var(--paper-elevated)] space-y-4">
          <h2 className="font-display text-2xl font-medium text-[var(--ink)]">
            Active Cities Served by {settings.siteName}
          </h2>
          <p className="text-sm text-[var(--muted)]">
            Explore localities and available residences in the cities currently enabled by our team.
          </p>
          <div className="flex flex-wrap gap-2.5">
            {activeCities.map((city) => (
              <Link
                key={city.id}
                to={`/cities/${city.slug}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] hover:border-[var(--accent)] text-sm font-medium text-[var(--ink)] transition-colors"
              >
                {city.name}
                <ArrowRight className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Bottom Action Bar */}
      <footer className="pt-6 border-t border-[var(--stone)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-xs text-[var(--muted)]">
          Managed by <strong>{settings.siteName}</strong> · Contact{' '}
          <a href={`mailto:${settings.contactEmail}`} className="text-[var(--accent)] hover:underline">
            {settings.contactEmail}
          </a>
        </p>
        <div className="flex flex-wrap gap-2.5">
          {settings.features.formsEnabled && slug === 'services' && (
            <Link to="/forms">
              <Button variant="secondary" size="sm">
                <FileText className="w-4 h-4" aria-hidden="true" />
                Client forms
              </Button>
            </Link>
          )}
          <Link to="/contact">
            <Button variant="primary" size="sm">
              Contact our team
            </Button>
          </Link>
        </div>
      </footer>
    </div>
  );
}
