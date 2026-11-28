import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Database, Edit3, ExternalLink, Lock, ShieldCheck } from 'lucide-react';
import {
  adminFetchAllFormConfigs,
  adminSaveFormConfig,
  adminSeedDefaultForms,
} from '../../firebase/firestore';
import { getFriendlyFirestoreMessage } from '../../firebase/errors';
import { useAuth } from '../../context/AuthContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';
import type { FormAccessLevel, FormConfigRecord, FormMode } from '../../types';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { AdminLayout } from './AdminLayout';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input, Select, Textarea } from '../../components/ui/FormFields';

const ACCESS_LABELS: Record<FormAccessLevel, string> = {
  public: 'Public (Clients & Visitors)',
  signed_in: 'Signed-in Users',
  owner: 'Owners, Staff & Admin',
  staff: 'Staff & Admin Only',
  admin: 'Admin Only',
};

const MODE_LABELS: Record<FormMode, string> = {
  both: 'Online Submission + Printable',
  interactive: 'Online Submission Only',
  printable: 'Printable Template Only',
};

export function AdminFormsCatalogPage() {
  useDocumentTitle('Forms & Templates Catalog — Admin');

  const { user } = useAuth();
  const { refreshSiteConfig } = useSiteConfig();
  const { showToast } = useToast();

  const [forms, setForms] = useState<FormConfigRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [editing, setEditing] = useState<FormConfigRecord | null>(null);

  const actor = user ? { uid: user.uid, email: user.email || '' } : undefined;

  const loadForms = async () => {
    setLoading(true);
    try {
      const data = await adminFetchAllFormConfigs();
      setForms(data);
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadForms();
  }, []);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const count = await adminSeedDefaultForms(actor);
      await loadForms();
      await refreshSiteConfig();
      showToast(`Seeded ${count} governed form definitions to Firestore.`, 'success');
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleQuickToggle = async (form: FormConfigRecord) => {
    setSaving(true);
    try {
      const { updatedAt: _u, ...payload } = { ...form, enabled: !form.enabled };
      await adminSaveFormConfig(payload, actor);
      setForms((prev) =>
        prev.map((item) => (item.id === form.id ? { ...item, enabled: !form.enabled } : item))
      );
      await refreshSiteConfig();
      showToast(
        `${form.shortTitle} ${!form.enabled ? 'enabled' : 'disabled'}.`,
        'success'
      );
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!editing) return;
    if (!editing.title.trim()) {
      showToast('Form title is required.', 'error');
      return;
    }
    setSaving(true);
    try {
      const { updatedAt: _u, ...payload } = editing;
      await adminSaveFormConfig(payload, actor);
      setForms((prev) =>
        prev
          .map((item) => (item.id === editing.id ? editing : item))
          .sort((a, b) => a.displayOrder - b.displayOrder)
      );
      await refreshSiteConfig();
      setEditing(null);
      showToast(`Saved governance settings for "${editing.shortTitle}".`, 'success');
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout
      title="Forms & Templates Governance"
      subtitle="Control access levels, public visibility, submission collection, version labels, data notices, and printable disclaimers for every form."
      action={
        <div className="flex items-center gap-2">
          <Link to="/admin/submissions">
            <Button variant="secondary" size="sm">
              View submissions
            </Button>
          </Link>
          <Button variant="accent" size="sm" loading={seeding} onClick={() => void handleSeed()}>
            <Database className="w-4 h-4" aria-hidden="true" />
            Seed default forms
          </Button>
        </div>
      }
    >
      <div className="p-4 rounded-[4px] border border-[var(--stone)] bg-[var(--paper-elevated)] flex items-start gap-3 text-xs text-[var(--muted)]">
        <ShieldCheck className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          <strong className="text-[var(--ink)]">Governance default:</strong> Only client-facing
          forms (Property Visiting, Tenant Registration, Owner Property Details) are public. HR and
          internal operational templates (Employee Application, Joining, Appointment Letter,
          Employment Agreement, Job Description, Brokerage Receipt, Property Inspection) stay
          restricted to <strong className="text-[var(--ink)]">staff</strong> or{' '}
          <strong className="text-[var(--ink)]">admin</strong> accounts and redirect anonymous
          visitors to sign in.
        </p>
      </div>

      {loading ? (
        <div className="h-64 rounded-[4px] shimmer-stone" />
      ) : (
        <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--stone)] text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
                <th className="px-4 py-3">Form</th>
                <th className="px-4 py-3">Access level</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3">Version</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--stone)]">
              {forms.map((form) => (
                <tr key={form.id} className="hover:bg-[var(--paper)]/60">
                  <td className="px-4 py-3.5 min-w-[220px]">
                    <p className="font-semibold text-[var(--ink)]">{form.title}</p>
                    <p className="text-xs text-[var(--muted)] mt-0.5">
                      /forms/{form.slug} · Ref prefix:{' '}
                      <span className="font-mono-num">{form.referencePrefix}</span>
                    </p>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] text-[11px] font-semibold ${
                        form.accessLevel === 'public'
                          ? 'bg-[var(--success-soft)] text-[var(--success)]'
                          : 'bg-[var(--stone)]/60 text-[var(--ink)]'
                      }`}
                    >
                      {form.accessLevel !== 'public' && (
                        <Lock className="w-3 h-3" aria-hidden="true" />
                      )}
                      {ACCESS_LABELS[form.accessLevel]}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[var(--ink-soft)] whitespace-nowrap">
                    {MODE_LABELS[form.mode]}
                  </td>
                  <td className="px-4 py-3.5 text-xs font-mono-num text-[var(--muted)]">
                    v{form.version}
                  </td>
                  <td className="px-4 py-3.5">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleQuickToggle(form)}
                      className={`h-7 px-2.5 rounded-[3px] text-xs font-semibold border cursor-pointer transition-colors ${
                        form.enabled
                          ? 'border-[var(--success)]/40 bg-[var(--success-soft)] text-[var(--success)]'
                          : 'border-[var(--stone)] bg-[var(--paper)] text-[var(--muted)]'
                      }`}
                    >
                      {form.enabled ? 'Enabled' : 'Disabled'}
                    </button>
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <Link
                        to={`/forms/${form.slug}`}
                        aria-label={`Open ${form.title}`}
                        className="h-8 w-8 rounded-[4px] border border-[var(--stone)] inline-flex items-center justify-center text-[var(--ink-soft)] hover:text-[var(--ink)] hover:border-[var(--ink)]"
                      >
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setEditing({ ...form })}
                        aria-label={`Configure ${form.title}`}
                        className="h-8 px-2.5 rounded-[4px] border border-[var(--stone)] text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        Edit
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit Form Modal */}
      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing ? `Configure: ${editing.shortTitle}` : ''}
        size="lg"
      >
        {editing && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Display title"
                required
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              />
              <Input
                label="Short title"
                required
                value={editing.shortTitle}
                onChange={(e) => setEditing({ ...editing, shortTitle: e.target.value })}
              />
              <Select
                label="Access level"
                value={editing.accessLevel}
                onChange={(e) =>
                  setEditing({ ...editing, accessLevel: e.target.value as FormAccessLevel })
                }
              >
                <option value="public">Public (Visible on /forms without login)</option>
                <option value="signed_in">Signed-in users only</option>
                <option value="owner">Owners, Staff &amp; Admin</option>
                <option value="staff">Staff &amp; Admin only</option>
                <option value="admin">Admin only</option>
              </Select>
              <Select
                label="Document mode"
                value={editing.mode}
                onChange={(e) => setEditing({ ...editing, mode: e.target.value as FormMode })}
              >
                <option value="both">Interactive + Printable</option>
                <option value="interactive">Interactive Online Only</option>
                <option value="printable">Printable Template Only</option>
              </Select>
              <Input
                label="Version label"
                value={editing.version}
                onChange={(e) => setEditing({ ...editing, version: e.target.value })}
                placeholder="2.0"
              />
              <Input
                label="Display order"
                type="number"
                value={String(editing.displayOrder)}
                onChange={(e) =>
                  setEditing({ ...editing, displayOrder: Number(e.target.value || 1) })
                }
              />
            </div>

            <Textarea
              label="Description"
              rows={2}
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
            />

            <Textarea
              label="Data handling notice"
              rows={2}
              value={editing.dataNotice}
              onChange={(e) => setEditing({ ...editing, dataNotice: e.target.value })}
            />

            <Input
              label="Retention policy"
              value={editing.retentionPolicy}
              onChange={(e) => setEditing({ ...editing, retentionPolicy: e.target.value })}
            />

            <Textarea
              label="Legal / template disclaimer"
              rows={2}
              value={editing.legalDisclaimer}
              onChange={(e) => setEditing({ ...editing, legalDisclaimer: e.target.value })}
            />

            <div className="flex flex-wrap items-center gap-6 pt-2">
              <label className="inline-flex items-center gap-2 text-sm text-[var(--ink)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.enabled}
                  onChange={(e) => setEditing({ ...editing, enabled: e.target.checked })}
                  className="w-4 h-4 accent-[var(--accent)]"
                />
                Form enabled
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-[var(--ink)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.collectsSubmissions}
                  onChange={(e) =>
                    setEditing({ ...editing, collectsSubmissions: e.target.checked })
                  }
                  className="w-4 h-4 accent-[var(--accent)]"
                />
                Collect online submissions in Firestore
              </label>
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-[var(--stone)]">
              <Button variant="secondary" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button variant="accent" loading={saving} onClick={() => void handleSaveEdit()}>
                Save form configuration
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </AdminLayout>
  );
}
