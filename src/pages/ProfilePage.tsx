import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, CheckCircle2, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useToast } from '../context/ToastContext';
import { updateOwnProfile } from '../firebase/firestore';
import { getFriendlyFirestoreMessage } from '../firebase/errors';
import { isValidPhone } from '../utils/validation';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { RoleBadge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/FormFields';

export function ProfilePage() {
  const { settings } = useSiteConfig();
  useDocumentTitle('Account Profile', `Manage your profile and privacy preferences on ${settings.siteName}.`);

  const {
    user,
    profile,
    isAdmin,
    resendVerificationEmail,
    refreshAuthUser,
    refreshProfile,
    signOut,
  } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [contactPublic, setContactPublic] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setPhone(profile.phone);
      setContactPublic(profile.contactPublic);
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);

    if (displayName.trim().length < 2) {
      setError('Display name must be at least 2 characters.');
      return;
    }
    if (!isValidPhone(phone)) {
      setError('Enter a valid phone number.');
      return;
    }
    if (!user.emailVerified) {
      setError('Verify your email address before saving profile updates.');
      return;
    }

    setSaving(true);
    try {
      await updateOwnProfile(user.uid, { displayName, phone, contactPublic });
      await refreshProfile();
      showToast('Profile saved.', 'success');
    } catch (err) {
      setError(getFriendlyFirestoreMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-6 lg:px-10 py-10 lg:py-14 space-y-8">
      <div>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--ink)] mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Back to dashboard
        </Link>
        <h1 className="font-display text-3xl sm:text-4xl font-medium text-[var(--ink)]">
          Account profile &amp; privacy
        </h1>
        <p className="mt-1.5 text-sm text-[var(--muted)]">
          Update your display name, contact number, and owner contact visibility preferences.
        </p>
      </div>

      {user && !user.emailVerified && (
        <div
          role="alert"
          className="p-5 rounded-[4px] border border-[var(--warn)]/40 bg-[var(--warn-soft)]/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[var(--warn)] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[var(--ink)]">Email verification pending</p>
              <p className="text-xs text-[var(--ink-soft)] mt-0.5">
                Verify <strong>{user.email}</strong> to edit your profile, save flats, or submit
                enquiries.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              loading={resending}
              onClick={async () => {
                setResending(true);
                try {
                  await resendVerificationEmail();
                  showToast('Verification link sent.', 'success');
                } catch {
                  showToast('Unable to send email right now.', 'error');
                } finally {
                  setResending(false);
                }
              }}
            >
              Resend link
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={refreshing}
              onClick={async () => {
                setRefreshing(true);
                try {
                  await refreshAuthUser();
                  showToast('Verification status refreshed.', 'info');
                } finally {
                  setRefreshing(false);
                }
              }}
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              Refresh
            </Button>
          </div>
        </div>
      )}

      {user && user.emailVerified && (
        <div className="p-4 rounded-[4px] border border-[var(--success)]/30 bg-[var(--success-soft)]/50 flex items-center gap-2.5 text-xs text-[var(--success)] font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Email verified ({user.email})</span>
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-6 sm:p-8 space-y-5"
      >
        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-[4px] border border-[var(--danger)]/30 bg-[var(--danger-soft)] text-xs text-[var(--danger)]"
          >
            {error}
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
              <RoleBadge role={isAdmin ? 'admin' : profile?.role || 'buyer'} />
              <span className="text-xs text-[var(--muted)]">Managed by admin</span>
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
            Allow displaying my contact phone on new owner listings by default (can still be toggled
            individually per listing).
          </span>
        </label>

        <div className="pt-4 border-t border-[var(--stone)] flex flex-wrap items-center justify-between gap-3">
          <Button type="submit" variant="primary" loading={saving}>
            Save changes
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
    </div>
  );
}
