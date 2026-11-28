import React, { useRef, useState } from 'react';
import { Upload, ArrowUp, ArrowDown, Star, Trash2, Link as LinkIcon } from 'lucide-react';
import { uploadListingImage } from '../../firebase/storage';
import { validateImageFile } from '../../utils/validation';
import { Button } from '../ui/Button';
import { SafeImage } from '../ui/SafeImage';

interface ImageUploaderProps {
  ownerUid: string;
  listingId: string;
  imageUrls: string[];
  coverImage: string;
  onChange: (urls: string[], cover: string) => void;
  error?: string;
}

interface UploadTaskState {
  name: string;
  progress: number;
}

export function ImageUploader({
  ownerUid,
  listingId,
  imageUrls,
  coverImage,
  onChange,
  error,
}: ImageUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState<UploadTaskState[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [manualUrl, setManualUrl] = useState('');

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploadError(null);

    const remainingSlots = 12 - imageUrls.length;
    if (remainingSlots <= 0) {
      setUploadError('Maximum 12 photographs per listing.');
      return;
    }

    const files = Array.from(fileList).slice(0, remainingSlots);
    const nextUrls = [...imageUrls];

    for (const file of files) {
      const validationMsg = validateImageFile(file);
      if (validationMsg) {
        setUploadError(`${file.name}: ${validationMsg}`);
        continue;
      }

      setUploading((prev) => [...prev, { name: file.name, progress: 0 }]);
      try {
        const url = await uploadListingImage(ownerUid, listingId, file, (pct) => {
          setUploading((prev) =>
            prev.map((item) => (item.name === file.name ? { ...item, progress: pct } : item))
          );
        });
        nextUrls.push(url);
        onChange([...nextUrls], coverImage || url);
      } catch (err) {
        setUploadError(err instanceof Error ? err.message : 'Upload failed.');
      } finally {
        setUploading((prev) => prev.filter((item) => item.name !== file.name));
      }
    }

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAddUrl = () => {
    setUploadError(null);
    const trimmed = manualUrl.trim();
    if (!trimmed) return;
    if (
      !trimmed.startsWith('https://') &&
      !trimmed.startsWith('/images/') &&
      !trimmed.startsWith('/assets/') &&
      !trimmed.startsWith('/src/assets/images/')
    ) {
      setUploadError('Provide a valid https:// image URL or /images/... path.');
      return;
    }
    if (imageUrls.length >= 12) {
      setUploadError('Maximum 12 photographs per listing.');
      return;
    }
    const nextUrls = [...imageUrls, trimmed];
    onChange(nextUrls, coverImage || trimmed);
    setManualUrl('');
  };

  const moveImage = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= imageUrls.length) return;
    const copy = [...imageUrls];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onChange(copy, coverImage || copy[0] || '');
  };

  const removeImage = (index: number) => {
    const removed = imageUrls[index];
    const next = imageUrls.filter((_, idx) => idx !== index);
    const nextCover = coverImage === removed ? next[0] || '' : coverImage;
    onChange(next, nextCover);
  };

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className={`border-2 border-dashed rounded-[4px] p-8 text-center transition-colors ${
          dragging
            ? 'border-[var(--accent)] bg-[var(--accent-soft)]/40'
            : 'border-[var(--stone)] bg-[var(--paper-elevated)]'
        }`}
      >
        <Upload className="w-7 h-7 mx-auto text-[var(--accent)]" aria-hidden="true" />
        <p className="mt-3 text-sm font-semibold text-[var(--ink)]">
          Drag and drop photographs here, or select files
        </p>
        <p className="mt-1 text-xs text-[var(--muted)]">
          JPEG, PNG, or WebP · Max 5 MB per photo · Up to 12 photos ({imageUrls.length}/12 added)
        </p>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          aria-label="Upload flat photographs"
          onChange={(e) => void handleFiles(e.target.files)}
          className="sr-only"
        />
        <div className="mt-4">
          <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()}>
            Choose photographs
          </Button>
        </div>
      </div>

      {/* Optional direct HTTPS image URL input */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="flex-1">
          <label htmlFor="manual-photo-url" className="sr-only">
            Or add an existing HTTPS image URL
          </label>
          <input
            id="manual-photo-url"
            type="url"
            value={manualUrl}
            onChange={(e) => setManualUrl(e.target.value)}
            placeholder="Or paste an existing https:// photograph URL"
            className="w-full min-h-[44px] rounded-[4px] border border-[var(--stone)] bg-[var(--paper-elevated)] px-3.5 text-sm text-[var(--ink)]"
          />
        </div>
        <Button variant="secondary" size="md" onClick={handleAddUrl}>
          <LinkIcon className="w-4 h-4" aria-hidden="true" />
          Add URL
        </Button>
      </div>

      {/* Active Upload Progress Bars */}
      {uploading.length > 0 && (
        <div className="space-y-2" aria-live="polite">
          {uploading.map((item) => (
            <div
              key={item.name}
              className="p-3 rounded-[4px] border border-[var(--stone)] bg-[var(--paper-elevated)]"
            >
              <div className="flex justify-between text-xs font-medium text-[var(--ink)]">
                <span className="truncate">{item.name}</span>
                <span className="tabular-nums">{item.progress}%</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full bg-[var(--stone)] rounded-[2px] overflow-hidden">
                <div
                  className="h-full bg-[var(--accent)] transition-all"
                  style={{ width: `${item.progress}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {(uploadError || error) && (
        <p role="alert" className="text-xs font-medium text-[var(--danger)]">
          {uploadError || error}
        </p>
      )}

      {/* Uploaded Previews with Reorder & Cover Controls */}
      {imageUrls.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {imageUrls.map((url, idx) => {
            const isCover = url === coverImage || (!coverImage && idx === 0);
            return (
              <div
                key={`${url}-${idx}`}
                className={`rounded-[4px] border overflow-hidden bg-[var(--paper-elevated)] ${
                  isCover ? 'border-[var(--accent)]' : 'border-[var(--stone)]'
                }`}
              >
                <div className="relative aspect-[4/3] bg-[var(--stone)]/40">
                  <SafeImage
                    src={url}
                    alt={`Uploaded listing photo ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {isCover && (
                    <span className="absolute top-2 left-2 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] rounded-[4px] bg-[var(--accent)] text-white">
                      Cover photo
                    </span>
                  )}
                </div>
                <div className="p-2.5 flex items-center justify-between gap-1 border-t border-[var(--stone)]">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveImage(idx, -1)}
                      disabled={idx === 0}
                      aria-label={`Move photo ${idx + 1} earlier`}
                      className="w-8 h-8 inline-flex items-center justify-center rounded-[4px] border border-[var(--stone)] text-[var(--ink)] disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveImage(idx, 1)}
                      disabled={idx === imageUrls.length - 1}
                      aria-label={`Move photo ${idx + 1} later`}
                      className="w-8 h-8 inline-flex items-center justify-center rounded-[4px] border border-[var(--stone)] text-[var(--ink)] disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    {!isCover && (
                      <button
                        type="button"
                        onClick={() => onChange(imageUrls, url)}
                        aria-label={`Set photo ${idx + 1} as cover`}
                        className="h-8 px-2 inline-flex items-center gap-1 rounded-[4px] border border-[var(--stone)] text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)] cursor-pointer"
                      >
                        <Star className="w-3 h-3" aria-hidden="true" />
                        Cover
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      aria-label={`Remove photo ${idx + 1}`}
                      className="w-8 h-8 inline-flex items-center justify-center rounded-[4px] border border-[var(--stone)] text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
