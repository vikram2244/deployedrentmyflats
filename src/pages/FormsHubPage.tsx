import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Ban,
  Briefcase,
  ClipboardCheck,
  FileSignature,
  FileText,
  Lock,
  Printer,
  Receipt,
  Search,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import { getVisibleFormsForUser } from '../utils/listingLogic';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { AccessLevelBadge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import type { OfficeFormType } from '../types';

function getFormIcon(type: OfficeFormType) {
  switch (type) {
    case 'brokerage_receipt':
      return Receipt;
    case 'property_inspection':
      return ClipboardCheck;
    case 'employment_agreement':
    case 'appointment_letter':
      return FileSignature;
    case 'employee_application':
    case 'employee_joining':
      return UserCheck;
    case 'job_description':
      return Briefcase;
    default:
      return FileText;
  }
}

export function FormsHubPage() {
  const { settings, forms } = useSiteConfig();
  const { user, profile, isAdmin } = useAuth();

  useDocumentTitle(
    'Client Forms & Documents',
    `Complete and print authorized ${settings.siteName} property visit, tenant, and owner forms.`
  );

  const [category, setCategory] = useState<'all' | 'property' | 'hr'>('all');
  const [search, setSearch] = useState('');

  const visibleForms = useMemo(
    () =>
      getVisibleFormsForUser(forms, {
        isSignedIn: Boolean(user),
        role: profile?.role,
      }),
    [forms, user, profile?.role]
  );

  const hasHrVisible = useMemo(
    () => visibleForms.some((f) => f.category === 'hr'),
    [visibleForms]
  );

  const filteredForms = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleForms.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.highlights.some((h) => h.toLowerCase().includes(q))
      );
    });
  }, [visibleForms, category, search]);

  if (!settings.features.formsEnabled && !isAdmin) {
    return (
      <div className="max-w-[960px] mx-auto px-6 py-16">
        <EmptyState
          icon={<Ban className="w-6 h-6" aria-hidden="true" />}
          title="Forms module is currently disabled"
          description={`Online forms are currently turned off in ${settings.siteName} site settings.`}
          action={
            <Link to="/contact">
              <Button variant="primary">Contact our team</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-10 lg:py-16 space-y-10">
      {/* Header Band */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[var(--stone)]">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
            {settings.siteName} · {settings.tagline}
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl lg:text-[42px] font-medium text-[var(--ink)] leading-tight">
            {hasHrVisible ? 'Official Forms & Document Suite' : 'Client Property Forms'}
          </h1>
          <p className="mt-3 text-base text-[var(--muted)] leading-relaxed">
            {hasHrVisible
              ? `Fill out, print on official ${settings.siteName} letterhead, or submit online across our ${visibleForms.length} property, client, and HR forms.`
              : `Complete and print official ${settings.siteName} client request forms online.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && (
            <Link to="/admin/forms">
              <Button variant="secondary">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                Manage form catalog
              </Button>
            </Link>
          )}
          <Link to="/contact">
            <Button variant="primary">General enquiry</Button>
          </Link>
        </div>
      </div>

      {/* Category Filter (HR tab only shown if the viewer actually has access to HR forms) + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {hasHrVisible ? (
          <div
            role="tablist"
            aria-label="Form categories"
            className="inline-flex p-1 rounded-[4px] bg-[var(--paper-elevated)] border border-[var(--stone)] self-start"
          >
            {[
              { id: 'all', label: `All Forms (${visibleForms.length})` },
              {
                id: 'property',
                label: `Property & Client (${visibleForms.filter((f) => f.category === 'property').length})`,
              },
              {
                id: 'hr',
                label: `HR & Team (${visibleForms.filter((f) => f.category === 'hr').length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={category === tab.id}
                onClick={() => setCategory(tab.id as 'all' | 'property' | 'hr')}
                className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-[3px] transition-colors cursor-pointer whitespace-nowrap ${
                  category === tab.id
                    ? 'bg-[var(--ink)] text-[var(--paper)]'
                    : 'text-[var(--ink-soft)] hover:text-[var(--ink)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        ) : (
          <div className="inline-flex items-center gap-2 text-xs text-[var(--muted)]">
            <Lock className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
            <span>
              Showing {visibleForms.length} public client form{visibleForms.length === 1 ? '' : 's'}.
              Staff &amp; HR templates require authorized sign-in.
            </span>
          </div>
        )}

        <div className="relative w-full sm:w-72">
          <Search
            className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <label htmlFor="forms-search" className="sr-only">
            Search available forms
          </label>
          <input
            id="forms-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search form…"
            className="w-full h-10 pl-9 pr-3 rounded-[4px] border border-[var(--stone)] bg-[var(--paper-elevated)] text-sm text-[var(--ink)]"
          />
        </div>
      </div>

      {/* Forms Grid */}
      {filteredForms.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-6 h-6" aria-hidden="true" />}
          title="No matching forms"
          description="Try clearing your search filter or contact our team directly."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setSearch('');
                setCategory('all');
              }}
            >
              Reset search
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredForms.map((form) => {
            const Icon = getFormIcon(form.formType);
            return (
              <article
                key={form.id}
                className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-6 flex flex-col justify-between card-lift"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-[4px] bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
                          {form.category === 'property' ? 'Client & Property' : 'HR & Team'} ·{' '}
                          {form.referencePrefix} · v{form.version}
                        </p>
                        <h2 className="font-display text-xl font-medium text-[var(--ink)]">
                          {form.title}
                        </h2>
                      </div>
                    </div>
                    <AccessLevelBadge level={form.accessLevel} />
                  </div>

                  <p className="mt-3 text-sm text-[var(--muted)] leading-relaxed">
                    {form.description}
                  </p>

                  {form.highlights.length > 0 && (
                    <ul className="mt-4 pt-3 border-t border-[var(--stone)] space-y-1.5 text-xs text-[var(--ink-soft)]">
                      {form.highlights.map((h) => (
                        <li key={h} className="flex items-center gap-2">
                          <span
                            className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] shrink-0"
                            aria-hidden="true"
                          />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="mt-5 pt-4 border-t border-[var(--stone)] flex items-center justify-between gap-3">
                  <Link
                    to={`/forms/${form.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)] hover:underline"
                  >
                    Open form
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)]">
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                    {form.collectsSubmissions ? 'Online + Printable' : 'Printable Template'}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Privacy & Governance Footnote */}
      <div className="rounded-[4px] border border-[var(--stone)] bg-[var(--paper-elevated)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="text-sm text-[var(--muted)]">
          <strong className="text-[var(--ink)]">Data notice:</strong> Forms are published under{' '}
          <strong className="text-[var(--ink)]">{settings.siteName}</strong>. Printing a blank or
          filled form never submits data online unless you explicitly click Submit. Review our{' '}
          <Link to="/privacy" className="text-[var(--accent)] hover:underline">
            Privacy Policy
          </Link>
          .
        </div>
        <Link to="/contact">
          <Button variant="secondary" size="sm">
            Contact desk
          </Button>
        </Link>
      </div>
    </div>
  );
}
