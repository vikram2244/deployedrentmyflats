import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  Calendar,
  Heart,
  Mail,
  RefreshCw,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useToast } from '../context/ToastContext';
import {
  subscribeUserSentEnquiries,
  updateOwnProfile,
} from '../firebase/firestore';
import { getFriendlyFirestoreMessage } from '../firebase/errors';
import type { Enquiry } from '../types';
import { formatDate } from '../utils/format';
import { isValidPhone } from '../utils/validation';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/FormFields';
import { EnquiryStatusBadge, RoleBadge } from '../components/ui/Badge';
import { StatCard } from '../components/ui/StatCard';
import { EmptyState } from '../components/ui/EmptyState';
import { ListingCard } from '../components/listings/ListingCard';
import { ListingCardSkeleton, TableRowSkeleton } from '../components/ui/Skeleton';

export function DashboardPage() {
  useDocumentTitle('Member Dashboard', 'View your saved flats, sent enquiries, and account settings.');

  const {
    user,
    profile,
    isAdmin,
    isOwnerOrAdmin,
    savedIds,
    toggleSaveFlat,
    resendVerificationEmail,
    refreshAuthUser,
    refreshProfile,
    signOut,
  } = useAuth();
  const { publishedListings, listingsLoading } = useSiteConfig();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [enquiriesLoading, setEnquiriesLoading] = useState(true);

  const savedListings = useMemo(
    () => publishedListings.filter((item) => savedIds.has(item.id)),
    [publishedListings, savedIds]
  );
  const loadingData = listingsLoading || enquiriesLoading;

  // Account edit state
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [contactPublic, setContactPublic] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [refreshingVerify, setRefreshingVerify] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setPhone(profile.phone);
      setContactPublic(profile.contactPublic);
    }
  }, [profile]);

  useEffect(() => {
    if (!user || !user.emailVerified) {
      setEnquiries([]);
      setEnquiriesLoading(false);
      return;
    }
    setEnquiriesLoading(true);
    const unsub = subscribeUserSentEnquiries(user.uid, (items) => {
      setEnquiries(items);
      setEnquiriesLoading(false);
    });
    return () => unsub();
  }, [user]);

  const handleRemoveSaved = async (listingId: string) => {
    try {
      await toggleSaveFlat(listingId);
      showToast('Removed from saved flats.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to remove saved flat.', 'error');
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setProfileError(null);

    if (displayName.trim().length < 2) {
      setProfileError('Display name must be at least 2 characters.');
      return;
    }
    if (!isValidPhone(phone)) {
      setProfileError('Enter a valid phone number.');
      return;
    }
    if (!user.emailVerified) {
      setProfileError('Verify your email address before saving profile updates.');
      return;
    }

    setProfileSaving(true);
    try {
      await updateOwnProfile(user.uid, { displayName, phone, contactPublic });
      await refreshProfile();
      showToast('Account details updated.', 'success');
    } catch (err) {
      setProfileError(getFriendlyFirestoreMessage(err));
    } finally {
      setProfileSaving(false);
    }
  };

  const handleResendVerification = async () => {
    setResending(true);
    try {
      await resendVerificationEmail();
      showToast('Verification email sent. Check your inbox.', 'success');
    } catch {
      showToast('Could not resend verification email right now.', 'error');
    } finally {
      setResending(false);
    }
  };

  const handleRefreshVerification = async () => {
    setRefreshingVerify(true);
    try {
      await refreshAuthUser();
      showToast('Account verification status refreshed.', 'info');
    } catch {
      showToast('Unable to refresh status.', 'error');
    } finally {
      setRefreshingVerify(false);
    }
  };

  const initials = (profile?.displayName || user?.email || 'V').slice(0, 2).toUpperCase();

  return (
    <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-10 lg:py-14 space-y-10">
      {/* Unverified Email Banner */}
      {user && !user.emailVerified && (
        <div
          role="alert"
          className="p-5 rounded-[4px] border border-[var(--warn)]/40 bg-[var(--warn-soft)]/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[var(--warn)] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[var(--ink)]">
                Verify your email address to activate saving flats and enquiries
              </p>
              <p className="text-xs text-[var(--ink-soft)] mt-0.5">
                We sent a verification link to <strong>{user.email}</strong>. Click the link, then
                refresh status below.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              loading={resending}
              onClick={handleResendVerification}
            >
              Resend link
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={refreshingVerify}
              onClick={handleRefreshVerification}
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              I’ve verified
            </Button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--stone)]">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-[var(--ink)]">
            Welcome back, {profile?.displayName || user?.displayName || 'Member'}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2.5 text-sm text-[var(--muted)]">
            <span>{user?.email}</span>
            <span aria-hidden="true">·</span>
            <RoleBadge role={isAdmin ? 'admin' : profile?.role || 'user'} />
          </div>
        </div>

        <div className="flex items-center gap-3">
          {isOwnerOrAdmin && (
            <Link to="/my-listings">
              <Button variant="secondary" size="sm">
                <Building2 className="w-4 h-4" aria-hidden="true" />
                My listings
              </Button>
            </Link>
          )}
          {isAdmin && (
            <Link to="/admin">
              <Button variant="accent" size="sm">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                Admin console
              </Button>
            </Link>
          )}
          <div
            aria-hidden="true"
            className="w-11 h-11 rounded-[4px] bg-[var(--ink)] text-[var(--paper)] font-semibold text-sm flex items-center justify-center shrink-0"
          >
            {initials}
          </div>
        </div>
      </div>

      {/* 3 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <StatCard
          icon={<Heart className="w-5 h-5" aria-hidden="true" />}
          label="Saved flats"
          value={savedIds.size}
          detail="Shortlisted for review"
        />
        <StatCard
          icon={<Mail className="w-5 h-5" aria-hidden="true" />}
          label="Enquiries sent"
          value={enquiries.length}
          detail="Direct owner messages"
        />
        <StatCard
          icon={<Calendar className="w-5 h-5" aria-hidden="true" />}
          label="Member since"
          value={formatDate(profile?.createdAt || user?.metadata.creationTime || '')}
          detail={user?.emailVerified ? 'Email verified' : 'Pending email verification'}
        />
      </div>

      {/* Dedicated Member Sections Strip */}
      <nav aria-label="Account sections" className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { to: '/saved', label: 'Saved flats', sub: `${savedIds.size} shortlisted` },
          { to: '/compare', label: 'Compare flats', sub: 'Side-by-side table' },
          { to: '/enquiries', label: 'My enquiries', sub: `${enquiries.length} sent` },
          { to: '/profile', label: 'Profile & privacy', sub: 'Account details' },
        ].map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="p-4 rounded-[4px] border border-[var(--stone)] bg-[var(--paper-elevated)] hover:border-[var(--accent)] transition-colors"
          >
            <p className="text-sm font-semibold text-[var(--ink)]">{item.label}</p>
            <p className="text-xs text-[var(--muted)] mt-0.5">{item.sub}</p>
          </Link>
        ))}
      </nav>

      {/* Saved Flats Grid */}
      <section aria-labelledby="saved-flats-heading" className="space-y-5">
        <div className="flex items-center justify-between gap-4">
          <h2 id="saved-flats-heading" className="font-display text-2xl font-medium text-[var(--ink)]">
            Saved flats
          </h2>
          <Link to="/properties" className="text-sm font-semibold text-[var(--accent)] hover:underline">
            Explore more flats →
          </Link>
        </div>

        {loadingData ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, idx) => (
              <ListingCardSkeleton key={idx} />
            ))}
          </div>
        ) : savedListings.length === 0 ? (
          <EmptyState
            icon={<Heart className="w-6 h-6" aria-hidden="true" />}
            title="No saved flats yet"
            description="Tap the heart icon on any listing to build your shortlist and compare residences side by side."
            action={
              <Link to="/properties">
                <Button variant="primary">Browse flats</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {savedListings.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                showRemoveSaved
                onRemoveSaved={handleRemoveSaved}
              />
            ))}
          </div>
        )}
      </section>

      {/* Recent Enquiries Table */}
      <section aria-labelledby="enquiries-heading" className="space-y-4">
        <h2 id="enquiries-heading" className="font-display text-2xl font-medium text-[var(--ink)]">
          Recent enquiries
        </h2>

        <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--stone)] text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
                <th className="px-4 py-3">Listing</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--stone)]">
              {loadingData ? (
                Array.from({ length: 2 }).map((_, i) => <TableRowSkeleton key={i} cols={4} />)
              ) : enquiries.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-sm text-[var(--muted)]">
                    You have not sent any property enquiries yet.
                  </td>
                </tr>
              ) : (
                enquiries.map((item) => (
                  <tr key={item.id} className="hover:bg-[var(--paper)]/60">
                    <td className="px-4 py-3.5 font-medium text-[var(--ink)]">{item.listingTitle}</td>
                    <td className="px-4 py-3.5 text-[var(--muted)] tabular-nums">
                      {formatDate(item.createdAt)}
                    </td>
                    <td className="px-4 py-3.5">
                      <EnquiryStatusBadge status={item.status} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        to={`/properties/${item.listingId}`}
                        className="text-xs font-semibold text-[var(--accent)] hover:underline whitespace-nowrap"
                      >
                        View listing →
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Account Panel */}
      <section aria-labelledby="account-panel-heading" className="max-w-2xl space-y-4">
        <h2 id="account-panel-heading" className="font-display text-2xl font-medium text-[var(--ink)]">
          Account details
        </h2>

        <form
          onSubmit={handleProfileSave}
          className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-6 space-y-4"
        >
          {profileError && (
            <div
              role="alert"
              className="p-3 rounded-[4px] border border-[var(--danger)]/30 bg-[var(--danger-soft)] text-xs text-[var(--danger)]"
            >
              {profileError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full name"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
            <Input label="Email address" value={user?.email || ''} disabled />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Phone number"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98450 00000"
            />
            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-[var(--ink)]">Account role</span>
              <div className="min-h-[44px] px-3.5 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] flex items-center justify-between">
                <RoleBadge role={isAdmin ? 'admin' : profile?.role || 'user'} />
                <span className="text-xs text-[var(--muted)]">Read-only</span>
              </div>
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-sm text-[var(--ink)] pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={contactPublic}
              onChange={(e) => setContactPublic(e.target.checked)}
              className="w-4 h-4 mt-0.5 accent-[var(--accent)]"
            />
            <span>
              Allow displaying my contact phone on new owner listings by default (can still be
              toggled per listing).
            </span>
          </label>

          <div className="pt-3 border-t border-[var(--stone)] flex flex-wrap items-center justify-between gap-3">
            <Button type="submit" variant="primary" loading={profileSaving}>
              Save account details
            </Button>
            <Button
              variant="ghost"
              onClick={async () => {
                await signOut();
                showToast('Signed out.', 'info');
                navigate('/');
              }}
            >
              Sign out
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
