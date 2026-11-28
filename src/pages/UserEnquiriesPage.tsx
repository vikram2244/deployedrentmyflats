import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, FileText, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import { subscribeUserOfficeForms, subscribeUserSentEnquiries } from '../firebase/firestore';
import type { Enquiry, OfficeFormSubmission } from '../types';
import { formatDate } from '../utils/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { EnquiryStatusBadge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { TableRowSkeleton } from '../components/ui/Skeleton';

export function UserEnquiriesPage() {
  const { settings } = useSiteConfig();
  useDocumentTitle('My Enquiries', `Track your sent flat enquiries and form requests on ${settings.siteName}.`);

  const { user } = useAuth();
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [formSubmissions, setFormSubmissions] = useState<OfficeFormSubmission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    const unsubs: Array<() => void> = [];
    if (user.emailVerified) {
      unsubs.push(
        subscribeUserSentEnquiries(user.uid, (items) => {
          setEnquiries(items);
          setLoading(false);
        })
      );
    } else {
      setEnquiries([]);
    }
    unsubs.push(
      subscribeUserOfficeForms(user.uid, (forms) => {
        setFormSubmissions(forms);
        setLoading(false);
      })
    );
    return () => {
      unsubs.forEach((u) => u());
    };
  }, [user]);

  return (
    <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-10 lg:py-14 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--stone)]">
        <div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--ink)] mb-3"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back to dashboard
          </Link>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-[var(--ink)]">
            My enquiries &amp; requests
          </h1>
          <p className="mt-1.5 text-sm text-[var(--muted)]">
            Track property enquiries sent to owners and submitted client forms.
          </p>
        </div>
        <Link to="/properties">
          <Button variant="primary" size="sm">
            Browse flats
          </Button>
        </Link>
      </div>

      {/* Listing Enquiries */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-medium text-[var(--ink)] flex items-center gap-2">
          <Mail className="w-5 h-5 text-[var(--accent)]" aria-hidden="true" />
          Flat enquiries ({enquiries.length})
        </h2>

        <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--stone)] text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
                <th className="px-4 py-3">Listing</th>
                <th className="px-4 py-3">Message</th>
                <th className="px-4 py-3">Sent on</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--stone)]">
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => <TableRowSkeleton key={i} cols={5} />)
              ) : enquiries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-sm text-[var(--muted)]">
                    {user && !user.emailVerified
                      ? 'Verify your email address in Profile to send and track property enquiries.'
                      : 'You have not sent any flat enquiries yet.'}
                  </td>
                </tr>
              ) : (
                enquiries.map((item) => (
                  <tr key={item.id} className="hover:bg-[var(--paper)]/60">
                    <td className="px-4 py-3.5 font-medium text-[var(--ink)]">{item.listingTitle}</td>
                    <td className="px-4 py-3.5 text-[var(--ink-soft)] max-w-sm truncate">
                      {item.message}
                    </td>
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
                        View flat →
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Submitted Client Forms */}
      {settings.features.formsEnabled && (
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-medium text-[var(--ink)] flex items-center gap-2">
            <FileText className="w-5 h-5 text-[var(--accent)]" aria-hidden="true" />
            Submitted forms ({formSubmissions.length})
          </h2>

          <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--stone)] text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Form</th>
                  <th className="px-4 py-3">Summary</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--stone)]">
                {loading ? (
                  Array.from({ length: 2 }).map((_, i) => <TableRowSkeleton key={i} cols={5} />)
                ) : formSubmissions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-sm text-[var(--muted)]">
                      No digital forms submitted under your account yet.
                    </td>
                  </tr>
                ) : (
                  formSubmissions.map((sub) => (
                    <tr key={sub.id} className="hover:bg-[var(--paper)]/60">
                      <td className="px-4 py-3.5 font-mono-num text-xs text-[var(--ink)]">
                        {sub.referenceNo}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-[var(--ink)]">
                        {sub.formType.replace(/_/g, ' ')}
                      </td>
                      <td className="px-4 py-3.5 text-[var(--ink-soft)] max-w-xs truncate">
                        {sub.summary}
                      </td>
                      <td className="px-4 py-3.5 text-[var(--muted)] tabular-nums">
                        {formatDate(sub.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-semibold uppercase text-[var(--accent)]">
                        {sub.status}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
