import { useId, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ImagePlus, Link as LinkIcon, Trash2, Upload } from 'lucide-react';
import { isSafeImageUrl } from '../../utils/propertyDetails';
import { validateImageFile } from '../../utils/validation';
import { Button } from './Button';
import { SafeImage } from './SafeImage';

interface PhotoAttachmentInputProps {
  label: string;
  helperText?: string;
  value: string[];
  maxPhotos: number;
  onChange: (nextUrls: string[]) => void;
  onUploadFile?: (file: File, onProgress: (pct: number) => void) => Promise<string>;
  quickPickUrls?: string[];
  error?: string;
  compact?: boolean;
}

export function PhotoAttachmentInput({
  label,
  helperText,
  value,
  maxPhotos,
  onChange,
  onUploadFile,
  quickPickUrls = [],
  error,
  compact = false,
}: PhotoAttachmentInputProps) {
  const inputId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [urlInput, setUrlInput] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<{ name: string; pct: number } | null>(null);

  const remaining = Math.max(0, maxPhotos - value.length);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0 || !onUploadFile) return;
    setLocalError(null);
    if (remaining <= 0) {
      setLocalError(`Maximum ${maxPhotos} pictures allowed.`);
      return;
    }

    const batch = Array.from(files).slice(0, remaining);
    let next = [...value];

    for (const file of batch) {
      const validationMsg = validateImageFile(file);
      if (validationMsg) {
        setLocalError(`${file.name}: ${validationMsg}`);
        continue;
      }
      setUploadProgress({ name: file.name, pct: 0 });
      try {
        const uploadedUrl = await onUploadFile(file, (pct) =>
          setUploadProgress({ name: file.name, pct })
        );
        if (!next.includes(uploadedUrl)) {
          next = [...next, uploadedUrl];
          onChange(next);
        }
      } catch (err) {
        setLocalError(err instanceof Error ? err.message : 'Could not upload photo.');
      } finally {
        setUploadProgress(null);
      }
    }

    if (fileRef.current) fileRef.current.value = '';
  };

  const handleAddUrl = () => {
    setLocalError(null);
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (!isSafeImageUrl(trimmed)) {
      setLocalError('Enter a valid https:// image URL or /images/... path.');
      return;
    }
    if (value.length >= maxPhotos) {
      setLocalError(`Maximum ${maxPhotos} pictures allowed.`);
      return;
    }
    if (value.includes(trimmed)) {
      setLocalError('This picture is already attached.');
      return;
    }
    onChange([...value, trimmed]);
    setUrlInput('');
  };

  const handleQuickPick = (url: string) => {
    setLocalError(null);
    if (value.includes(url)) {
      onChange(value.filter((item) => item !== url));
      return;
    }
    if (value.length >= maxPhotos) {
      setLocalError(`Maximum ${maxPhotos} pictures allowed.`);
      return;
    }
    onChange([...value, url]);
  };

  const moveItem = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= value.length) return;
    const copy = [...value];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    onChange(copy);
  };

  const removeItem = (idx: number) => {
    onChange(value.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label htmlFor={inputId} className="block text-sm font-semibold text-[var(--ink)]">
          {label}
        </label>
        <span className="text-xs text-[var(--muted)] tabular-nums">
          {value.length} / {maxPhotos} attached
        </span>
      </div>
      {helperText && <p className="text-xs text-[var(--muted)] -mt-1.5">{helperText}</p>}

      <div className="flex flex-col sm:flex-row gap-2">
        {onUploadFile && (
          <>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              aria-label={`Upload ${label}`}
              onChange={(e) => void handleFiles(e.target.files)}
              className="sr-only"
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={remaining <= 0 || Boolean(uploadProgress)}
              onClick={() => fileRef.current?.click()}
              className="shrink-0"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              Upload photo
            </Button>
          </>
        )}

        <div className="flex-1 flex gap-2">
          <input
            id={inputId}
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddUrl();
              }
            }}
            placeholder="Paste https:// image URL or /images/flat-1.jpg"
            className="flex-1 min-h-[38px] px-3 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-xs sm:text-sm text-[var(--ink)]"
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={remaining <= 0}
            onClick={handleAddUrl}
          >
            <LinkIcon className="w-3.5 h-3.5" aria-hidden="true" />
            Add URL
          </Button>
        </div>
      </div>

      {quickPickUrls.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-medium text-[var(--muted)] inline-flex items-center gap-1">
            <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
            Quick-add from flat photos:
          </span>
          {quickPickUrls.slice(0, 6).map((url, idx) => {
            const selected = value.includes(url);
            return (
              <button
                key={url}
                type="button"
                onClick={() => handleQuickPick(url)}
                title={selected ? 'Remove photo' : 'Attach photo'}
                className={`relative w-12 h-9 rounded-[4px] overflow-hidden border-2 cursor-pointer transition-all ${
                  selected
                    ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]'
                    : 'border-[var(--stone)] opacity-80 hover:opacity-100'
                }`}
              >
                <SafeImage src={url} alt={`Quick pick ${idx + 1}`} className="w-full h-full object-cover" />
              </button>
            );
          })}
        </div>
      )}

      {uploadProgress && (
        <div className="p-2.5 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)]" aria-live="polite">
          <div className="flex justify-between text-xs text-[var(--ink)]">
            <span className="truncate">Uploading {uploadProgress.name}…</span>
            <span className="tabular-nums font-medium">{uploadProgress.pct}%</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full bg-[var(--stone)] rounded-[2px] overflow-hidden">
            <div
              className="h-full bg-[var(--accent)] transition-all"
              style={{ width: `${uploadProgress.pct}%` }}
            />
          </div>
        </div>
      )}

      {(localError || error) && (
        <p role="alert" className="text-xs font-medium text-[var(--danger)]">
          {localError || error}
        </p>
      )}

      {value.length > 0 && (
        <div
          className={`grid gap-2.5 ${
            compact
              ? 'grid-cols-3 sm:grid-cols-4 md:grid-cols-6'
              : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'
          }`}
        >
          {value.map((url, idx) => (
            <div
              key={`${url}-${idx}`}
              className="rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] overflow-hidden"
            >
              <div className="aspect-[4/3] bg-[var(--stone)]/40">
                <SafeImage
                  src={url}
                  alt={`Attached picture ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-1.5 flex items-center justify-between gap-1 border-t border-[var(--stone)]">
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveItem(idx, -1)}
                    aria-label={`Move picture ${idx + 1} left`}
                    className="w-6 h-6 inline-flex items-center justify-center rounded-[3px] border border-[var(--stone)] text-[var(--ink)] disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowLeft className="w-3 h-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === value.length - 1}
                    onClick={() => moveItem(idx, 1)}
                    aria-label={`Move picture ${idx + 1} right`}
                    className="w-6 h-6 inline-flex items-center justify-center rounded-[3px] border border-[var(--stone)] text-[var(--ink)] disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(idx)}
                  aria-label={`Remove picture ${idx + 1}`}
                  className="w-6 h-6 inline-flex items-center justify-center rounded-[3px] border border-[var(--danger)]/30 text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
