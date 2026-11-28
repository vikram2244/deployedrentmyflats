import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Eye, RotateCcw, Save } from 'lucide-react';
import {
  adminFetchAllHomepageSections,
  adminSaveHomepageSection,
} from '../../firebase/firestore';
import { getFriendlyFirestoreMessage } from '../../firebase/errors';
import { useAuth } from '../../context/AuthContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';
import type { HomepageSectionRecord } from '../../types';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { AdminLayout } from './AdminLayout';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/FormFields';

export function AdminHomepagePage() {
  useDocumentTitle('Homepage Sections — Admin', 'Reorder, edit, enable, and live-preview homepage sections.');

  const { user } = useAuth();
  const { refreshSiteConfig, previewActive, setPreviewSections, clearPreview } = useSiteConfig();
  const { showToast } = useToast();
  const actor = user ? { uid: user.uid, email: user.email || '' } : undefined;

  const [sections, setSections] = useState<HomepageSectionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLoading(true);
    adminFetchAllHomepageSections()
      .then((data) => setSections([...data].sort((a, b) => a.displayOrder - b.displayOrder)))
      .catch((err) => showToast(getFriendlyFirestoreMessage(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const updateSection = (id: string, patch: Partial<HomepageSectionRecord>) => {
    setSections((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const moveSection = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    setSections(copy.map((s, idx) => ({ ...s, displayOrder: idx + 1 })));
  };

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      await Promise.all(
        sections.map((sec, idx) => {
          const { updatedAt: _u, ...rest } = sec;
          return adminSaveHomepageSection({ ...rest, displayOrder: idx + 1 }, actor);
        })
      );
      clearPreview();
      await refreshSiteConfig(true);
      showToast('Homepage sections saved and published.', 'success');
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout
      title="Homepage sections"
      subtitle="Enable, disable, reorder, and edit copy for every homepage band."
      action={
        <div className="flex flex-wrap gap-2">
          {previewActive && (
            <Button variant="ghost" size="sm" onClick={clearPreview}>
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Exit preview
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setPreviewSections(sections);
              showToast('Homepage preview active! Open Home to inspect before saving.', 'info');
            }}
          >
            <Eye className="w-4 h-4" aria-hidden="true" />
            Preview
          </Button>
          <Button variant="accent" size="sm" loading={saving} onClick={handleSaveAll}>
            <Save className="w-4 h-4" aria-hidden="true" />
            Save all sections
          </Button>
        </div>
      }
    >
      {loading ? (
        <div className="h-44 shimmer-stone rounded-[4px]" />
      ) : (
        <div className="space-y-4">
          {sections.map((sec, idx) => (
            <div
              key={sec.id}
              className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--stone)]">
                <div className="flex items-center gap-3">
                  <span className="font-mono-num text-xs font-semibold px-2 py-0.5 rounded-[3px] bg-[var(--paper)] border border-[var(--stone)]">
                    #{idx + 1}
                  </span>
                  <span className="text-sm font-semibold text-[var(--ink)]">{sec.type}</span>
                </div>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)] cursor-pointer mr-2">
                    <input
                      type="checkbox"
                      checked={sec.enabled}
                      onChange={(e) => updateSection(sec.id, { enabled: e.target.checked })}
                      className="w-4 h-4 accent-[var(--accent)]"
                    />
                    Visible
                  </label>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={idx === 0}
                    onClick={() => moveSection(idx, -1)}
                    aria-label="Move section up"
                  >
                    <ArrowUp className="w-4 h-4" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={idx === sections.length - 1}
                    onClick={() => moveSection(idx, 1)}
                    aria-label="Move section down"
                  >
                    <ArrowDown className="w-4 h-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Eyebrow"
                  value={sec.eyebrow}
                  onChange={(e) => updateSection(sec.id, { eyebrow: e.target.value })}
                />
                <Input
                  label="Section title"
                  value={sec.title}
                  onChange={(e) => updateSection(sec.id, { title: e.target.value })}
                />
              </div>

              <Textarea
                label="Subtitle"
                rows={2}
                value={sec.subtitle}
                onChange={(e) => updateSection(sec.id, { subtitle: e.target.value })}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="CTA label"
                  value={sec.ctaLabel}
                  onChange={(e) => updateSection(sec.id, { ctaLabel: e.target.value })}
                />
                <Input
                  label="CTA URL"
                  value={sec.ctaUrl}
                  onChange={(e) => updateSection(sec.id, { ctaUrl: e.target.value })}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
