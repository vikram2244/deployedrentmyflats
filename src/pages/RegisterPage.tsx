import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ASSETS } from '../data/sampleListings';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import { getFriendlyAuthError } from '../firebase/errors';
import {
  evaluatePasswordStrength,
  validateRegistration,
  type ValidationErrors,
} from '../utils/validation';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { BrandLogo } from '../components/brand/BrandLogo';
import { Button } from '../components/ui/Button';
import { FloatingInput } from '../components/ui/FormFields';
import { SafeImage } from '../components/ui/SafeImage';

export function RegisterPage() {
  const { settings } = useSiteConfig();
  useDocumentTitle(
    'Create Account',
    `Register as a buyer or flat owner on ${settings.siteName} to shortlist flats or list your property.`
  );

  const { registerWithEmail, signInWithGoogle } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [accountType, setAccountType] = useState<'user' | 'owner'>('user');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingGoogle, setLoadingGoogle] = useState(false);

  const strength = evaluatePasswordStrength(password);
  const strengthColors = [
    'bg-[var(--stone)]',
    'bg-[var(--danger)]',
    'bg-[var(--warn)]',
    'bg-[var(--accent)]',
    'bg-[var(--success)]',
  ];

  const handleGoogleRegister = async () => {
    setAuthError(null);
    setLoadingGoogle(true);
    try {
      await signInWithGoogle(accountType);
      showToast(`Account ready. Welcome to ${settings.siteName}.`, 'success');
      navigate(accountType === 'owner' ? '/my-listings' : '/dashboard', { replace: true });
    } catch (err) {
      setAuthError(getFriendlyAuthError(err));
    } finally {
      setLoadingGoogle(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const nextErrors = validateRegistration({
      displayName,
      email,
      password,
      confirmPassword,
      phone,
    });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setLoading(true);
    try {
      await registerWithEmail({
        displayName,
        email,
        password,
        phone,
        role: accountType,
      });
      showToast('Account created! Check your inbox to verify your email.', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setAuthError(getFriendlyAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:col-span-5 relative bg-[#0E1B2A] text-[#FAF8F4] flex-col justify-between p-12 overflow-hidden">
        <SafeImage
          src={settings.heroImageUrl || ASSETS.penthouse}
          alt={`${settings.siteName} sunlit terrace penthouse`}
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="relative z-10">
          <BrandLogo size="md" inverse />
        </div>
        <div className="relative z-10 max-w-md">
          <blockquote className="font-display text-3xl font-medium leading-snug">
            “List directly with clarity, or shortlist homes curated for lasting value.”
          </blockquote>
          <p className="mt-4 text-sm text-[#C9C1B3]">
            Choose a Buyer or Owner profile today. Administrator access is provisioned exclusively
            by the site owner.
          </p>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="lg:col-span-7 flex items-center justify-center px-6 py-12 bg-[var(--paper)]">
        <div className="w-full max-w-md bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-7 sm:p-9">
          <div className="lg:hidden mb-6">
            <BrandLogo size="sm" />
          </div>
          <h1 className="font-display text-3xl font-medium text-[var(--ink)]">Create account</h1>
          <p className="mt-1.5 text-sm text-[var(--muted)]">
            Join {settings.siteName} to save flats, enquire, or list your residence.
          </p>

          {/* Buyer / Owner Segmented Control */}
          <div className="mt-6" role="radiogroup" aria-label="Account type">
            <span className="block text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted)] mb-2">
              Account type
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                role="radio"
                aria-checked={accountType === 'user'}
                onClick={() => setAccountType('user')}
                className={`p-3 rounded-[4px] border text-left transition-colors cursor-pointer ${
                  accountType === 'user'
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]/40'
                    : 'border-[var(--stone)] bg-[var(--paper)] hover:border-[var(--ink)]'
                }`}
              >
                <p className="text-sm font-semibold text-[var(--ink)]">Buyer</p>
                <p className="text-xs text-[var(--muted)] mt-0.5">Save, compare &amp; enquire</p>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={accountType === 'owner'}
                onClick={() => setAccountType('owner')}
                className={`p-3 rounded-[4px] border text-left transition-colors cursor-pointer ${
                  accountType === 'owner'
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]/40'
                    : 'border-[var(--stone)] bg-[var(--paper)] hover:border-[var(--ink)]'
                }`}
              >
                <p className="text-sm font-semibold text-[var(--ink)]">Owner</p>
                <p className="text-xs text-[var(--muted)] mt-0.5">Submit &amp; manage flats</p>
              </button>
            </div>
          </div>

          {authError && (
            <div
              role="alert"
              className="mt-5 p-3.5 rounded-[4px] border border-[var(--danger)]/30 bg-[var(--danger-soft)] text-xs text-[var(--danger)] leading-relaxed"
            >
              {authError}
            </div>
          )}

          <div className="mt-5">
            <button
              type="button"
              onClick={handleGoogleRegister}
              disabled={loadingGoogle || loading}
              className="w-full h-11 px-4 rounded-[4px] border border-[var(--stone)] bg-white text-[#0E1B2A] hover:border-[#0E1B2A] font-semibold text-sm inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
            >
              {loadingGoogle ? 'Connecting to Google…' : 'Continue with Google'}
            </button>
          </div>

          <div className="my-5 flex items-center gap-3">
            <div className="flex-1 h-px bg-[var(--stone)]" />
            <span className="text-xs font-medium text-[var(--muted)]">or register with email</span>
            <div className="flex-1 h-px bg-[var(--stone)]" />
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <FloatingInput
              label="Full name"
              required
              autoComplete="name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              error={errors.displayName}
            />

            <FloatingInput
              label="Email address"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
            />

            <FloatingInput
              label="Phone number (optional)"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              error={errors.phone}
            />

            <div>
              <FloatingInput
                label="Password"
                type="password"
                required
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={errors.password}
              />
              {password.length > 0 && (
                <div className="mt-2 space-y-1">
                  <div className="grid grid-cols-4 gap-1">
                    {[1, 2, 3, 4].map((level) => (
                      <div
                        key={level}
                        className={`h-1 rounded-[2px] ${
                          strength.score >= level ? strengthColors[strength.score] : 'bg-[var(--stone)]'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-[var(--muted)]">
                    Password strength: <strong className="text-[var(--ink)]">{strength.label}</strong>
                  </p>
                </div>
              )}
            </div>

            <FloatingInput
              label="Confirm password"
              type="password"
              required
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={errors.confirmPassword}
            />

            <Button type="submit" variant="accent" fullWidth size="lg" loading={loading}>
              Create account
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-[var(--muted)]">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[var(--accent)] hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
