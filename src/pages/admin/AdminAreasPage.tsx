import React, { useEffect, useMemo, useState } from 'react';
import { Database, Edit3, Plus, Star, Trash2 } from 'lucide-react';
import {
  adminDeleteLocality,
  adminSaveLocality,
  adminSeedCitiesAndLocalities,
  subscribeAdminCities,
  subscribeAdminLocalities,
} from '../../firebase/firestore';
import { getFriendlyFirestoreMessage } from '../../firebase/errors';
import { useAuth } from '../../context/AuthContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';
import { slugify } from '../../utils/listingLogic';
import type { CityRecord, LocalityRecord } from '../../types';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { AdminLayout } from './AdminLayout';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormFields';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';

export function AdminAreasPage() {
  useDocumentTitle(
    'Manage Localities & Areas — Admin',
    'Create, edit, enable, feature, and link localities to parent cities.'
  );

  const { user } = useAuth();
  const { refreshSiteConfig } = useSiteConfig();
  const { showToast } = useToast();
  const actor = user ? { uid: user.uid, email: user.email || '' } : undefined;

  const [cities, setCities] = useState<CityRecord[]>([]);
  const [localities, setLocalities] = useState<LocalityRecord[]>([]);
  const [cityFilter, setCityFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const [editing, setEditing] = useState<Omit<LocalityRecord, 'updatedAt'> | null>(null);
  const [postalText, setPostalText] = useState('');
  const [highlightsText, setHighlightsText] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<LocalityRecord | null>(null);

  useEffect(() => {
    setLoading(true);
    const unsubCities = subscribeAdminCities(
      (cData) => setCities(cData),
      (err) => showToast(getFriendlyFirestoreMessage(err), 'error')
    );
    const unsubLocalities = subscribeAdminLocalities(
      (lData) => {
        setLocalities(lData);
        setLoading(false);
      },
      (err) => {
        showToast(getFriendlyFirestoreMessage(err), 'error');
        setLoading(false);
      }
    );
    return () => {
      unsubCities();
      unsubLocalities();
    };
  }, [showToast]);

  const filtered = useMemo(() => {
    if (cityFilter === 'all') return localities;
    return localities.filter((l) => l.citySlug === cityFilter);
  }, [localities, cityFilter]);

  const openEditor = (loc?: LocalityRecord) => {
    if (loc) {
      const { updatedAt: _u, ...rest } = loc;
      setEditing(rest);
      setPostalText(loc.postalCodes.join(', '));
      setHighlightsText(loc.highlights.join(', '));
      return;
    }
    const defaultCity = cities.find((c) => c.slug === cityFilter) || cities[0];
    if (!defaultCity) {
      showToast('Add a city before creating a locality.', 'error');
      return;
    }
    setEditing({
      id: '',
      cityId: defaultCity.id,
      citySlug: defaultCity.slug,
      name: '',
      slug: '',
      postalCodes: [],
      description: '',
      highlights: [],
      enabled: true,
      featured: false,
      displayOrder: 10,
      isSample: false,
    });
    setPostalText('');
    setHighlightsText('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!editing.citySlug || editing.name.trim().length < 2) {
      showToast('Select a parent city and enter a locality name.', 'error');
      return;
    }
    const parentCity = cities.find((c) => c.slug === editing.citySlug);
    const slug = editing.slug.trim() || slugify(editing.name);

    setSaving(true);
    try {
      await adminSaveLocality(
        {
          ...editing,
          id: editing.id || `loc-${editing.citySlug}-${slug}`,
          cityId: parentCity?.id || editing.cityId || `city-${editing.citySlug}`,
          slug,
          postalCodes: postalText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          highlights: highlightsText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        },
        actor
      );
      await refreshSiteConfig(true);
      setEditing(null);
      showToast(`Saved locality "${editing.name}".`, 'success');
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickToggle = async (loc: LocalityRecord, field: 'enabled' | 'featured') => {
    try {
      const { updatedAt: _u, ...rest } = loc;
      await adminSaveLocality({ ...rest, [field]: !loc[field] }, actor);
      setLocalities((prev) =>
        prev.map((l) => (l.id === loc.id ? { ...l, [field]: !loc[field] } : l))
      );
      await refreshSiteConfig(true);
      showToast(`Updated ${loc.name}.`, 'success');
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminDeleteLocality(deleteTarget.id, actor);
      setLocalities((prev) => prev.filter((l) => l.id !== deleteTarget.id));
      await refreshSiteConfig(true);
      setDeleteTarget(null);
      showToast('Locality deleted.', 'info');
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const res = await adminSeedCitiesAndLocalities(actor);
      await refreshSiteConfig(true);
      showToast(`Seeded ${res.cities} cities and ${res.localities} localities (including 8 Hyderabad areas).`, 'success');
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <AdminLayout
      title="Localities & areas management"
      subtitle="Every locality belongs to a parent city. Selecting a city on the public site strictly filters dropdowns to its enabled localities."
      action={
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" loading={seeding} onClick={handleSeed}>
            <Database className="w-4 h-4" aria-hidden="true" />
            Seed Hyderabad &amp; starter areas
          </Button>
          <Button variant="accent" size="sm" onClick={() => openEditor()}>
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add locality
          </Button>
        </div>
      }
    >
      {/* City Filter */}
      <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <label htmlFor="admin-area-city-filter" className="text-xs font-semibold text-[var(--muted)] uppercase">
            Filter by parent city
          </label>
          <select
            id="admin-area-city-filter"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="h-9 px-3 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-sm text-[var(--ink)]"
          >
            <option value="all">All cities ({localities.length})</option>
            {cities.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name} ({localities.filter((l) => l.citySlug === c.slug).length})
              </option>
            ))}
          </select>
        </div>
        <span className="text-xs text-[var(--muted)] tabular-nums">
          Showing {filtered.length} localit{filtered.length === 1 ? 'y' : 'ies'}
        </span>
      </div>

      <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[var(--stone)] text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Locality &amp; URL</th>
              <th className="px-4 py-3">Parent City</th>
              <th className="px-4 py-3">Postal Codes</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--stone)]">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-[var(--muted)]">
                  Loading localities…
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-sm text-[var(--muted)]">
                  No localities in Firestore yet. Click “Seed Hyderabad &amp; starter areas” or add
                  one manually.
                </td>
              </tr>
            ) : (
              filtered.map((loc) => (
                <tr key={loc.id} className="hover:bg-[var(--paper)]/60">
                  <td className="px-4 py-3.5 font-mono-num text-xs text-[var(--muted)]">
                    {loc.displayOrder}
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-[var(--ink)]">{loc.name}</p>
                    <p className="text-xs font-mono-num text-[var(--muted)]">
                      /areas/{loc.citySlug}/{loc.slug}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-xs font-medium text-[var(--ink-soft)] capitalize">
                    {cities.find((c) => c.slug === loc.citySlug)?.name || loc.citySlug}
                  </td>
                  <td className="px-4 py-3.5 text-xs font-mono-num text-[var(--muted)]">
                    {loc.postalCodes.join(', ') || '—'}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleQuickToggle(loc, 'enabled')}
                        className={`px-2.5 py-1 rounded-[3px] text-xs font-semibold border cursor-pointer ${
                          loc.enabled
                            ? 'bg-[var(--success-soft)] text-[var(--success)] border-[var(--success)]/30'
                            : 'bg-[var(--paper)] text-[var(--muted)] border-[var(--stone)]'
                        }`}
                      >
                        {loc.enabled ? 'Enabled' : 'Disabled'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleQuickToggle(loc, 'featured')}
                        className={`px-2 py-1 rounded-[3px] text-xs border inline-flex items-center gap-1 cursor-pointer ${
                          loc.featured
                            ? 'border-[var(--copper)] text-[var(--copper)] bg-[var(--copper-soft)]/40'
                            : 'border-[var(--stone)] text-[var(--muted)]'
                        }`}
                      >
                        <Star className="w-3 h-3" aria-hidden="true" />
                        {loc.featured ? 'Featured' : 'Std'}
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditor(loc)}
                        aria-label={`Edit ${loc.name}`}
                      >
                        <Edit3 className="w-4 h-4" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleteTarget(loc)}
                        aria-label={`Delete ${loc.name}`}
                      >
                        <Trash2 className="w-4 h-4 text-[var(--danger)]" aria-hidden="true" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Locality Modal */}
      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.id ? `Edit ${editing.name}` : 'Add locality'}
        size="lg"
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Parent city"
                required
                value={editing.citySlug}
                onChange={(e) => {
                  const chosen = cities.find((c) => c.slug === e.target.value);
                  setEditing({
                    ...editing,
                    citySlug: e.target.value,
                    cityId: chosen?.id || `city-${e.target.value}`,
                  });
                }}
              >
                {cities.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name} ({c.state})
                  </option>
                ))}
              </Select>

              <Input
                label="Display order"
                type="number"
                value={editing.displayOrder}
                onChange={(e) => setEditing({ ...editing, displayOrder: Number(e.target.value) })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Locality / Area name"
                required
                value={editing.name}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    name: e.target.value,
                    slug: editing.id ? editing.slug : slugify(e.target.value),
                  })
                }
                placeholder="Jubilee Hills"
              />
              <Input
                label="URL slug"
                required
                value={editing.slug}
                onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })}
                placeholder="jubilee-hills"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Postal / PIN codes (comma-separated)"
                value={postalText}
                onChange={(e) => setPostalText(e.target.value)}
                placeholder="500033, 500096"
              />
              <Input
                label="Highlights (comma-separated)"
                value={highlightsText}
                onChange={(e) => setHighlightsText(e.target.value)}
                placeholder="Metro access, IT corridor, Parks"
              />
            </div>

            <Textarea
              label="Locality description"
              rows={3}
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
            />

            <div className="flex flex-wrap gap-6 pt-1">
              <label className="inline-flex items-center gap-2 text-sm text-[var(--ink)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.enabled}
                  onChange={(e) => setEditing({ ...editing, enabled: e.target.checked })}
                  className="w-4 h-4 accent-[var(--accent)]"
                />
                Enabled in city dropdown
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-[var(--ink)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.featured}
                  onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                  className="w-4 h-4 accent-[var(--accent)]"
                />
                Featured area chip
              </label>
            </div>

            <div className="pt-4 border-t border-[var(--stone)] flex justify-end gap-2.5">
              <Button variant="secondary" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="accent" loading={saving}>
                Save locality
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete locality?"
        description={`Remove "${deleteTarget?.name}" from active localities?`}
        confirmLabel="Delete locality"
      />
    </AdminLayout>
  );
}
