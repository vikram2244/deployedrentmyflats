import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Building2,
  Clock,
  Compass,
  Database,
  Mail,
  MessageSquareQuote,
  Users,
} from 'lucide-react';
import {
  adminInitializeFullDatabase,
  subscribeAdminAuditLogs,
  subscribeAdminCities,
  subscribeAdminEnquiries,
  subscribeAdminListings,
  subscribeAdminLocalities,
  subscribeAdminOfficeForms,
  subscribeAdminReviews,
  subscribeAdminUsers,
} from '../../firebase/firestore';
import { getFriendlyFirestoreMessage } from '../../firebase/errors';
import { useAuth } from '../../context/AuthContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';
import type {
  AdminAuditLogRecord,
  CityRecord,
  Enquiry,
  Listing,
  ListingReview,
  LocalityRecord,
  OfficeFormSubmission,
  UserProfile,
} from '../../types';
import { formatDate, formatPrice } from '../../utils/format';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { AdminLayout } from './AdminLayout';
import { StatCard } from '../../components/ui/StatCard';
import { EnquiryStatusBadge, StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';

export function AdminDashboardPage() {
  const { settings, refreshSiteConfig } = useSiteConfig();
  const { user } = useAuth();
  const { showToast } = useToast();

  useDocumentTitle('Admin Dashboard', `${settings.siteName} administration overview and live queues.`);

  const [listings, setListings] = useState<Listing[]>([]);
  const [reviews, setReviews] = useState<ListingReview[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [cities, setCities] = useState<CityRecord[]>([]);
  const [localities, setLocalities] = useState<LocalityRecord[]>([]);
  const [submissions, setSubmissions] = useState<OfficeFormSubmission[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    const unsubs = [
      subscribeAdminListings(
        (items) => {
          setListings(items);
          setLoading(false);
        },
        (err) => {
          setError(getFriendlyFirestoreMessage(err));
          setLoading(false);
        }
      ),
      subscribeAdminReviews((items) => setReviews(items)),
      subscribeAdminUsers((items) => setUsers(items)),
      subscribeAdminEnquiries((items) => setEnquiries(items)),
      subscribeAdminCities((items) => setCities(items)),
      subscribeAdminLocalities((items) => setLocalities(items)),
      subscribeAdminOfficeForms((items) => setSubmissions(items)),
      subscribeAdminAuditLogs((items) => setAuditLogs(items)),
    ];
    return () => {
      unsubs.forEach((unsub) => unsub());
    };
  }, []);

  const handleInitDatabase = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      const res = await adminInitializeFullDatabase({ uid: user.uid, email: user.email || '' });
      await refreshSiteConfig(true);
      showToast(
        `Firebase initialized: ${res.listings} flats (with videos & details), ${res.reviews} reviews, ${res.cities} cities, and ${res.localities} localities.`,
        'success'
      );
    } catch (err) {
      showToast(getFriendlyFirestoreMessage(err), 'error');
    } finally {
      setSeeding(false);
    }
  };

  const pendingListings = listings.filter((l) => l.status === 'pending_review');
  const publishedListings = listings.filter((l) => l.status === 'published');
  const newEnquiries = enquiries.filter((e) => e.status === 'new');

  return (
    <AdminLayout
      title="Administration overview"
      subtitle={`Live Firebase Firestore counts for ${settings.siteName} across flats, reviews, markets, users, forms, and audit activity.`}
      action={
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" loading={seeding} onClick={handleInitDatabase}>
            <Database className="w-4 h-4" aria-hidden="true" />
            Initialize Firebase DB
          </Button>
          <Link to="/my-listings/new">
            <Button variant="accent" size="sm">
              New listing
            </Button>
          </Link>
        </div>
      }
    >
      {error && (
        <div
          role="alert"
          className="p-4 rounded-[4px] border border-[var(--danger)]/30 bg-[var(--danger-soft)] text-sm text-[var(--danger)] flex items-center justify-between gap-4"
        >
          <span>{error}</span>
          <Button variant="secondary" size="sm" onClick={() => void refreshSiteConfig(true)}>
            Retry
          </Button>
        </div>
      )}

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <StatCard
          icon={<Clock className="w-5 h-5" aria-hidden="true" />}
          label="Pending listings"
          value={loading ? '—' : pendingListings.length}
          detail="Awaiting moderation"
        />
        <StatCard
          icon={<Building2 className="w-5 h-5" aria-hidden="true" />}
          label="Published listings"
          value={loading ? '—' : publishedListings.length}
          detail={`${listings.length} total in Firestore`}
        />
        <StatCard
          icon={<Mail className="w-5 h-5" aria-hidden="true" />}
          label="New enquiries"
          value={loading ? '—' : newEnquiries.length}
          detail={`${enquiries.length} total`}
        />
        <StatCard
          icon={<Users className="w-5 h-5" aria-hidden="true" />}
          label="Registered users"
          value={loading ? '—' : users.length}
          detail="Buyers, owners, staff, admins"
        />
        <StatCard
          icon={<Compass className="w-5 h-5" aria-hidden="true" />}
          label="Configured markets"
          value={loading ? '—' : `${cities.length} / ${localities.length}`}
          detail="Firestore cities / localities"
        />
        <StatCard
          icon={<MessageSquareQuote className="w-5 h-5" aria-hidden="true" />}
          label="Flat reviews"
          value={loading ? '—' : reviews.length}
          detail={`${reviews.filter((r) => r.status === 'published').length} published · ${submissions.length} form submissions`}
        />
      </div>

      {/* Two-Column Needs Attention + Recent Enquiries */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <section className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-[var(--ink)]">Needs attention</h2>
            <Link
              to="/admin/listings"
              className="text-xs font-semibold text-[var(--accent)] hover:underline inline-flex items-center gap-1"
            >
              Review all
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          {pendingListings.length === 0 ? (
            <p className="text-sm text-[var(--muted)] py-6 text-center">
              All submitted listings have been reviewed.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--stone)] text-sm">
              {pendingListings.slice(0, 5).map((item) => (
                <li key={item.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      to="/admin/listings"
                      className="font-medium text-[var(--ink)] hover:text-[var(--accent)] line-clamp-1"
                    >
                      {item.title}
                    </Link>
                    <p className="text-xs text-[var(--muted)] mt-0.5 tabular-nums">
                      {item.city} · {formatPrice(item.price, item.currency, item.listingType)} ·{' '}
                      {item.ownerName}
                    </p>
                  </div>
                  <StatusBadge status={item.status} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-[var(--ink)]">Recent enquiries</h2>
            <Link
              to="/admin/enquiries"
              className="text-xs font-semibold text-[var(--accent)] hover:underline inline-flex items-center gap-1"
            >
              Manage enquiries
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          {enquiries.length === 0 ? (
            <p className="text-sm text-[var(--muted)] py-6 text-center">
              No buyer enquiries recorded yet.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--stone)] text-sm">
              {enquiries.slice(0, 5).map((enq) => (
                <li key={enq.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-[var(--ink)] truncate">{enq.listingTitle}</p>
                    <p className="text-xs text-[var(--muted)] mt-0.5">
                      {enq.senderName} · {formatDate(enq.createdAt)}
                    </p>
                  </div>
                  <EnquiryStatusBadge status={enq.status} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Recent Audit Activity */}
      <section className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[var(--ink)] flex items-center gap-2">
            <Activity className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
            Recent admin activity
          </h2>
          <Link
            to="/admin/activity"
            className="text-xs font-semibold text-[var(--accent)] hover:underline inline-flex items-center gap-1"
          >
            Full audit log
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>

        {auditLogs.length === 0 ? (
          <p className="text-sm text-[var(--muted)] py-4 text-center">
            Admin mutations (role changes, settings saves, location edits, listing moderations) are
            logged here automatically.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--stone)] text-sm">
            {auditLogs.slice(0, 5).map((log) => (
              <li key={log.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--ink)]">{log.summary}</p>
                  <p className="text-[11px] text-[var(--muted)]">
                    {log.actorEmail || log.actorUid} · {log.action}
                  </p>
                </div>
                <span className="text-[11px] text-[var(--muted)] tabular-nums shrink-0">
                  {formatDate(log.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AdminLayout>
  );
}
