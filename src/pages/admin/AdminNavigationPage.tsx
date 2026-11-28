import { useEffect, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { fetchSiteSettings, saveSiteSettings } from '../../firebase/firestore';
import { getFriendlyFirestoreMessage } from '../../firebase/errors';
import { useAuth } from '../../context/AuthContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';
import { sanitizeSafeUrl } from '../../utils/listingLogic';
import type { NavLinkItem, SiteSettings } from '../../types';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { AdminLayout } from './AdminLayout';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/FormFields';

type MenuKey = 'headerLinks' | 'footerExploreLinks' | 'footerOwnerLinks';

const MENU_GROUPS: { key: MenuKey; title: string; subtitle: string }[] = [
  {
    key: 'headerLinks',
    title: 'Primary Header Navigation',
    subtitle: 'Top navigation bar links. Feature-gated routes hide automatically when disabled.',
  },
  {
    key: 'footerExploreLinks',
    title: 'Footer — Explore Column',
    subtitle: 'Discovery links shown in the website footer.',
  },
  {
    key: 'footerOwnerLinks',
    title: 'Footer — Owners & Help Column',
    subtitle: 'Owner tools, client forms, and support links shown in the footer.',
  },
];

export function AdminNavigationPage() {
  useDocumentTitle('Navigation Menus — Admin', 'Manage header and footer navigation links safely.');

  const { user } = useAuth();
  const { refreshSiteConfig } = useSiteConfig();
  const { showToast } = useToast();

  const [settings, setSettings] = useState<Omit<SiteSettings, 'updatedAt'> | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchSiteSettings()
      .then((res) => {
        const { updatedAt: _u, ...rest } = res.settings;
        setSettings(rest);
      })
      .catch((err) => showToast(getFriendlyFirestoreMessage(err), 'error'));
  }, [showToast]);

  const updateMenu = (key: MenuKey, nextLinks: NavLinkItem[]) => {
    if (!settings) return;
    setSettings({
      ...settings,
      navigation: {
        ...settings.navigation,
        [key]: nextLinks,
      },
    });
  };

  const handleSave = async () => {
    if (!settings) return;
    setSaving(true);
    try {
      const sanitizedNav = {
        headerLinks: settings.navigation.headerLinks.map((l, idx) => ({
          ...l,
          to: sanitizeSafeUrl(l.to) || '/',
          order: idx + 1,
        })),
        footerExploreLinks: settings.navigation.footerExploreLinks.map((l, idx) => ({
          ...l,
          to: sanitizeSafeUrl(l.to) || '/',
          order: idx + 1,
        })),
        footerOwnerLinks: settings.navigation.footerOwnerLinks.map((l, idx) => ({
          ...l,
          to: sanitizeSafeUrl(l.to) || '/',
          order: idx + 1,
        })),
      };
      await saveSiteSettings(
        { ...settings, navigation: sanitizedNav },
        user ? { uid: user.uid, email: user.email || '' } : undefined
      );
      await refreshSiteConfig(true);
      showToast('Navigation menus saved to Firestore.', 'success');
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout
      title="Navigation menus"
      subtitle="Add, rename, reorder, or toggle header and footer navigation links. All URLs are validated to block unsafe schemes."
      action={
        <Button variant="accent" size="sm" loading={saving} onClick={handleSave}>
          <Save className="w-4 h-4" aria-hidden="true" />
          Save menus
        </Button>
      }
    >
      {!settings ? (
        <div className="h-44 shimmer-stone rounded-[4px]" />
      ) : (
        <div className="space-y-6">
          {MENU_GROUPS.map((group) => {
            const links = settings.navigation[group.key] || [];
            return (
              <section
                key={group.key}
                className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-[var(--ink)]">{group.title}</h2>
                    <p className="text-xs text-[var(--muted)]">{group.subtitle}</p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      updateMenu(group.key, [
                        ...links,
                        {
                          id: `link-${Date.now()}`,
                          label: 'New Link',
                          to: '/properties',
                          enabled: true,
                          order: links.length + 1,
                        },
                      ])
                    }
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    Add link
                  </Button>
                </div>

                <div className="space-y-3">
                  {links.map((item, idx) => (
                    <div
                      key={item.id}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end p-3.5 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)]"
                    >
                      <div className="sm:col-span-4">
                        <Input
                          label="Label"
                          value={item.label}
                          onChange={(e) => {
                            const next = [...links];
                            next[idx] = { ...item, label: e.target.value };
                            updateMenu(group.key, next);
                          }}
                        />
                      </div>
                      <div className="sm:col-span-5">
                        <Input
                          label="Path or HTTPS URL"
                          value={item.to}
                          onChange={(e) => {
                            const next = [...links];
                            next[idx] = { ...item, to: e.target.value };
                            updateMenu(group.key, next);
                          }}
                          placeholder="/properties?type=sale"
                        />
                      </div>
                      <div className="sm:col-span-2 flex items-center h-11">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--ink)] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={item.enabled}
                            onChange={(e) => {
                              const next = [...links];
                              next[idx] = { ...item, enabled: e.target.checked };
                              updateMenu(group.key, next);
                            }}
                            className="w-4 h-4 accent-[var(--accent)]"
                          />
                          Enabled
                        </label>
                      </div>
                      <div className="sm:col-span-1 flex items-center justify-end h-11">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => updateMenu(group.key, links.filter((_, i) => i !== idx))}
                          aria-label={`Remove ${item.label}`}
                        >
                          <Trash2 className="w-4 h-4 text-[var(--danger)]" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </AdminLayout>
  );
}
