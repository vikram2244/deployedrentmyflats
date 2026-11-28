import { useEffect, useState } from 'react';
import { Eye, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { adminFetchAllSitePages, adminSaveSitePage } from '../../firebase/firestore';
import { getFriendlyFirestoreMessage } from '../../firebase/errors';
import { useAuth } from '../../context/AuthContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';
import type { SitePageRecord, SitePageSlug } from '../../types';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { AdminLayout } from './AdminLayout';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/FormFields';

const PAGE_SLUGS: { slug: SitePageSlug; label: string }[] = [
  { slug: 'about', label: 'About (/about)' },
  { slug: 'services', label: 'Services (/services)' },
  { slug: 'faq', label: 'FAQ (/faq)' },
  { slug: 'privacy', label: 'Privacy Policy (/privacy)' },
  { slug: 'terms', label: 'Terms of Use (/terms)' },
  { slug: 'contact', label: 'Contact (/contact)' },
];

export function AdminPagesPage() {
  useDocumentTitle('CMS Pages — Admin', 'Edit About, Services, FAQ, Privacy, Terms, and Contact pages safely.');

  const { user } = useAuth();
  const { refreshSiteConfig, previewActive, setPreviewPage, clearPreview } = useSiteConfig();
  const { showToast } = useToast();
  const actor = user ? { uid: user.uid, email: user.email || '' } : undefined;

  const [pagesMap, setPagesMap] = useState<Record<SitePageSlug, SitePageRecord> | null>(null);
  const [selectedSlug, setSelectedSlug] = useState<SitePageSlug>('about');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLoading(true);
    adminFetchAllSitePages()
      .then(setPagesMap)
      .catch((err) => showToast(getFriendlyFirestoreMessage(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const currentPage = pagesMap?.[selectedSlug] || null;

  const updateCurrent = (patch: Partial<SitePageRecord>) => {
    if (!pagesMap || !currentPage) return;
    setPagesMap({
      ...pagesMap,
      [selectedSlug]: { ...currentPage, ...patch },
    });
  };

  const handleSave = async () => {
    if (!currentPage) return;
    setSaving(true);
    try {
      const { updatedAt: _u, ...rest } = currentPage;
      await adminSaveSitePage(rest, actor);
      setPreviewPage(selectedSlug, null);
      await refreshSiteConfig(true);
      showToast(`Saved "/${selectedSlug}" page to Firestore.`, 'success');
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout
      title="CMS pages editor"
      subtitle="Structured plain-text sections & FAQ editor (safe JSX rendering—no raw HTML injection)."
      action={
        <div className="flex flex-wrap gap-2">
          {previewActive && (
            <Button variant="ghost" size="sm" onClick={clearPreview}>
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Exit preview
            </Button>
          )}
          {currentPage && (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setPreviewPage(selectedSlug, currentPage);
                  showToast(`Live preview enabled for /${selectedSlug}.`, 'info');
                }}
              >
                <Eye className="w-4 h-4" aria-hidden="true" />
                Preview /{selectedSlug}
              </Button>
              <Button variant="accent" size="sm" loading={saving} onClick={handleSave}>
                <Save className="w-4 h-4" aria-hidden="true" />
                Save page
              </Button>
            </>
          )}
        </div>
      }
    >
      {/* Page Selector Pills */}
      <div className="flex flex-wrap gap-2">
        {PAGE_SLUGS.map((p) => (
          <button
            key={p.slug}
            type="button"
            onClick={() => setSelectedSlug(p.slug)}
            className={`px-3.5 py-2 rounded-[4px] text-xs font-semibold border cursor-pointer transition-colors ${
              selectedSlug === p.slug
                ? 'bg-[var(--ink)] text-[var(--paper)] border-[var(--ink)]'
                : 'bg-[var(--paper-elevated)] text-[var(--ink-soft)] border-[var(--stone)] hover:border-[var(--ink)]'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {loading || !currentPage ? (
        <div className="h-60 shimmer-stone rounded-[4px]" />
      ) : (
        <div className="space-y-6">
          {/* Page Header & SEO */}
          <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-base font-semibold text-[var(--ink)]">
                Header &amp; SEO metadata (/{currentPage.slug})
              </h2>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--ink)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={currentPage.published}
                  onChange={(e) => updateCurrent({ published: e.target.checked })}
                  className="w-4 h-4 accent-[var(--accent)]"
                />
                Published
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Eyebrow"
                value={currentPage.eyebrow}
                onChange={(e) => updateCurrent({ eyebrow: e.target.value })}
              />
              <Input
                label="Page title"
                value={currentPage.title}
                onChange={(e) => updateCurrent({ title: e.target.value })}
              />
            </div>

            <Textarea
              label="Intro summary"
              rows={2}
              value={currentPage.summary}
              onChange={(e) => updateCurrent({ summary: e.target.value })}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--stone)]">
              <Input
                label="SEO title"
                value={currentPage.seoTitle}
                onChange={(e) => updateCurrent({ seoTitle: e.target.value })}
              />
              <Input
                label="SEO description"
                value={currentPage.seoDescription}
                onChange={(e) => updateCurrent({ seoDescription: e.target.value })}
              />
            </div>
          </div>

          {/* Content Sections */}
          <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-[var(--ink)]">
                Structured sections ({currentPage.sections.length})
              </h2>
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  updateCurrent({
                    sections: [
                      ...currentPage.sections,
                      { id: `sec-${Date.now()}`, heading: 'New Section', body: '', bullets: [] },
                    ],
                  })
                }
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Add section
              </Button>
            </div>

            {currentPage.sections.map((sec, idx) => (
              <div
                key={sec.id || idx}
                className="p-4 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--muted)]">
                    Section {idx + 1}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      updateCurrent({
                        sections: currentPage.sections.filter((_, i) => i !== idx),
                      })
                    }
                    aria-label="Remove section"
                  >
                    <Trash2 className="w-4 h-4 text-[var(--danger)]" aria-hidden="true" />
                  </Button>
                </div>
                <Input
                  label="Heading"
                  value={sec.heading}
                  onChange={(e) => {
                    const next = [...currentPage.sections];
                    next[idx] = { ...sec, heading: e.target.value };
                    updateCurrent({ sections: next });
                  }}
                />
                <Textarea
                  label="Body text"
                  rows={3}
                  value={sec.body}
                  onChange={(e) => {
                    const next = [...currentPage.sections];
                    next[idx] = { ...sec, body: e.target.value };
                    updateCurrent({ sections: next });
                  }}
                />
                <Input
                  label="Bullet points (separate with | pipe)"
                  value={(sec.bullets || []).join(' | ')}
                  onChange={(e) => {
                    const next = [...currentPage.sections];
                    next[idx] = {
                      ...sec,
                      bullets: e.target.value
                        .split('|')
                        .map((b) => b.trim())
                        .filter(Boolean),
                    };
                    updateCurrent({ sections: next });
                  }}
                  placeholder="Point one | Point two | Point three"
                />
              </div>
            ))}
          </div>

          {/* FAQ Items (especially for /faq) */}
          {selectedSlug === 'faq' && (
            <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-[var(--ink)]">
                  FAQ items ({(currentPage.faqItems || []).length})
                </h2>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    updateCurrent({
                      faqItems: [
                        ...(currentPage.faqItems || []),
                        { id: `faq-${Date.now()}`, question: '', answer: '' },
                      ],
                    })
                  }
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Add question
                </Button>
              </div>

              {(currentPage.faqItems || []).map((faq, idx) => (
                <div
                  key={faq.id || idx}
                  className="p-4 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--muted)]">Q{idx + 1}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        updateCurrent({
                          faqItems: (currentPage.faqItems || []).filter((_, i) => i !== idx),
                        })
                      }
                      aria-label="Remove question"
                    >
                      <Trash2 className="w-4 h-4 text-[var(--danger)]" aria-hidden="true" />
                    </Button>
                  </div>
                  <Input
                    label="Question"
                    value={faq.question}
                    onChange={(e) => {
                      const next = [...(currentPage.faqItems || [])];
                      next[idx] = { ...faq, question: e.target.value };
                      updateCurrent({ faqItems: next });
                    }}
                  />
                  <Textarea
                    label="Answer"
                    rows={2}
                    value={faq.answer}
                    onChange={(e) => {
                      const next = [...(currentPage.faqItems || [])];
                      next[idx] = { ...faq, answer: e.target.value };
                      updateCurrent({ faqItems: next });
                    }}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </AdminLayout>
  );
}
