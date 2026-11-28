import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, FileText, Trash2 } from 'lucide-react';
import {
  adminDeleteOfficeForm,
  adminUpdateOfficeFormStatus,
  subscribeAdminOfficeForms,
} from '../../firebase/firestore';
import { getFriendlyFirestoreMessage } from '../../firebase/errors';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';
import { safeParsePayload } from '../../utils/formHelpers';
import { formatDate } from '../../utils/format';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { AdminLayout } from './AdminLayout';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import type { OfficeFormStatus, OfficeFormSubmission, OfficeFormType } from '../../types';

export function AdminSubmissionsPage() {
  useDocumentTitle('Form Submissions Archive — Admin');
  const { forms } = useSiteConfig();
  const { showToast } = useToast();

  const [records, setRecords] = useState<OfficeFormSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | OfficeFormType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | OfficeFormStatus>('all');
  const [selected, setSelected] = useState<OfficeFormSubmission | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<OfficeFormSubmission | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setLoading(true);
    return subscribeAdminOfficeForms(
      (data) => {
        setRecords(data);
        setLoading(false);
      },
      (err) => {
        showToast(getFriendlyFirestoreMessage(err), 'error');
        setLoading(false);
      }
    );
  }, [showToast]);

  const formTitleMap = useMemo(() => {
    const map = new Map<string, string>();
    forms.forEach((f) => map.set(f.formType, f.shortTitle));
    return map;
  }, [forms]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (typeFilter !== 'all' && r.formType !== typeFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (q) {
        const hay =
          `${r.referenceNo} ${r.applicantName} ${r.contactPhone} ${r.contactEmail} ${r.summary}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [records, search, typeFilter, statusFilter]);

  const handleStatusChange = async (id: string, status: OfficeFormStatus) => {
    setBusy(true);
    try {
      await adminUpdateOfficeFormStatus(id, status);
      setRecords((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
      showToast(`Submission marked as ${status}.`, 'success');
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
      await adminDeleteOfficeForm(deleteTarget.id);
      setRecords((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      if (selected?.id === deleteTarget.id) setSelected(null);
      setDeleteTarget(null);
      showToast('Form submission deleted.', 'info');
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const selectedPayload = selected ? safeParsePayload(selected.payloadJson) : {};

  return (
    <AdminLayout
      title="Form Submissions"
      subtitle="Inspect, triage, and archive submissions from client property forms and internal operational templates."
      action={
        <div className="flex items-center gap-2">
          <Link to="/admin/forms">
            <Button variant="secondary" size="sm">
              Form governance
            </Button>
          </Link>
          <Link to="/forms">
            <Button variant="accent" size="sm">
              Open forms hub
            </Button>
          </Link>
        </div>
      }
    >
      {/* Filters */}
      <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-4 flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <label htmlFor="admin-submissions-search" className="sr-only">
          Search submissions
        </label>
        <input
          id="admin-submissions-search"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search ref #, name, phone, email, summary…"
          className="flex-1 min-h-[40px] px-3 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-sm text-[var(--ink)]"
        />

        <select
          aria-label="Filter by form type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'all' | OfficeFormType)}
          className="min-h-[40px] px-3 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-sm text-[var(--ink)]"
        >
          <option value="all">All form types</option>
          {forms.map((f) => (
            <option key={f.formType} value={f.formType}>
              {f.title}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | OfficeFormStatus)}
          className="min-h-[40px] px-3 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-sm text-[var(--ink)]"
        >
          <option value="all">All statuses</option>
          <option value="new">New</option>
          <option value="reviewed">Reviewed</option>
          <option value="archived">Archived</option>
        </select>

        <span className="text-xs text-[var(--muted)] tabular-nums shrink-0">
          {filtered.length} {filtered.length === 1 ? 'record' : 'records'}
        </span>
      </div>

      {loading ? (
        <div className="h-44 rounded-[4px] shimmer-stone" />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-6 h-6" aria-hidden="true" />}
          title="No form submissions match this filter"
          description="Submissions stored in Firestore formSubmissions (and legacy officeForms) will appear here for review."
          action={
            <Link to="/forms">
              <Button variant="secondary">Open Forms Hub</Button>
            </Link>
          }
        />
      ) : (
        <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--stone)] text-xs uppercase tracking-[0.05em] text-[var(--muted)]">
                <th className="px-4 py-3 font-semibold">Ref / Form</th>
                <th className="px-4 py-3 font-semibold">Name &amp; Contact</th>
                <th className="px-4 py-3 font-semibold">Summary</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--stone)]">
              {filtered.map((rec) => (
                <tr key={rec.id} className="hover:bg-[var(--paper)]/60">
                  <td className="px-4 py-3.5 align-top whitespace-nowrap">
                    <p className="font-mono-num text-xs font-semibold text-[var(--ink)]">
                      {rec.referenceNo}
                    </p>
                    <p className="text-xs text-[var(--accent)] font-medium mt-0.5">
                      {formTitleMap.get(rec.formType) || rec.formType}
                    </p>
                    <p className="text-[11px] text-[var(--muted)] mt-0.5">
                      {formatDate(rec.createdAt)}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 align-top">
                    <p className="font-medium text-[var(--ink)]">{rec.applicantName}</p>
                    {rec.contactPhone && (
                      <p className="text-xs text-[var(--muted)] tabular-nums">{rec.contactPhone}</p>
                    )}
                    {rec.contactEmail && (
                      <p className="text-xs text-[var(--muted)]">{rec.contactEmail}</p>
                    )}
                  </td>
                  <td className="px-4 py-3.5 align-top text-xs text-[var(--ink-soft)] max-w-xs">
                    {rec.summary}
                  </td>
                  <td className="px-4 py-3.5 align-top">
                    <select
                      aria-label={`Status for ${rec.referenceNo}`}
                      disabled={busy}
                      value={rec.status}
                      onChange={(e) =>
                        void handleStatusChange(rec.id, e.target.value as OfficeFormStatus)
                      }
                      className="h-8 px-2 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-xs font-medium text-[var(--ink)]"
                    >
                      <option value="new">New</option>
                      <option value="reviewed">Reviewed</option>
                      <option value="archived">Archived</option>
                    </select>
                  </td>
                  <td className="px-4 py-3.5 align-top text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelected(rec)}
                        aria-label={`Inspect ${rec.referenceNo}`}
                      >
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleteTarget(rec)}
                        aria-label={`Delete ${rec.referenceNo}`}
                      >
                        <Trash2 className="w-4 h-4 text-[var(--danger)]" aria-hidden="true" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Inspection Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={
          selected
            ? `${formTitleMap.get(selected.formType) || 'Form'} — ${selected.referenceNo}`
            : ''
        }
        size="lg"
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-[4px] bg-[var(--paper)] border border-[var(--stone)]">
              <div>
                <p className="text-xs text-[var(--muted)]">Submitted By / Subject</p>
                <p className="font-semibold text-[var(--ink)]">{selected.applicantName}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--muted)]">Contact</p>
                <p className="text-[var(--ink)]">
                  {selected.contactPhone || '—'} · {selected.contactEmail || '—'}
                </p>
              </div>
            </div>

            <div className="divide-y divide-[var(--stone)] border border-[var(--stone)] rounded-[4px]">
              {Object.entries(selectedPayload).map(([key, value]) => (
                <div key={key} className="px-4 py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.04em] text-[var(--muted)]">
                    {key.replace(/([A-Z])/g, ' $1').trim()}
                  </span>
                  <span className="sm:col-span-2 text-sm text-[var(--ink)] break-words">
                    {typeof value === 'object' && value !== null
                      ? Array.isArray(value)
                        ? value.join(', ')
                        : Object.entries(value as Record<string, unknown>)
                            .map(([k, v]) => `${k}: ${String(v)}`)
                            .join(' | ')
                      : String(value ?? '—')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={busy}
        title="Delete form submission?"
        description={`Permanently delete submission ${deleteTarget?.referenceNo} (${deleteTarget?.applicantName})? This cannot be undone.`}
        confirmLabel="Delete submission"
      />
    </AdminLayout>
  );
}
