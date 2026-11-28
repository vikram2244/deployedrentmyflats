import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Image as ImageIcon, Trash2, Upload } from 'lucide-react';
import {
  adminDeleteMediaAsset,
  adminSaveMediaAsset,
  adminUpdateMediaAltText,
  subscribeAdminMediaAssets,
} from '../../firebase/firestore';
import { deleteSiteMediaFile, uploadSiteMediaFile } from '../../firebase/storage';
import { getFriendlyFirestoreMessage } from '../../firebase/errors';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type { MediaAssetRecord } from '../../types';
import { formatDate } from '../../utils/format';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { AdminLayout } from './AdminLayout';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { ConfirmDialog } from '../../components/ui/Modal';
import { SafeImage } from '../../components/ui/SafeImage';

const CATEGORIES: Array<{ value: MediaAssetRecord['category']; label: string }> = [
  { value: 'logo', label: 'Brand / Logo' },
  { value: 'hero', label: 'Hero Banner' },
  { value: 'city', label: 'City / Locality' },
  { value: 'page', label: 'CMS Page' },
  { value: 'listing', label: 'Listing Media' },
  { value: 'other', label: 'Other' },
];

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function AdminMediaPage() {
  useDocumentTitle('Media Library — Admin');

  const { user } = useAuth();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [assets, setAssets] = useState<MediaAssetRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<'all' | MediaAssetRecord['category']>('all');
  const [uploadCategory, setUploadCategory] = useState<MediaAssetRecord['category']>('logo');
  const [uploadAlt, setUploadAlt] = useState('');
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingAltId, setEditingAltId] = useState<string | null>(null);
  const [editingAltValue, setEditingAltValue] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<MediaAssetRecord | null>(null);
  const [busy, setBusy] = useState(false);

  const actor = user ? { uid: user.uid, email: user.email || '' } : undefined;

  useEffect(() => {
    setLoading(true);
    return subscribeAdminMediaAssets(
      (data) => {
        setAssets(data);
        setLoading(false);
      },
      (err) => {
        showToast(getFriendlyFirestoreMessage(err), 'error');
        setLoading(false);
      }
    );
  }, [showToast]);

  const filtered = useMemo(() => {
    if (categoryFilter === 'all') return assets;
    return assets.filter((a) => a.category === categoryFilter);
  }, [assets, categoryFilter]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploadProgress(5);
    try {
      const { url, storagePath } = await uploadSiteMediaFile(user.uid, file, (pct) => {
        setUploadProgress(pct);
      });
      const id = await adminSaveMediaAsset(
        {
          name: file.name,
          url,
          storagePath,
          altText: uploadAlt.trim() || file.name.replace(/\.[^.]+$/, ''),
          category: uploadCategory,
          contentType: file.type,
          sizeBytes: file.size,
          uploadedByUid: user.uid,
        },
        actor
      );
      setAssets((prev) => [
        {
          id,
          name: file.name,
          url,
          storagePath,
          altText: uploadAlt.trim() || file.name.replace(/\.[^.]+$/, ''),
          category: uploadCategory,
          contentType: file.type,
          sizeBytes: file.size,
          uploadedByUid: user.uid,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      setUploadAlt('');
      showToast(`Uploaded "${file.name}" to Firebase Storage.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setUploadProgress(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleCopyUrl = async (asset: MediaAssetRecord) => {
    try {
      await navigator.clipboard.writeText(asset.url);
      setCopiedId(asset.id);
      showToast('Asset URL copied to clipboard.', 'info');
      window.setTimeout(() => setCopiedId((curr) => (curr === asset.id ? null : curr)), 2000);
    } catch {
      showToast('Could not copy automatically. Select and copy the URL manually.', 'error');
    }
  };

  const handleSaveAlt = async (mediaId: string) => {
    setBusy(true);
    try {
      await adminUpdateMediaAltText(mediaId, editingAltValue);
      setAssets((prev) =>
        prev.map((a) => (a.id === mediaId ? { ...a, altText: editingAltValue.trim() } : a))
      );
      setEditingAltId(null);
      showToast('Alt text updated.', 'success');
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await deleteSiteMediaFile(deleteTarget.storagePath);
      await adminDeleteMediaAsset(deleteTarget.id);
      setAssets((prev) => prev.filter((a) => a.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast('Media asset removed.', 'info');
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminLayout
      title="Media Library"
      subtitle="Upload brand logos, hero photos, city banners, and CMS imagery to Firebase Storage, manage accessible alt text, and copy URLs."
    >
      {/* Upload Card */}
      <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label
              htmlFor="media-upload-category"
              className="block text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted)] mb-1.5"
            >
              Asset category
            </label>
            <select
              id="media-upload-category"
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value as MediaAssetRecord['category'])}
              className="w-full h-10 px-3 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-sm text-[var(--ink)]"
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="media-upload-alt"
              className="block text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted)] mb-1.5"
            >
              Accessible alt text
            </label>
            <input
              id="media-upload-alt"
              type="text"
              value={uploadAlt}
              onChange={(e) => setUploadAlt(e.target.value)}
              placeholder="e.g. Modern apartment skyline at dusk"
              className="w-full h-10 px-3 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-sm text-[var(--ink)]"
            />
          </div>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
              id="admin-media-file-input"
            />
            <Button
              variant="accent"
              className="w-full"
              disabled={uploadProgress !== null}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              {uploadProgress !== null ? `Uploading ${uploadProgress}%…` : 'Upload image (JPG/PNG/WebP)'}
            </Button>
          </div>
        </div>

        {uploadProgress !== null && (
          <div className="w-full h-2 rounded-full bg-[var(--stone)] overflow-hidden">
            <div
              className="h-full bg-[var(--accent)] transition-all"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        )}
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`h-8 px-3 rounded-[4px] border text-xs font-semibold cursor-pointer ${
            categoryFilter === 'all'
              ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
              : 'border-[var(--stone)] bg-[var(--paper-elevated)] text-[var(--ink-soft)] hover:text-[var(--ink)]'
          }`}
        >
          All ({assets.length})
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c.value}
            type="button"
            onClick={() => setCategoryFilter(c.value)}
            className={`h-8 px-3 rounded-[4px] border text-xs font-semibold cursor-pointer ${
              categoryFilter === c.value
                ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                : 'border-[var(--stone)] bg-[var(--paper-elevated)] text-[var(--ink-soft)] hover:text-[var(--ink)]'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Asset Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-56 rounded-[4px] shimmer-stone" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<ImageIcon className="w-6 h-6" aria-hidden="true" />}
          title="No media assets yet"
          description="Upload logos, hero photography, or city cover images above. Once uploaded, copy the URL into Site Settings, Cities, or CMS Pages."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((asset) => (
            <div
              key={asset.id}
              className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] overflow-hidden flex flex-col"
            >
              <div className="aspect-[16/10] bg-[var(--paper)] border-b border-[var(--stone)] overflow-hidden">
                <SafeImage
                  src={asset.url}
                  alt={asset.altText || asset.name}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--accent)]">
                      {asset.category}
                    </span>
                    <span className="text-[11px] text-[var(--muted)] tabular-nums">
                      {formatBytes(asset.sizeBytes)} · {formatDate(asset.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[var(--ink)] truncate" title={asset.name}>
                    {asset.name}
                  </p>

                  {editingAltId === asset.id ? (
                    <div className="mt-2 flex items-center gap-1.5">
                      <input
                        type="text"
                        aria-label={`Alt text for ${asset.name}`}
                        value={editingAltValue}
                        onChange={(e) => setEditingAltValue(e.target.value)}
                        className="flex-1 h-8 px-2 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-xs text-[var(--ink)]"
                      />
                      <Button
                        size="sm"
                        variant="accent"
                        disabled={busy}
                        onClick={() => void handleSaveAlt(asset.id)}
                      >
                        Save
                      </Button>
                    </div>
                  ) : (
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <p className="text-xs text-[var(--muted)] line-clamp-1">
                        Alt: {asset.altText || 'Not set'}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAltId(asset.id);
                          setEditingAltValue(asset.altText);
                        }}
                        className="text-[11px] font-semibold text-[var(--accent)] hover:underline cursor-pointer shrink-0"
                      >
                        Edit alt
                      </button>
                    </div>
                  )}
                </div>

                <div className="pt-2.5 border-t border-[var(--stone)] flex items-center justify-between gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void handleCopyUrl(asset)}
                  >
                    {copiedId === asset.id ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        Copy URL
                      </>
                    )}
                  </Button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(asset)}
                    aria-label={`Delete ${asset.name}`}
                    className="h-8 w-8 rounded-[4px] border border-[var(--danger)]/30 inline-flex items-center justify-center text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={busy}
        title="Delete media asset?"
        description={`Remove "${deleteTarget?.name}" from Firebase Storage and the Media Library? Pages referencing this URL will fall back to default imagery.`}
        confirmLabel="Delete asset"
      />
    </AdminLayout>
  );
}
