import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ASSETS } from '../data/sampleListings';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import { getFriendlyAuthError } from '../firebase/errors';
import { isValidEmail } from '../utils/validation';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { BrandLogo } from '../components/brand/BrandLogo';
import { Button } from '../components/ui/Button';
import { FloatingInput } from '../components/ui/FormFields';
import { SafeImage } from '../components/ui/SafeImage';

function GoogleLogo() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29A7.18 7.18 0 0 1 4.9 12c0-.79.14-1.56.38-2.29v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1c.95-2.84 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}

export function LoginPage() {
  const { settings } = useSiteConfig();
  useDocumentTitle('Sign In', `Sign in to ${settings.siteName} with Google or email and password.`);

  const { signInWithGoogle, signInWithEmail } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get('returnTo') || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [loadingEmail, setLoadingEmail] = useState(false);
  const [loadingGoogle, setLoadingGoogle] = useState(false);

  const safeRedirect = returnTo.startsWith('/') ? returnTo : '/dashboard';

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setLoadingGoogle(true);
    try {
      await signInWithGoogle();
      showToast(`Welcome back to ${settings.siteName}.`, 'success');
      navigate(safeRedirect, { replace: true });
    } catch (err) {
      setAuthError(getFriendlyAuthError(err));
    } finally {
      setLoadingGoogle(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const nextErrors: { email?: string; password?: string } = {};
    if (!isValidEmail(email)) nextErrors.email = 'Enter a valid email address.';
    if (!password) nextErrors.password = 'Enter your password.';
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setLoadingEmail(true);
    try {
      await signInWithEmail(email, password);
      showToast('Signed in successfully.', 'success');
      navigate(safeRedirect, { replace: true });
    } catch (err) {
      setAuthError(getFriendlyAuthError(err));
    } finally {
      setLoadingEmail(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:col-span-5 relative bg-[#0E1B2A] text-[#FAF8F4] flex-col justify-between p-12 overflow-hidden">
        <SafeImage
          src={settings.heroImageUrl || ASSETS.seaView}
          alt={`${settings.siteName} featured residential architecture`}
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="relative z-10">
          <BrandLogo size="md" inverse />
        </div>
        <div className="relative z-10 max-w-md">
          <blockquote className="font-display text-3xl font-medium leading-snug">
            “A well-chosen home begins with honest details and direct conversations.”
          </blockquote>
          <p className="mt-4 text-sm text-[#C9C1B3]">
            Save residences, compare flats, manage enquiries, and publish listings under one
            verified {settings.siteName} account.
          </p>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="lg:col-span-7 flex items-center justify-center px-6 py-12 bg-[var(--paper)]">
        <div className="w-full max-w-md bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-7 sm:p-9">
          <div className="lg:hidden mb-6">
            <BrandLogo size="sm" />
          </div>
          <h1 className="font-display text-3xl font-medium text-[var(--ink)]">Sign in</h1>
          <p className="mt-1.5 text-sm text-[var(--muted)]">
            Access your saved flats, enquiries, and owner listings.
          </p>

          {authError && (
            <div
              role="alert"
              className="mt-5 p-3.5 rounded-[4px] border border-[var(--danger)]/30 bg-[var(--danger-soft)] text-xs text-[var(--danger)] leading-relaxed"
            >
              {authError}
            </div>
          )}

          <div className="mt-6">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loadingGoogle || loadingEmail}
              className="w-full h-11 px-4 rounded-[4px] border border-[var(--stone)] bg-white text-[#0E1B2A] hover:border-[#0E1B2A] font-semibold text-sm inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
            >
              <GoogleLogo />
              {loadingGoogle ? 'Connecting to Google…' : 'Continue with Google'}
            </button>
          </div>

          <div className="my-6 flex items-center gap-3">
            <div className="flex-1 h-px bg-[var(--stone)]" />
            <span className="text-xs font-medium text-[var(--muted)]">or</span>
            <div className="flex-1 h-px bg-[var(--stone)]" />
          </div>

          <form onSubmit={handleEmailSubmit} noValidate className="space-y-4">
            <FloatingInput
              label="Email address"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={fieldErrors.email}
            />
            <FloatingInput
              label="Password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={fieldErrors.password}
            />

            <div className="flex justify-end">
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-[var(--accent)] hover:underline"
              >
                Forgot password?
              </Link>
            </div>

            <Button type="submit" variant="primary" fullWidth size="lg" loading={loadingEmail}>
              Sign in with email
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-[var(--muted)]">
            New to {settings.siteName}?{' '}
            <Link to="/register" className="font-semibold text-[var(--accent)] hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
