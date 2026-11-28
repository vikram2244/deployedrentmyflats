import React, { useEffect, useState } from 'react';
import { Database, Edit3, Plus, Star, Trash2 } from 'lucide-react';
import {
  adminDeleteCity,
  adminSaveCity,
  adminSeedCitiesAndLocalities,
  subscribeAdminCities,
} from '../../firebase/firestore';
import { getFriendlyFirestoreMessage } from '../../firebase/errors';
import { useAuth } from '../../context/AuthContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';
import { slugify } from '../../utils/listingLogic';
import type { CityRecord } from '../../types';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { AdminLayout } from './AdminLayout';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/FormFields';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';

function createEmptyCity(): Omit<CityRecord, 'updatedAt'> {
  return {
    id: '',
    name: '',
    slug: '',
    state: '',
    country: 'India',
    description: '',
    seoTitle: '',
    seoDescription: '',
    heroImageUrl: '/images/flat-1.jpg',
    enabled: true,
    featured: false,
    displayOrder: 10,
    isSample: false,
  };
}

export function AdminCitiesPage() {
  useDocumentTitle('Manage Cities — Admin', 'Create, edit, enable, feature, and order active cities.');

  const { user } = useAuth();
  const { refreshSiteConfig } = useSiteConfig();
  const { showToast } = useToast();
  const actor = user ? { uid: user.uid, email: user.email || '' } : undefined;

  const [cities, setCities] = useState<CityRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [editing, setEditing] = useState<Omit<CityRecord, 'updatedAt'> | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CityRecord | null>(null);

  useEffect(() => {
    setLoading(true);
    return subscribeAdminCities(
      (data) => {
        setCities(data);
        setLoading(false);
      },
      (err) => {
        showToast(getFriendlyFirestoreMessage(err), 'error');
        setLoading(false);
      }
    );
  }, [showToast]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (editing.name.trim().length < 2) {
      showToast('Enter a valid city name.', 'error');
      return;
    }
    setSaving(true);
    try {
      const slug = editing.slug.trim() || slugify(editing.name);
      await adminSaveCity(
        {
          ...editing,
          id: editing.id || `city-${slug}`,
          slug,
        },
        actor
      );
      await refreshSiteConfig(true);
      setEditing(null);
      showToast(`Saved city "${editing.name}".`, 'success');
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickToggle = async (city: CityRecord, field: 'enabled' | 'featured') => {
    try {
      const { updatedAt: _u, ...rest } = city;
      await adminSaveCity({ ...rest, [field]: !city[field] }, actor);
      setCities((prev) =>
        prev.map((c) => (c.id === city.id ? { ...c, [field]: !city[field] } : c))
      );
      await refreshSiteConfig(true);
      showToast(`Updated ${city.name}.`, 'success');
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminDeleteCity(deleteTarget.id, actor);
      setCities((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      await refreshSiteConfig(true);
      setDeleteTarget(null);
      showToast('City deleted.', 'info');
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const res = await adminSeedCitiesAndLocalities(actor);
      await refreshSiteConfig(true);
      showToast(`Seeded ${res.cities} cities and ${res.localities} localities (including 8 Hyderabad localities).`, 'success');
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <AdminLayout
      title="Cities management"
      subtitle="Add, edit, disable, reorder, or feature cities. Only enabled cities appear in public dropdowns and city landing pages."
      action={
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" loading={seeding} onClick={handleSeed}>
            <Database className="w-4 h-4" aria-hidden="true" />
            Seed starter cities &amp; areas
          </Button>
          <Button variant="accent" size="sm" onClick={() => setEditing(createEmptyCity())}>
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add city
          </Button>
        </div>
      }
    >
      <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[var(--stone)] text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">City &amp; Slug</th>
              <th className="px-4 py-3">Region</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--stone)]">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-sm text-[var(--muted)]">
                  Loading cities…
                </td>
              </tr>
            ) : cities.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-sm text-[var(--muted)]">
                  No cities stored in Firestore yet. Click “Seed starter cities &amp; areas” or “Add
                  city”.
                </td>
              </tr>
            ) : (
              cities.map((city) => (
                <tr key={city.id} className="hover:bg-[var(--paper)]/60">
                  <td className="px-4 py-3.5 font-mono-num text-xs text-[var(--muted)]">
                    {city.displayOrder}
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-[var(--ink)]">{city.name}</p>
                    <p className="text-xs font-mono-num text-[var(--muted)]">/cities/{city.slug}</p>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[var(--ink-soft)]">
                    {city.state}, {city.country}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleQuickToggle(city, 'enabled')}
                        className={`px-2.5 py-1 rounded-[3px] text-xs font-semibold border cursor-pointer ${
                          city.enabled
                            ? 'bg-[var(--success-soft)] text-[var(--success)] border-[var(--success)]/30'
                            : 'bg-[var(--paper)] text-[var(--muted)] border-[var(--stone)]'
                        }`}
                      >
                        {city.enabled ? 'Enabled' : 'Disabled'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleQuickToggle(city, 'featured')}
                        className={`px-2 py-1 rounded-[3px] text-xs border inline-flex items-center gap-1 cursor-pointer ${
                          city.featured
                            ? 'border-[var(--copper)] text-[var(--copper)] bg-[var(--copper-soft)]/40'
                            : 'border-[var(--stone)] text-[var(--muted)]'
                        }`}
                      >
                        <Star className="w-3 h-3" aria-hidden="true" />
                        {city.featured ? 'Featured' : 'Standard'}
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const { updatedAt: _u, ...rest } = city;
                          setEditing(rest);
                        }}
                        aria-label={`Edit ${city.name}`}
                      >
                        <Edit3 className="w-4 h-4" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleteTarget(city)}
                        aria-label={`Delete ${city.name}`}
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

      {/* Add / Edit City Modal */}
      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.id ? `Edit ${editing.name}` : 'Add city'}
        size="lg"
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="City name"
                required
                value={editing.name}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    name: e.target.value,
                    slug: editing.id ? editing.slug : slugify(e.target.value),
                  })
                }
                placeholder="Hyderabad"
              />
              <Input
                label="URL slug"
                required
                value={editing.slug}
                onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })}
                placeholder="hyderabad"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="State / Region"
                required
                value={editing.state}
                onChange={(e) => setEditing({ ...editing, state: e.target.value })}
                placeholder="Telangana"
              />
              <Input
                label="Country"
                required
                value={editing.country}
                onChange={(e) => setEditing({ ...editing, country: e.target.value })}
                placeholder="India"
              />
              <Input
                label="Display order"
                type="number"
                value={editing.displayOrder}
                onChange={(e) => setEditing({ ...editing, displayOrder: Number(e.target.value) })}
              />
            </div>

            <Textarea
              label="Market description"
              rows={3}
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
            />

            <Input
              label="Hero image URL"
              value={editing.heroImageUrl}
              onChange={(e) => setEditing({ ...editing, heroImageUrl: e.target.value })}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="SEO title"
                value={editing.seoTitle}
                onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })}
              />
              <Input
                label="SEO description"
                value={editing.seoDescription}
                onChange={(e) => setEditing({ ...editing, seoDescription: e.target.value })}
              />
            </div>

            <div className="flex flex-wrap gap-6 pt-1">
              <label className="inline-flex items-center gap-2 text-sm text-[var(--ink)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.enabled}
                  onChange={(e) => setEditing({ ...editing, enabled: e.target.checked })}
                  className="w-4 h-4 accent-[var(--accent)]"
                />
                Enabled on public site
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-[var(--ink)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.featured}
                  onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                  className="w-4 h-4 accent-[var(--accent)]"
                />
                Featured on homepage
              </label>
            </div>

            <div className="pt-4 border-t border-[var(--stone)] flex justify-end gap-2.5">
              <Button variant="secondary" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="accent" loading={saving}>
                Save city
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete city?"
        description={`Remove "${deleteTarget?.name}" from active cities? Existing listings retain their text city label.`}
        confirmLabel="Delete city"
      />
    </AdminLayout>
  );
}
