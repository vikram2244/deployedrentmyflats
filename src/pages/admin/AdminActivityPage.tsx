import { useEffect, useMemo, useState } from 'react';
import { History, RefreshCw } from 'lucide-react';
import { subscribeAdminAuditLogs } from '../../firebase/firestore';
import { getFriendlyFirestoreMessage } from '../../firebase/errors';
import { useToast } from '../../context/ToastContext';
import type { AdminAuditLogRecord } from '../../types';
import { formatDate } from '../../utils/format';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { AdminLayout } from './AdminLayout';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';

export function AdminActivityPage() {
  useDocumentTitle('Activity & Audit Log — Admin');

  const { showToast } = useToast();
  const [logs, setLogs] = useState<AdminAuditLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [targetFilter, setTargetFilter] = useState<string>('all');

  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    setLoading(true);
    return subscribeAdminAuditLogs(
      (data) => {
        setLogs(data);
        setLoading(false);
      },
      (err) => {
        showToast(getFriendlyFirestoreMessage(err), 'error');
        setLoading(false);
      }
    );
  }, [showToast, retryKey]);

  const targetTypes = useMemo(() => {
    return Array.from(new Set(logs.map((l) => l.targetType).filter(Boolean))).sort();
  }, [logs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((log) => {
      if (targetFilter !== 'all' && log.targetType !== targetFilter) return false;
      if (q) {
        const hay =
          `${log.actorEmail} ${log.action} ${log.targetType} ${log.targetId} ${log.summary}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [logs, search, targetFilter]);

  return (
    <AdminLayout
      title="Activity & Audit Log"
      subtitle="Append-only record of administrative actions across settings, listings, roles, cities, localities, CMS pages, forms, and media."
      action={
        <Button variant="secondary" size="sm" onClick={() => setRetryKey((k) => k + 1)}>
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          Refresh
        </Button>
      }
    >
      <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <label htmlFor="audit-search" className="sr-only">
          Search audit logs
        </label>
        <input
          id="audit-search"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search admin email, action, summary…"
          className="flex-1 min-h-[40px] px-3 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-sm text-[var(--ink)]"
        />

        <select
          aria-label="Filter by resource type"
          value={targetFilter}
          onChange={(e) => setTargetFilter(e.target.value)}
          className="min-h-[40px] px-3 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-sm text-[var(--ink)]"
        >
          <option value="all">All resource types</option>
          {targetTypes.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>

        <span className="text-xs text-[var(--muted)] tabular-nums shrink-0">
          {filtered.length} {filtered.length === 1 ? 'event' : 'events'}
        </span>
      </div>

      {loading ? (
        <div className="h-48 rounded-[4px] shimmer-stone" />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<History className="w-6 h-6" aria-hidden="true" />}
          title="No administrative events recorded yet"
          description="Changes to site settings, listing approvals, role assignments, cities, localities, CMS pages, and form governance will be logged here automatically."
        />
      ) : (
        <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--stone)] text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Admin</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--stone)]">
              {filtered.map((log) => (
                <tr key={log.id} className="hover:bg-[var(--paper)]/60">
                  <td className="px-4 py-3 text-xs text-[var(--muted)] tabular-nums whitespace-nowrap">
                    {formatDate(log.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--ink)] whitespace-nowrap">
                    {log.actorEmail || log.actorUid}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="inline-flex px-2 py-0.5 rounded-[3px] bg-[var(--stone)]/60 text-[11px] font-mono-num font-semibold text-[var(--ink)]">
                      {log.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--muted)] whitespace-nowrap">
                    {log.targetType}/{log.targetId}
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--ink-soft)] max-w-md">
                    {log.summary}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}
