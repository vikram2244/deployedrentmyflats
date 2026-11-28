import { useEffect, useMemo, useState } from 'react';
import { Lock, StickyNote, Trash2 } from 'lucide-react';
import {
  adminDeleteEnquiry,
  adminFetchEnquiryPrivateNote,
  adminSaveEnquiryPrivateNote,
  adminUpdateContactStatus,
  adminUpdateEnquiryStatus,
  subscribeAdminContactMessages,
  subscribeAdminEnquiries,
} from '../../firebase/firestore';
import { getFriendlyFirestoreMessage } from '../../firebase/errors';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type { ContactMessage, Enquiry, EnquiryStatus } from '../../types';
import { formatDate } from '../../utils/format';
import { paginateItems } from '../../utils/listingLogic';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { AdminLayout } from './AdminLayout';
import { EnquiryStatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Textarea } from '../../components/ui/FormFields';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { Pagination } from '../../components/ui/Pagination';
import { TableRowSkeleton } from '../../components/ui/Skeleton';

const PAGE_SIZE = 10;

export function AdminEnquiriesPage() {
  useDocumentTitle(
    'Manage Enquiries — Admin',
    'Track buyer enquiries, spam flags, admin-only internal notes, and contact messages.'
  );

  const { user } = useAuth();
  const { showToast } = useToast();
  const [tab, setTab] = useState<'enquiries' | 'contacts'>('enquiries');
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [contacts, setContacts] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | EnquiryStatus>('all');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Enquiry | null>(null);

  // Admin-Only Private Notes Modal (/enquiries/{id}/privateNotes/internal)
  const [noteTarget, setNoteTarget] = useState<Enquiry | null>(null);
  const [noteText, setNoteText] = useState('');
  const [noteUpdatedAt, setNoteUpdatedAt] = useState<string | null>(null);
  const [loadingNote, setLoadingNote] = useState(false);
  const [savingNote, setSavingNote] = useState(false);

  useEffect(() => {
    setLoading(true);
    const unsubEnq = subscribeAdminEnquiries(
      (enq) => {
        setEnquiries(enq);
        setLoading(false);
      },
      (err) => {
        showToast(getFriendlyFirestoreMessage(err), 'error');
        setLoading(false);
      }
    );
    const unsubContacts = subscribeAdminContactMessages(
      (msg) => setContacts(msg),
      (err) => showToast(getFriendlyFirestoreMessage(err), 'error')
    );
    return () => {
      unsubEnq();
      unsubContacts();
    };
  }, [showToast]);

  const filteredEnquiries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (q) {
        const hay = `${item.listingTitle} ${item.senderName} ${item.senderEmail} ${item.message}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enquiries, search, statusFilter]);

  const paginatedEnquiries = useMemo(
    () => paginateItems(filteredEnquiries, page, PAGE_SIZE),
    [filteredEnquiries, page]
  );

  const handleStatusChange = async (id: string, status: EnquiryStatus) => {
    setBusyId(id);
    try {
      await adminUpdateEnquiryStatus(id, status);
      setEnquiries((prev) => prev.map((e) => (e.id === id ? { ...e, status } : e)));
      showToast(`Enquiry marked as ${status}.`, 'success');
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const openPrivateNote = async (item: Enquiry) => {
    setNoteTarget(item);
    setNoteText('');
    setNoteUpdatedAt(null);
    setLoadingNote(true);
    try {
      const existing = await adminFetchEnquiryPrivateNote(item.id);
      if (existing) {
        setNoteText(existing.note);
        setNoteUpdatedAt(existing.updatedAt);
      }
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setLoadingNote(false);
    }
  };

  const handleSavePrivateNote = async () => {
    if (!noteTarget || !user) return;
    setSavingNote(true);
    try {
      await adminSaveEnquiryPrivateNote(noteTarget.id, noteText, {
        uid: user.uid,
        email: user.email || '',
      });
      showToast('Private admin note saved (hidden from buyers and owners).', 'success');
      setNoteTarget(null);
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setSavingNote(false);
    }
  };

  const handleContactStatus = async (id: string, status: 'new' | 'resolved') => {
    setBusyId(id);
    try {
      await adminUpdateContactStatus(id, status);
      setContacts((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
      showToast(`Contact message marked as ${status}.`, 'success');
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteEnquiry = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await adminDeleteEnquiry(deleteTarget.id);
      setEnquiries((prev) => prev.filter((e) => e.id !== deleteTarget.id));
      showToast('Enquiry deleted.', 'info');
      setDeleteTarget(null);
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminLayout
      title="Enquiries & contact inbox"
      subtitle="Monitor buyer enquiries, flag spam, attach admin-only private notes, and resolve contact messages."
    >
      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[var(--stone)] pb-3">
        <button
          type="button"
          onClick={() => setTab('enquiries')}
          className={`h-9 px-4 rounded-[4px] text-sm font-semibold cursor-pointer ${
            tab === 'enquiries'
              ? 'bg-[var(--ink)] text-[var(--paper)]'
              : 'text-[var(--ink-soft)] hover:text-[var(--ink)]'
          }`}
        >
          Property enquiries ({enquiries.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('contacts')}
          className={`h-9 px-4 rounded-[4px] text-sm font-semibold cursor-pointer ${
            tab === 'contacts'
              ? 'bg-[var(--ink)] text-[var(--paper)]'
              : 'text-[var(--ink-soft)] hover:text-[var(--ink)]'
          }`}
        >
          Contact &amp; report messages ({contacts.length})
        </button>
      </div>

      {tab === 'enquiries' ? (
        <>
          <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-4 flex flex-col sm:flex-row gap-3">
            <label htmlFor="admin-enq-search" className="sr-only">
              Search enquiries
            </label>
            <input
              id="admin-enq-search"
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search listing, sender name, email…"
              className="flex-1 min-h-[40px] px-3 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-sm text-[var(--ink)]"
            />
            <select
              aria-label="Filter enquiry status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'all' | EnquiryStatus);
                setPage(1);
              }}
              className="min-h-[40px] px-3 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-sm text-[var(--ink)]"
            >
              <option value="all">All statuses</option>
              <option value="new">New</option>
              <option value="contacted">Contacted</option>
              <option value="resolved">Resolved</option>
              <option value="spam">Spam</option>
            </select>
          </div>

          <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--stone)] text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
                  <th className="px-4 py-3">Sender &amp; Listing</th>
                  <th className="px-4 py-3">Message</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--stone)]">
                {loading ? (
                  Array.from({ length: 3 }).map((_, i) => <TableRowSkeleton key={i} cols={5} />)
                ) : paginatedEnquiries.items.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-sm text-[var(--muted)]">
                      No property enquiries match your filters.
                    </td>
                  </tr>
                ) : (
                  paginatedEnquiries.items.map((item) => (
                    <tr key={item.id} className="hover:bg-[var(--paper)]/60 align-top">
                      <td className="px-4 py-3.5 min-w-[200px]">
                        <p className="font-semibold text-[var(--ink)]">{item.senderName}</p>
                        <p className="text-xs text-[var(--muted)]">{item.senderEmail}</p>
                        {item.senderPhone && (
                          <p className="text-xs text-[var(--muted)] tabular-nums">{item.senderPhone}</p>
                        )}
                        <p className="text-xs font-medium text-[var(--accent)] mt-1">
                          {item.listingTitle}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 max-w-xs text-xs text-[var(--ink-soft)] leading-relaxed">
                        {item.message}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="space-y-1.5">
                          <EnquiryStatusBadge status={item.status} />
                          <select
                            aria-label={`Update status for enquiry from ${item.senderName}`}
                            disabled={busyId === item.id}
                            value={item.status}
                            onChange={(e) =>
                              void handleStatusChange(item.id, e.target.value as EnquiryStatus)
                            }
                            className="block h-8 px-2 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-xs text-[var(--ink)]"
                          >
                            <option value="new">New</option>
                            <option value="contacted">Contacted</option>
                            <option value="resolved">Resolved</option>
                            <option value="spam">Spam</option>
                          </select>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[var(--muted)] tabular-nums whitespace-nowrap">
                        {formatDate(item.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void openPrivateNote(item)}
                            className="h-8 px-2.5 rounded-[4px] border border-[var(--stone)] text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <StickyNote className="w-3.5 h-3.5" aria-hidden="true" />
                            Private note
                          </button>
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => setDeleteTarget(item)}
                            aria-label={`Delete enquiry from ${item.senderName}`}
                            className="h-8 w-8 rounded-[4px] border border-[var(--danger)]/30 inline-flex items-center justify-center text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={paginatedEnquiries.currentPage}
            totalPages={paginatedEnquiries.totalPages}
            onPageChange={setPage}
          />
        </>
      ) : (
        <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--stone)] text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
                <th className="px-4 py-3">Sender</th>
                <th className="px-4 py-3">Subject &amp; Message</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--stone)]">
              {contacts.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-sm text-[var(--muted)]">
                    No contact or listing report messages yet.
                  </td>
                </tr>
              ) : (
                contacts.map((msg) => (
                  <tr key={msg.id} className="hover:bg-[var(--paper)]/60 align-top">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[var(--ink)]">{msg.name}</p>
                      <p className="text-xs text-[var(--muted)]">{msg.email}</p>
                    </td>
                    <td className="px-4 py-3.5 max-w-md">
                      <p className="font-medium text-[var(--ink)]">{msg.subject}</p>
                      <p className="text-xs text-[var(--muted)] mt-1 leading-relaxed">
                        {msg.message}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[var(--muted)] tabular-nums">
                      {formatDate(msg.createdAt)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <select
                        aria-label={`Update status for contact from ${msg.name}`}
                        disabled={busyId === msg.id}
                        value={msg.status}
                        onChange={(e) =>
                          void handleContactStatus(msg.id, e.target.value as 'new' | 'resolved')
                        }
                        className="h-8 px-2.5 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-xs text-[var(--ink)]"
                      >
                        <option value="new">New</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Admin-Only Private Notes Modal */}
      <Modal
        open={Boolean(noteTarget)}
        onClose={() => setNoteTarget(null)}
        title={`Private Admin Note — ${noteTarget?.senderName || ''}`}
        size="md"
      >
        <div className="space-y-4">
          <div className="p-3 rounded-[4px] bg-[var(--paper)] border border-[var(--stone)] text-xs text-[var(--ink-soft)] flex items-start gap-2">
            <Lock className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Stored in <code className="font-mono-num">enquiries/…/privateNotes/internal</code>{' '}
              with strict <code className="font-mono-num">isAdmin()</code> Firestore rules. Neither
              buyers nor property owners can read or write these notes.
            </span>
          </div>

          {loadingNote ? (
            <div className="h-28 shimmer-stone rounded-[4px]" />
          ) : (
            <Textarea
              label="Internal follow-up notes"
              rows={5}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Record verification calls, site visit scheduling, or moderation notes…"
              helperText={
                noteUpdatedAt ? `Last updated ${formatDate(noteUpdatedAt)}` : 'No note saved yet'
              }
            />
          )}

          <div className="flex justify-end gap-2.5">
            <Button variant="secondary" onClick={() => setNoteTarget(null)}>
              Cancel
            </Button>
            <Button variant="accent" loading={savingNote} onClick={handleSavePrivateNote}>
              Save private note
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteEnquiry}
        loading={Boolean(busyId)}
        title="Delete enquiry?"
        description={`Permanently delete this enquiry from ${deleteTarget?.senderName}?`}
        confirmLabel="Delete enquiry"
      />
    </AdminLayout>
  );
}
