import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ArrowLeft } from 'lucide-react';
import { ASSETS } from '../data/sampleListings';
import { useAuth } from '../context/AuthContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import { getFriendlyAuthError } from '../firebase/errors';
import { isValidEmail } from '../utils/validation';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { BrandLogo } from '../components/brand/BrandLogo';
import { Button } from '../components/ui/Button';
import { FloatingInput } from '../components/ui/FormFields';
import { SafeImage } from '../components/ui/SafeImage';

export function ForgotPasswordPage() {
  const { settings } = useSiteConfig();
  useDocumentTitle(
    'Reset Password',
    `Reset your ${settings.siteName} account password by email.`
  );

  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isValidEmail(email)) {
      setError('Enter the email address associated with your account.');
      return;
    }

    setLoading(true);
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] grid grid-cols-1 lg:grid-cols-12">
      <div className="hidden lg:flex lg:col-span-5 relative bg-[#0E1B2A] text-[#FAF8F4] flex-col justify-between p-12 overflow-hidden">
        <SafeImage
          src={settings.heroImageUrl || ASSETS.skyline}
          alt={`${settings.siteName} residential skyline`}
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="relative z-10">
          <BrandLogo size="md" inverse />
        </div>
        <div className="relative z-10 max-w-md">
          <p className="font-display text-3xl font-medium leading-snug">
            Account recovery made simple.
          </p>
          <p className="mt-3 text-sm text-[#C9C1B3]">
            We will send a secure Firebase password reset link directly to your registered inbox.
          </p>
        </div>
      </div>

      <div className="lg:col-span-7 flex items-center justify-center px-6 py-12 bg-[var(--paper)]">
        <div className="w-full max-w-md bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-7 sm:p-9">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--ink)] mb-5"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back to sign in
          </Link>

          {sent ? (
            <div className="py-4 space-y-3" role="status">
              <div className="w-11 h-11 rounded-[4px] bg-[var(--success-soft)] text-[var(--success)] flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
              </div>
              <h1 className="font-display text-2xl font-medium text-[var(--ink)]">
                Reset link sent
              </h1>
              <p className="text-sm text-[var(--muted)] leading-relaxed">
                If an account exists for <strong className="text-[var(--ink)]">{email}</strong>, a
                password reset email is on its way. Check your spam folder if it does not arrive
                within a few minutes.
              </p>
              <div className="pt-2">
                <Link to="/login">
                  <Button variant="primary">Return to sign in</Button>
                </Link>
              </div>
            </div>
          ) : (
            <>
              <h1 className="font-display text-3xl font-medium text-[var(--ink)]">
                Reset password
              </h1>
              <p className="mt-1.5 text-sm text-[var(--muted)]">
                Enter your email address and we will send instructions to choose a new password.
              </p>

              <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
                <FloatingInput
                  label="Email address"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  error={error || undefined}
                />
                <Button type="submit" variant="primary" fullWidth size="lg" loading={loading}>
                  Send reset email
                </Button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
