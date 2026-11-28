import { useEffect, useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  adminDeleteUserDoc,
  adminUpdateUserRole,
  subscribeAdminUsers,
} from '../../firebase/firestore';
import { getFriendlyFirestoreMessage } from '../../firebase/errors';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type { UserProfile, UserRole } from '../../types';
import { formatDate } from '../../utils/format';
import { paginateItems } from '../../utils/listingLogic';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { AdminLayout } from './AdminLayout';
import { RoleBadge } from '../../components/ui/Badge';
import { ConfirmDialog } from '../../components/ui/Modal';
import { Pagination } from '../../components/ui/Pagination';
import { TableRowSkeleton } from '../../components/ui/Skeleton';

const PAGE_SIZE = 12;

export function AdminUsersPage() {
  useDocumentTitle('Manage Users — Admin', 'View and manage user profiles and roles on Rent My Flats.');

  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [page, setPage] = useState(1);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserProfile | null>(null);

  useEffect(() => {
    setLoading(true);
    return subscribeAdminUsers(
      (data) => {
        setUsers(data);
        setLoading(false);
      },
      (err) => {
        showToast(getFriendlyFirestoreMessage(err), 'error');
        setLoading(false);
      }
    );
  }, [showToast]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (q) {
        const hay = `${u.displayName} ${u.email} ${u.phone}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [users, search, roleFilter]);

  const paginated = useMemo(() => paginateItems(filtered, page, PAGE_SIZE), [filtered, page]);

  const handleRoleChange = async (target: UserProfile, nextRole: UserRole) => {
    if (!currentUser) return;
    if (target.uid === currentUser.uid && nextRole !== 'admin') {
      showToast('You cannot remove your own admin privileges while signed in.', 'error');
      return;
    }
    setBusyUid(target.uid);
    try {
      await adminUpdateUserRole(target, nextRole, currentUser.uid, currentUser.email || '');
      setUsers((prev) =>
        prev.map((u) => (u.uid === target.uid ? { ...u, role: nextRole } : u))
      );
      showToast(`Updated ${target.displayName} to ${nextRole}.`, 'success');
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setBusyUid(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyUid(deleteTarget.uid);
    try {
      await adminDeleteUserDoc(deleteTarget.uid);
      setUsers((prev) => prev.filter((u) => u.uid !== deleteTarget.uid));
      showToast('User profile document deleted.', 'info');
      setDeleteTarget(null);
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setBusyUid(null);
    }
  };

  return (
    <AdminLayout
      title="User management"
      subtitle="Grant owner or administrator privileges via the Firestore admin allowlist, or remove profiles."
    >
      <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-4 flex flex-col sm:flex-row gap-3">
        <label htmlFor="admin-users-search" className="sr-only">
          Search users
        </label>
        <input
          id="admin-users-search"
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search name, email, phone…"
          className="flex-1 min-h-[40px] px-3 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-sm text-[var(--ink)]"
        />
        <select
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value as 'all' | UserRole);
            setPage(1);
          }}
          className="min-h-[40px] px-3 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-sm text-[var(--ink)]"
        >
          <option value="all">All roles</option>
          <option value="buyer">Buyers</option>
          <option value="user">Buyers (legacy)</option>
          <option value="owner">Owners</option>
          <option value="staff">Staff</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[var(--stone)] text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
              <th className="px-4 py-3">Member</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--stone)]">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => <TableRowSkeleton key={i} cols={5} />)
            ) : paginated.items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-sm text-[var(--muted)]">
                  No users found matching your query.
                </td>
              </tr>
            ) : (
              paginated.items.map((u) => (
                <tr key={u.uid} className="hover:bg-[var(--paper)]/60">
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-[var(--ink)]">{u.displayName}</p>
                    <p className="text-xs text-[var(--muted)]">{u.email}</p>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[var(--ink-soft)] tabular-nums">
                    {u.phone || '—'}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      <RoleBadge role={u.role} />
                      <select
                        aria-label={`Change role for ${u.displayName}`}
                        disabled={busyUid === u.uid}
                        value={u.role}
                        onChange={(e) => void handleRoleChange(u, e.target.value as UserRole)}
                        className="h-8 px-2 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] text-xs text-[var(--ink)]"
                      >
                        <option value="buyer">Buyer</option>
                        <option value="owner">Owner</option>
                        <option value="staff">Staff</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[var(--muted)] tabular-nums whitespace-nowrap">
                    {formatDate(u.createdAt)}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      disabled={busyUid === u.uid || u.uid === currentUser?.uid}
                      onClick={() => setDeleteTarget(u)}
                      aria-label={`Delete ${u.displayName}`}
                      className="h-8 px-2.5 rounded-[4px] border border-[var(--danger)]/30 text-xs font-medium text-[var(--danger)] hover:bg-[var(--danger-soft)] inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination
        currentPage={paginated.currentPage}
        totalPages={paginated.totalPages}
        onPageChange={setPage}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={Boolean(busyUid)}
        title="Delete user profile?"
        description={`This removes ${deleteTarget?.displayName}'s Firestore profile and revokes any admin allowlist record. Firebase Authentication account deletion can also be completed in Firebase Console.`}
        confirmLabel="Delete profile"
        requireTypedText="DELETE"
      />
    </AdminLayout>
  );
}
