import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, FileText, Globe, Mail, MapPin, Phone } from 'lucide-react';
import { submitContactMessage } from '../firebase/firestore';
import { getFriendlyFirestoreMessage } from '../firebase/errors';
import { useAuth } from '../context/AuthContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useToast } from '../context/ToastContext';
import { getVisibleFormsForUser } from '../utils/listingLogic';
import { validateContactForm, type ValidationErrors } from '../utils/validation';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { BrandCredentials } from '../components/brand/BrandCredentials';
import { Button } from '../components/ui/Button';
import { Input, Textarea } from '../components/ui/FormFields';

export function ContactPage() {
  const { settings, pages, cities, forms } = useSiteConfig();
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const contactPage = pages.contact;

  useDocumentTitle(
    contactPage.seoTitle || `Contact ${settings.siteName}`,
    contactPage.seoDescription || contactPage.summary || settings.seoDefaultDescription
  );

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.phone) setPhone((prev) => prev || profile.phone || '');
  }, [profile?.phone]);

  const activeCities = useMemo(() => cities.filter((c) => c.enabled), [cities]);
  const quickForms = useMemo(() => {
    if (!settings.features.formsEnabled) return [];
    return getVisibleFormsForUser(forms, {
      isSignedIn: Boolean(user),
      role: profile?.role,
    }).filter((f) => f.accessLevel === 'public');
  }, [forms, settings.features.formsEnabled, user, profile?.role]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (honeypot.trim()) {
      setSubmitted(true);
      return;
    }

    const nextErrors = validateContactForm({ name, email, phone, subject, message });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await submitContactMessage({
        name,
        email,
        phone,
        subject,
        message,
        senderUid: user?.uid || '',
      });
      setSubmitted(true);
      showToast(`Message received by ${settings.siteName}.`, 'success');
    } catch (err) {
      setSubmitError(getFriendlyFirestoreMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const cleanPhoneHref = `tel:${settings.contactPhone.replace(/[^+\d]/g, '')}`;

  return (
    <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-12 lg:py-20 space-y-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left: Office Details */}
        <div className="lg:col-span-5 space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
              {contactPage.eyebrow || `Contact ${settings.siteName}`}
            </p>
            <h1 className="mt-2 font-display text-4xl font-medium text-[var(--ink)] leading-tight">
              {contactPage.title || `Get in touch with ${settings.siteName}`}
            </h1>
            <p className="mt-3 text-sm text-[var(--muted)] leading-relaxed">
              {contactPage.summary}
            </p>
          </div>

          <div className="border-t border-[var(--stone)] pt-6 space-y-4 text-sm">
            {settings.contactPhone && (
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[var(--accent)] mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[var(--ink)]">Phone</p>
                  <a
                    href={cleanPhoneHref}
                    className="text-[var(--accent)] font-medium hover:underline tabular-nums"
                  >
                    {settings.contactPhone}
                  </a>
                </div>
              </div>
            )}

            {settings.contactEmail && (
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[var(--accent)] mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[var(--ink)]">Email</p>
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className="text-[var(--muted)] hover:text-[var(--ink)]"
                  >
                    {settings.contactEmail}
                  </a>
                </div>
              </div>
            )}

            {settings.websiteUrl && (
              <div className="flex items-start gap-3">
                <Globe className="w-4 h-4 text-[var(--accent)] mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[var(--ink)]">Website</p>
                  <p className="text-[var(--muted)]">{settings.websiteUrl}</p>
                </div>
              </div>
            )}

            {settings.officeAddress && (
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[var(--accent)] mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[var(--ink)]">Office &amp; Active Cities</p>
                  <p className="text-[var(--muted)]">{settings.officeAddress}</p>
                  {activeCities.length > 0 && (
                    <p className="text-xs text-[var(--muted)] mt-1">
                      Serving: {activeCities.map((c) => c.name).join(' · ')}
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="flex items-start gap-3">
              <Clock className="w-4 h-4 text-[var(--accent)] mt-1 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[var(--ink)]">Response Hours</p>
                <p className="text-[var(--muted)]">Monday – Saturday, 9:30 AM – 6:30 PM IST</p>
              </div>
            </div>
          </div>

          {/* Direct Links to Public Client Forms ONLY */}
          {quickForms.length > 0 && (
            <div className="p-4 rounded-[4px] border border-[var(--stone)] bg-[var(--paper-elevated)] space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted)] flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
                Client Forms
              </p>
              <div className="flex flex-wrap gap-2">
                {quickForms.map((form) => (
                  <Link
                    key={form.id}
                    to={`/forms/${form.slug}`}
                    className="text-xs font-semibold px-2.5 py-1.5 rounded-[3px] border border-[var(--stone)] hover:border-[var(--accent)] text-[var(--ink)]"
                  >
                    {form.shortTitle || form.title}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Contact Form */}
        <div className="lg:col-span-7">
          <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-6 sm:p-8">
            {submitted ? (
              <div className="py-10 text-center space-y-3" role="status">
                <div className="w-12 h-12 mx-auto rounded-[4px] bg-[var(--success-soft)] text-[var(--success)] flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                </div>
                <h2 className="font-display text-2xl font-medium text-[var(--ink)]">
                  Thank you for reaching out
                </h2>
                <p className="text-sm text-[var(--muted)] max-w-md mx-auto leading-relaxed">
                  Your message has been logged with {settings.siteName}. Our team will reply to{' '}
                  <strong className="text-[var(--ink)]">{email}</strong> shortly.
                </p>
                <div className="pt-3">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setSubmitted(false);
                      setSubject('');
                      setMessage('');
                    }}
                  >
                    Send another message
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <h2 className="font-display text-2xl font-medium text-[var(--ink)]">
                  Send a message
                </h2>

                {/* Hidden spam honeypot */}
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="contact-company-website">Leave blank</label>
                  <input
                    id="contact-company-website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>

                {submitError && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-[4px] border border-[var(--danger)]/30 bg-[var(--danger-soft)] text-sm text-[var(--danger)]"
                  >
                    {submitError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Full name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    error={errors.name}
                    placeholder="Priya Menon"
                  />
                  <Input
                    label="Email address"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    error={errors.email}
                    placeholder="priya@example.com"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Phone number (optional)"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    error={errors.phone}
                    placeholder="+91 98765 43210"
                  />
                  <Input
                    label="Subject"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    error={errors.subject}
                    placeholder="3 BHK enquiry / Owner listing question"
                  />
                </div>

                <Textarea
                  label="Message"
                  required
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  error={errors.message}
                  placeholder="Share your preferred city, locality, configuration, or listing question…"
                />

                <Button type="submit" variant="accent" size="lg" loading={submitting}>
                  Send message
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Optional Rent My Flats Brand Card ONLY when Rent My Flats preset is active */}
      {settings.activeBrandPreset === 'rent_my_flats' && (
        <div className="pt-8 border-t border-[var(--stone)]">
          <BrandCredentials showKitPreview={false} />
        </div>
      )}
    </div>
  );
}
