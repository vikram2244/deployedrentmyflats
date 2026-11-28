import React, { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  Info,
  Lock,
  Printer,
  RotateCcw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  DEFAULT_JOB_RESPONSIBILITIES,
  INSPECTION_ITEMS,
  JOINING_DOCUMENTS_CHECKLIST,
} from '../data/companyProfile';
import { submitOfficeForm } from '../firebase/firestore';
import { getFriendlyFirestoreMessage } from '../firebase/errors';
import { useAuth } from '../context/AuthContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useToast } from '../context/ToastContext';
import { canAccessForm, getVisibleFormsForUser } from '../utils/listingLogic';
import {
  amountToIndianWords,
  generateReferenceNumber,
  getTodayIsoDate,
  validateOfficeFormData,
} from '../utils/formHelpers';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { BrandLogo } from '../components/brand/BrandLogo';
import { AccessLevelBadge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import type { OfficeFormType } from '../types';

function createInitialState(
  formType: OfficeFormType,
  prefix: string,
  defaultCityName: string
): Record<string, unknown> {
  const today = getTodayIsoDate();
  const ref = generateReferenceNumber(prefix);

  switch (formType) {
    case 'property_visiting':
      return {
        propertyId: '',
        dateOfVisit: today,
        propertyAddress: '',
        propertyType: '2 BHK',
        clientName: '',
        mobileNumber: '',
        purposeOfVisit: 'For Purchase',
        visitFeedback: '',
      };
    case 'tenant_registration':
      return {
        fullName: '',
        mobileNumber: '',
        email: '',
        occupation: '',
        companyName: '',
        adults: '2',
        children: '0',
        expectedMoveInDate: today,
        preferredLocation: defaultCityName,
        rentMin: '20000',
        rentMax: '45000',
        date: today,
      };
    case 'owner_property_details':
      return {
        ownerName: '',
        mobileNumber: '',
        email: '',
        propertyAddress: '',
        propertyType: '2 BHK',
        furnishingStatus: 'Semi Furnished',
        expectedRent: '',
        securityDeposit: '',
        brokerage: 'As per mutual agreement',
        additionalDetails: '',
      };
    case 'brokerage_receipt':
      return {
        receiptNo: ref,
        date: today,
        receivedFrom: '',
        mobileNumber: '',
        towards: 'Service Fee',
        towardsOther: '',
        propertyAddress: '',
        amountFigures: '',
        amountWords: '',
      };
    case 'property_inspection': {
      const checklist: Record<string, string> = {};
      INSPECTION_ITEMS.forEach((item) => {
        checklist[item.key] = item.okLabel;
      });
      return {
        propertyAddress: '',
        checklist,
        remarks: '',
        inspectedBy: '',
        date: today,
      };
    }
    case 'employee_application':
      return {
        fullName: '',
        positionAppliedFor: 'Property Executive',
        dateOfApplication: today,
        mobileNumber: '',
        email: '',
        currentAddress: '',
        educationQualification: '',
        workExperience: '',
        expectedSalary: '',
        declarationAccepted: false,
      };
    case 'employee_joining':
      return {
        fullName: '',
        dateOfJoining: today,
        designation: 'Property Executive',
        department: 'Property Operations',
        reportingTo: 'Operations Manager',
        documentsSubmitted: ['Aadhaar Card', 'PAN Card', 'Resume'],
      };
    case 'appointment_letter':
      return {
        date: today,
        candidateName: '',
        candidateAddress: '',
        position: 'Property Executive',
        effectiveDate: today,
      };
    case 'employment_agreement':
      return {
        agreementDate: today,
        employeeName: '',
        designation: 'Property Executive',
        dateOfJoining: today,
        salaryCtc: '25000',
        probationMonths: '3',
        workLocation: defaultCityName || 'Primary Office',
        noticePeriod: '30 days',
      };
    case 'job_description':
      return {
        designation: 'Property Executive',
        department: 'Property Operations',
        reportingTo: 'Managing Partner / Operations Head',
        responsibilities: [...DEFAULT_JOB_RESPONSIBILITIES],
      };
  }
}

export function FormDocumentPage() {
  const { formType: slug } = useParams();
  const location = useLocation();
  const { settings, forms, cities } = useSiteConfig();
  const { user, profile, loading: authLoading, isAdmin } = useAuth();
  const { showToast } = useToast();

  const defaultCityName = useMemo(
    () => cities.find((c) => c.enabled)?.name || 'Hyderabad',
    [cities]
  );

  const formConfig = useMemo(() => {
    if (!slug) return undefined;
    const normalized = slug.toLowerCase();
    return forms.find(
      (f) => f.slug.toLowerCase() === normalized || f.formType.replace(/_/g, '-') === normalized
    );
  }, [forms, slug]);

  const visibleForms = useMemo(
    () =>
      getVisibleFormsForUser(forms, {
        isSignedIn: Boolean(user),
        role: profile?.role,
      }),
    [forms, user, profile?.role]
  );

  useDocumentTitle(
    formConfig ? formConfig.title : 'Form Not Found',
    formConfig
      ? `${formConfig.title} — ${settings.siteName} document.`
      : 'Requested form could not be found.'
  );

  const [fields, setFields] = useState<Record<string, unknown>>(() =>
    formConfig ? createInitialState(formConfig.formType, formConfig.referencePrefix, defaultCityName) : {}
  );
  const [honeypot, setHoneypot] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!formConfig) return;
    setFields(createInitialState(formConfig.formType, formConfig.referencePrefix, defaultCityName));
    setErrors({});
    setSubmittedRef(null);
    setSubmitError(null);
  }, [formConfig?.id, defaultCityName]);

  useEffect(() => {
    const phone = profile?.phone;
    if (!formConfig || !phone) return;
    setFields((prev) => {
      if (!('mobileNumber' in prev) || prev.mobileNumber) return prev;
      return { ...prev, mobileNumber: phone };
    });
  }, [formConfig?.id, profile?.phone]);

  if (!formConfig) {
    return (
      <div className="max-w-[960px] mx-auto px-6 py-16">
        <EmptyState
          icon={<FileText className="w-6 h-6" aria-hidden="true" />}
          title="Document form not found"
          description={`Choose one of the authorized ${settings.siteName} forms from our directory.`}
          action={
            <Link to="/forms">
              <Button variant="primary">Browse forms</Button>
            </Link>
          }
        />
      </div>
    );
  }

  // Enforce form access policy before rendering restricted/HR/internal templates
  const viewer = { isSignedIn: Boolean(user), role: profile?.role };
  const hasAccess = canAccessForm(formConfig, viewer);

  if (!hasAccess) {
    if (authLoading) {
      return (
        <div className="max-w-[960px] mx-auto px-6 py-20 text-center text-sm text-[var(--muted)]">
          Checking document access permissions…
        </div>
      );
    }
    if (!user && formConfig.accessLevel !== 'public') {
      const returnTo = encodeURIComponent(location.pathname + location.search);
      return <Navigate to={`/login?returnTo=${returnTo}`} replace />;
    }
    return (
      <div className="max-w-[960px] mx-auto px-6 py-16">
        <EmptyState
          icon={<Lock className="w-6 h-6" aria-hidden="true" />}
          title="Restricted internal document"
          description={`"${formConfig.title}" is restricted to ${formConfig.accessLevel} accounts under ${settings.siteName} forms governance.`}
          action={
            <Link to="/forms">
              <Button variant="primary">Return to available forms</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const updateField = (key: string, value: unknown) => {
    setFields((prev) => {
      const next = { ...prev, [key]: value };
      if (formConfig.formType === 'brokerage_receipt' && key === 'amountFigures') {
        const numeric = Number(String(value).replace(/[^0-9.]/g, ''));
        if (Number.isFinite(numeric) && numeric > 0) {
          next.amountWords = amountToIndianWords(numeric);
        }
      }
      return next;
    });
    if (errors[key]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    }
  };

  const str = (key: string) => String(fields[key] ?? '');

  const canSaveToCloud = formConfig.collectsSubmissions && (formConfig.mode === 'interactive' || formConfig.mode === 'both');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (honeypot.trim()) {
      setSubmittedRef('SPAM-IGNORED');
      return;
    }

    const nextErrors = validateOfficeFormData(formConfig.formType, fields);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      showToast('Please complete the highlighted required fields.', 'error');
      return;
    }

    if (!canSaveToCloud) {
      showToast(
        'This template is configured as Print-Only. Use Print / Save PDF to export.',
        'info'
      );
      return;
    }

    const referenceNo =
      str('receiptNo') || generateReferenceNumber(formConfig.referencePrefix);

    const applicantName =
      str('fullName') ||
      str('ownerName') ||
      str('clientName') ||
      str('receivedFrom') ||
      str('candidateName') ||
      str('employeeName') ||
      str('inspectedBy') ||
      str('designation') ||
      formConfig.shortTitle;

    const summary =
      str('propertyAddress') ||
      str('preferredLocation') ||
      str('positionAppliedFor') ||
      str('position') ||
      str('designation') ||
      formConfig.title;

    setSubmitting(true);
    try {
      await submitOfficeForm({
        formId: formConfig.id,
        formType: formConfig.formType,
        category: formConfig.category,
        referenceNo,
        applicantName,
        contactPhone: str('mobileNumber'),
        contactEmail: str('email'),
        summary,
        payload: fields,
        senderUid: user?.uid || '',
      });
      setSubmittedRef(referenceNo);
      showToast(`${formConfig.title} saved (${referenceNo}).`, 'success');
    } catch (err) {
      setSubmitError(getFriendlyFirestoreMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setFields(createInitialState(formConfig.formType, formConfig.referencePrefix, defaultCityName));
    setErrors({});
    setSubmittedRef(null);
    setSubmitError(null);
  };

  const activeCitiesLine = cities
    .filter((c) => c.enabled)
    .map((c) => c.name)
    .join(' · ');

  const inputClass =
    'w-full min-h-[42px] px-3 py-2 rounded-[4px] border border-[var(--stone)] bg-white text-sm text-[#0E1B2A] focus:border-[var(--accent)]';
  const labelClass = 'block text-xs font-semibold uppercase tracking-[0.04em] text-[#1F3247] mb-1.5';

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-10 py-8 lg:py-12">
      {/* Top Action Bar (Hidden in Print) */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3 flex-wrap">
          <Link
            to="/forms"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-soft)] hover:text-[var(--ink)]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            All forms
          </Link>
          <span className="text-[var(--stone-deep)]">/</span>
          <span className="text-sm font-semibold text-[var(--ink)]">{formConfig.shortTitle}</span>
          <AccessLevelBadge level={formConfig.accessLevel} />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="ghost" size="sm" onClick={handleReset}>
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Clear
          </Button>
          <Button variant="secondary" size="sm" onClick={() => window.print()}>
            <Printer className="w-4 h-4" aria-hidden="true" />
            Print / Save PDF
          </Button>
          {isAdmin && (
            <Link to="/admin/submissions">
              <Button variant="ghost" size="sm">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                Admin submissions
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Quick Form Switcher Strip — Strictly Limited to Viewer's Accessible Forms */}
      {visibleForms.length > 1 && (
        <div className="no-print mb-6 flex gap-1.5 overflow-x-auto pb-1">
          {visibleForms.map((item) => (
            <Link
              key={item.id}
              to={`/forms/${item.slug}`}
              className={`px-3 py-1.5 rounded-[4px] text-xs font-medium whitespace-nowrap border transition-colors ${
                item.slug === formConfig.slug
                  ? 'bg-[var(--ink)] text-[var(--paper)] border-[var(--ink)]'
                  : 'bg-[var(--paper-elevated)] text-[var(--ink-soft)] border-[var(--stone)] hover:border-[var(--ink)]'
              }`}
            >
              {item.shortTitle}
            </Link>
          ))}
        </div>
      )}

      {/* Printable Active Brand Letterhead Sheet */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-white text-[#0E1B2A] border border-[var(--stone)] rounded-[4px] shadow-sm overflow-hidden"
      >
        {/* Hidden Honeypot */}
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="form-company-website">Do not fill</label>
          <input
            id="form-company-website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </div>

        {/* Active Brand Letterhead Header */}
        <div className="relative px-6 sm:px-10 pt-7 pb-5 border-b border-[#E8E3DA] bg-white">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
            <BrandLogo size="md" showTagline />
            <div className="text-xs text-[#475569] sm:text-right space-y-0.5">
              <p className="font-semibold text-[#0E1B2A] tabular-nums">{settings.contactPhone}</p>
              <p>
                {settings.contactEmail}
                {settings.websiteUrl ? ` · ${settings.websiteUrl}` : ''}
              </p>
              {activeCitiesLine && <p className="text-[11px]">{activeCitiesLine}</p>}
            </div>
          </div>
        </div>

        {/* Document Title Ribbon */}
        <div className="bg-[#0E1B2A] text-white px-6 sm:px-10 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h1 className="font-display text-2xl sm:text-[26px] font-medium tracking-tight text-white">
            {formConfig.title}
          </h1>
          <span className="text-[11px] uppercase tracking-[0.08em] text-[#C9C1B3] font-mono-num">
            {formConfig.referencePrefix} · v{formConfig.version}
          </span>
        </div>

        {/* Governance, Data Notice & Template Review Disclaimer */}
        <div className="mx-6 sm:mx-10 mt-6 p-4 rounded-[4px] border border-[#E8E3DA] bg-[#FAF8F4] space-y-2 text-xs text-[#334155]">
          {formConfig.legalDisclaimer && (
            <p className="flex items-start gap-2 font-medium text-[#0E1B2A]">
              <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formConfig.legalDisclaimer}</span>
            </p>
          )}
          {formConfig.dataNotice && (
            <p className="flex items-start gap-2">
              <Info className="w-3.5 h-3.5 text-[#0F766E] shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong>Data notice:</strong> {formConfig.dataNotice}
                {formConfig.retentionPolicy ? ` Retention: ${formConfig.retentionPolicy}` : ''}
              </span>
            </p>
          )}
        </div>

        {/* Submission Feedback Banners */}
        {submittedRef && (
          <div
            role="status"
            className="no-print mx-6 sm:mx-10 mt-5 p-4 rounded-[4px] border border-[#15803D]/30 bg-[#DCFCE7] text-[#14532D] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 text-sm">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-semibold">Submitted successfully — Ref: {submittedRef}</p>
                <p className="text-xs mt-0.5">
                  Our team at {settings.siteName} has received your record. You can print or save a
                  PDF copy anytime.
                </p>
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              <Printer className="w-4 h-4" aria-hidden="true" />
              Print copy
            </Button>
          </div>
        )}

        {submitError && (
          <div
            role="alert"
            className="no-print mx-6 sm:mx-10 mt-5 p-3.5 rounded-[4px] border border-[#B91C1C]/30 bg-[#FEE2E2] text-sm text-[#991B1B]"
          >
            {submitError}
          </div>
        )}

        {/* Form Body by Type */}
        <div className="px-6 sm:px-10 py-8 space-y-6">
          {/* 1. PROPERTY VISITING FORM */}
          {formConfig.formType === 'property_visiting' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="pv-id" className={labelClass}>
                    Property ID
                  </label>
                  <input
                    id="pv-id"
                    value={str('propertyId')}
                    onChange={(e) => updateField('propertyId', e.target.value)}
                    placeholder="e.g. RMF-BLR-101"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="pv-date" className={labelClass}>
                    Date of Visit *
                  </label>
                  <input
                    id="pv-date"
                    type="date"
                    value={str('dateOfVisit')}
                    onChange={(e) => updateField('dateOfVisit', e.target.value)}
                    className={inputClass}
                  />
                  {errors.dateOfVisit && (
                    <p role="alert" className="text-xs text-[#B91C1C] mt-1">
                      {errors.dateOfVisit}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="pv-address" className={labelClass}>
                  Property Address *
                </label>
                <input
                  id="pv-address"
                  value={str('propertyAddress')}
                  onChange={(e) => updateField('propertyAddress', e.target.value)}
                  placeholder={`Apartment name, street, locality, ${defaultCityName}`}
                  className={inputClass}
                />
                {errors.propertyAddress && (
                  <p role="alert" className="text-xs text-[#B91C1C] mt-1">
                    {errors.propertyAddress}
                  </p>
                )}
              </div>

              <div>
                <span className={labelClass}>Property Type</span>
                <div className="flex flex-wrap gap-3">
                  {['1 BHK', '2 BHK', '3 BHK', 'Other'].map((opt) => (
                    <label
                      key={opt}
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-[4px] border border-[#E8E3DA] text-sm cursor-pointer"
                    >
                      <input
                        type="radio"
                        name="pv-type"
                        checked={str('propertyType') === opt}
                        onChange={() => updateField('propertyType', opt)}
                        className="accent-[#9A4E24]"
                      />
                      {opt}
                    </label>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="pv-client" className={labelClass}>
                    Buyer / Tenant Name *
                  </label>
                  <input
                    id="pv-client"
                    value={str('clientName')}
                    onChange={(e) => updateField('clientName', e.target.value)}
                    placeholder="Full name"
                    className={inputClass}
                  />
                  {errors.clientName && (
                    <p role="alert" className="text-xs text-[#B91C1C] mt-1">
                      {errors.clientName}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="pv-mobile" className={labelClass}>
                    Mobile Number *
                  </label>
                  <input
                    id="pv-mobile"
                    type="tel"
                    value={str('mobileNumber')}
                    onChange={(e) => updateField('mobileNumber', e.target.value)}
                    placeholder="+91 98765 43210"
                    className={inputClass}
                  />
                  {errors.mobileNumber && (
                    <p role="alert" className="text-xs text-[#B91C1C] mt-1">
                      {errors.mobileNumber}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <span className={labelClass}>Purpose of Visit</span>
                <div className="flex flex-wrap gap-4">
                  {['For Purchase', 'For Rent'].map((opt) => (
                    <label
                      key={opt}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[4px] border border-[#E8E3DA] text-sm cursor-pointer"
                    >
                      <input
                        type="radio"
                        name="pv-purpose"
                        checked={str('purposeOfVisit') === opt}
                        onChange={() => updateField('purposeOfVisit', opt)}
                        className="accent-[#9A4E24]"
                      />
                      {opt}
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="pv-feedback" className={labelClass}>
                  Visit Feedback
                </label>
                <textarea
                  id="pv-feedback"
                  rows={4}
                  value={str('visitFeedback')}
                  onChange={(e) => updateField('visitFeedback', e.target.value)}
                  placeholder="Client impressions on flat layout, ventilation, pricing expectations, and next steps…"
                  className={inputClass}
                />
              </div>

              <div className="pt-8 grid grid-cols-2 gap-10 text-xs text-[#475569]">
                <div className="border-t border-[#0E1B2A]/40 pt-2">Client Signature</div>
                <div className="border-t border-[#0E1B2A]/40 pt-2 text-right">
                  {settings.siteName} Representative
                </div>
              </div>
            </>
          )}

          {/* 2. TENANT REGISTRATION FORM */}
          {formConfig.formType === 'tenant_registration' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="tr-name" className={labelClass}>
                    1. Full Name *
                  </label>
                  <input
                    id="tr-name"
                    value={str('fullName')}
                    onChange={(e) => updateField('fullName', e.target.value)}
                    placeholder="Full legal name"
                    className={inputClass}
                  />
                  {errors.fullName && (
                    <p role="alert" className="text-xs text-[#B91C1C] mt-1">{errors.fullName}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="tr-phone" className={labelClass}>
                    2. Mobile Number *
                  </label>
                  <input
                    id="tr-phone"
                    type="tel"
                    value={str('mobileNumber')}
                    onChange={(e) => updateField('mobileNumber', e.target.value)}
                    placeholder="+91 98765 43210"
                    className={inputClass}
                  />
                  {errors.mobileNumber && (
                    <p role="alert" className="text-xs text-[#B91C1C] mt-1">
                      {errors.mobileNumber}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="tr-email" className={labelClass}>
                    3. Email ID *
                  </label>
                  <input
                    id="tr-email"
                    type="email"
                    value={str('email')}
                    onChange={(e) => updateField('email', e.target.value)}
                    placeholder="you@example.com"
                    className={inputClass}
                  />
                  {errors.email && (
                    <p role="alert" className="text-xs text-[#B91C1C] mt-1">{errors.email}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="tr-occ" className={labelClass}>
                    4. Occupation
                  </label>
                  <input
                    id="tr-occ"
                    value={str('occupation')}
                    onChange={(e) => updateField('occupation', e.target.value)}
                    placeholder="Software Engineer / Consultant / Business"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="tr-company" className={labelClass}>
                    5. Company Name
                  </label>
                  <input
                    id="tr-company"
                    value={str('companyName')}
                    onChange={(e) => updateField('companyName', e.target.value)}
                    placeholder="Employer / Organisation"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="tr-adults" className={labelClass}>
                    6. Adults
                  </label>
                  <input
                    id="tr-adults"
                    type="number"
                    min={0}
                    value={str('adults')}
                    onChange={(e) => updateField('adults', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="tr-children" className={labelClass}>
                    Children
                  </label>
                  <input
                    id="tr-children"
                    type="number"
                    min={0}
                    value={str('children')}
                    onChange={(e) => updateField('children', e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="tr-movein" className={labelClass}>
                    7. Expected Move-in Date
                  </label>
                  <input
                    id="tr-movein"
                    type="date"
                    value={str('expectedMoveInDate')}
                    onChange={(e) => updateField('expectedMoveInDate', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="tr-location" className={labelClass}>
                    8. Preferred City / Locality *
                  </label>
                  <input
                    id="tr-location"
                    value={str('preferredLocation')}
                    onChange={(e) => updateField('preferredLocation', e.target.value)}
                    placeholder={`e.g. Jubilee Hills, Gachibowli, ${defaultCityName}`}
                    className={inputClass}
                  />
                  {errors.preferredLocation && (
                    <p role="alert" className="text-xs text-[#B91C1C] mt-1">
                      {errors.preferredLocation}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="tr-rentmin" className={labelClass}>
                    9. Preferred Budget — Min (₹)
                  </label>
                  <input
                    id="tr-rentmin"
                    type="number"
                    min={0}
                    value={str('rentMin')}
                    onChange={(e) => updateField('rentMin', e.target.value)}
                    className={`${inputClass} tabular-nums`}
                  />
                </div>
                <div>
                  <label htmlFor="tr-rentmax" className={labelClass}>
                    Max (₹)
                  </label>
                  <input
                    id="tr-rentmax"
                    type="number"
                    min={0}
                    value={str('rentMax')}
                    onChange={(e) => updateField('rentMax', e.target.value)}
                    className={`${inputClass} tabular-nums`}
                  />
                </div>
              </div>

              <div className="pt-8 grid grid-cols-2 gap-10 text-xs text-[#475569]">
                <div className="border-t border-[#0E1B2A]/40 pt-2">Signature</div>
                <div className="border-t border-[#0E1B2A]/40 pt-2 text-right">
                  Date: {str('date')}
                </div>
              </div>
            </>
          )}

          {/* 3. OWNER PROPERTY DETAILS FORM */}
          {formConfig.formType === 'owner_property_details' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="op-name" className={labelClass}>
                    1. Owner Name *
                  </label>
                  <input
                    id="op-name"
                    value={str('ownerName')}
                    onChange={(e) => updateField('ownerName', e.target.value)}
                    placeholder="Property owner full name"
                    className={inputClass}
                  />
                  {errors.ownerName && (
                    <p role="alert" className="text-xs text-[#B91C1C] mt-1">{errors.ownerName}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="op-phone" className={labelClass}>
                    2. Mobile Number *
                  </label>
                  <input
                    id="op-phone"
                    type="tel"
                    value={str('mobileNumber')}
                    onChange={(e) => updateField('mobileNumber', e.target.value)}
                    placeholder="+91 98765 43210"
                    className={inputClass}
                  />
                  {errors.mobileNumber && (
                    <p role="alert" className="text-xs text-[#B91C1C] mt-1">
                      {errors.mobileNumber}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="op-email" className={labelClass}>
                    3. Email ID *
                  </label>
                  <input
                    id="op-email"
                    type="email"
                    value={str('email')}
                    onChange={(e) => updateField('email', e.target.value)}
                    placeholder="owner@example.com"
                    className={inputClass}
                  />
                  {errors.email && (
                    <p role="alert" className="text-xs text-[#B91C1C] mt-1">{errors.email}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="op-address" className={labelClass}>
                    4. Property Address *
                  </label>
                  <input
                    id="op-address"
                    value={str('propertyAddress')}
                    onChange={(e) => updateField('propertyAddress', e.target.value)}
                    placeholder={`Flat No., Tower, Locality, ${defaultCityName}`}
                    className={inputClass}
                  />
                  {errors.propertyAddress && (
                    <p role="alert" className="text-xs text-[#B91C1C] mt-1">
                      {errors.propertyAddress}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <span className={labelClass}>5. Property Type</span>
                  <div className="flex flex-wrap gap-2.5">
                    {['1 BHK', '2 BHK', '3 BHK', 'Other'].map((opt) => (
                      <label
                        key={opt}
                        className="inline-flex items-center gap-2 px-3 py-2 rounded-[4px] border border-[#E8E3DA] text-sm cursor-pointer"
                      >
                        <input
                          type="radio"
                          name="op-type"
                          checked={str('propertyType') === opt}
                          onChange={() => updateField('propertyType', opt)}
                          className="accent-[#9A4E24]"
                        />
                        {opt}
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <span className={labelClass}>6. Furnishing Status</span>
                  <div className="flex flex-wrap gap-2.5">
                    {['Fully Furnished', 'Semi Furnished', 'Unfurnished'].map((opt) => (
                      <label
                        key={opt}
                        className="inline-flex items-center gap-2 px-3 py-2 rounded-[4px] border border-[#E8E3DA] text-sm cursor-pointer"
                      >
                        <input
                          type="radio"
                          name="op-furnishing"
                          checked={str('furnishingStatus') === opt}
                          onChange={() => updateField('furnishingStatus', opt)}
                          className="accent-[#9A4E24]"
                        />
                        {opt}
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="op-rent" className={labelClass}>
                    7. Expected Price / Rent (₹) *
                  </label>
                  <input
                    id="op-rent"
                    type="number"
                    min={0}
                    value={str('expectedRent')}
                    onChange={(e) => updateField('expectedRent', e.target.value)}
                    placeholder="35000"
                    className={`${inputClass} tabular-nums`}
                  />
                  {errors.expectedRent && (
                    <p role="alert" className="text-xs text-[#B91C1C] mt-1">
                      {errors.expectedRent}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="op-security" className={labelClass}>
                    Security Deposit (₹)
                  </label>
                  <input
                    id="op-security"
                    type="number"
                    min={0}
                    value={str('securityDeposit')}
                    onChange={(e) => updateField('securityDeposit', e.target.value)}
                    placeholder="150000"
                    className={`${inputClass} tabular-nums`}
                  />
                </div>
                <div>
                  <label htmlFor="op-brokerage" className={labelClass}>
                    8. Service / Brokerage Terms
                  </label>
                  <input
                    id="op-brokerage"
                    value={str('brokerage')}
                    onChange={(e) => updateField('brokerage', e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="op-details" className={labelClass}>
                  9. Additional Details
                </label>
                <textarea
                  id="op-details"
                  rows={3}
                  value={str('additionalDetails')}
                  onChange={(e) => updateField('additionalDetails', e.target.value)}
                  placeholder="Parking bay, maintenance charges, possession timeline, or buyer/tenant notes…"
                  className={inputClass}
                />
              </div>

              <div className="pt-8 grid grid-cols-2 gap-10 text-xs text-[#475569]">
                <div className="border-t border-[#0E1B2A]/40 pt-2">Owner Signature</div>
                <div className="border-t border-[#0E1B2A]/40 pt-2 text-right">
                  {settings.siteName} Representative
                </div>
              </div>
            </>
          )}

          {/* 4. BROKERAGE / SERVICE RECEIPT (Staff / Admin) */}
          {formConfig.formType === 'brokerage_receipt' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="br-no" className={labelClass}>
                    Receipt No. *
                  </label>
                  <input
                    id="br-no"
                    value={str('receiptNo')}
                    onChange={(e) => updateField('receiptNo', e.target.value)}
                    className={`${inputClass} font-mono-num`}
                  />
                  {errors.receiptNo && (
                    <p role="alert" className="text-xs text-[#B91C1C] mt-1">{errors.receiptNo}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="br-date" className={labelClass}>
                    Date
                  </label>
                  <input
                    id="br-date"
                    type="date"
                    value={str('date')}
                    onChange={(e) => updateField('date', e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="br-from" className={labelClass}>
                    Received from *
                  </label>
                  <input
                    id="br-from"
                    value={str('receivedFrom')}
                    onChange={(e) => updateField('receivedFrom', e.target.value)}
                    placeholder="Client / Tenant / Owner name"
                    className={inputClass}
                  />
                  {errors.receivedFrom && (
                    <p role="alert" className="text-xs text-[#B91C1C] mt-1">
                      {errors.receivedFrom}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="br-phone" className={labelClass}>
                    Mobile No. *
                  </label>
                  <input
                    id="br-phone"
                    type="tel"
                    value={str('mobileNumber')}
                    onChange={(e) => updateField('mobileNumber', e.target.value)}
                    placeholder="+91 98765 43210"
                    className={inputClass}
                  />
                  {errors.mobileNumber && (
                    <p role="alert" className="text-xs text-[#B91C1C] mt-1">
                      {errors.mobileNumber}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <span className={labelClass}>Towards</span>
                <div className="flex flex-wrap gap-3">
                  {['Service Fee', 'Rental Brokerage', 'Property Management', 'Other'].map((opt) => (
                    <label
                      key={opt}
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-[4px] border border-[#E8E3DA] text-sm cursor-pointer"
                    >
                      <input
                        type="radio"
                        name="br-towards"
                        checked={str('towards') === opt}
                        onChange={() => updateField('towards', opt)}
                        className="accent-[#9A4E24]"
                      />
                      {opt}
                    </label>
                  ))}
                </div>
                {str('towards') === 'Other' && (
                  <input
                    value={str('towardsOther')}
                    onChange={(e) => updateField('towardsOther', e.target.value)}
                    placeholder="Specify service purpose"
                    className={`${inputClass} mt-2.5`}
                  />
                )}
              </div>

              <div>
                <label htmlFor="br-address" className={labelClass}>
                  Property Address
                </label>
                <input
                  id="br-address"
                  value={str('propertyAddress')}
                  onChange={(e) => updateField('propertyAddress', e.target.value)}
                  placeholder={`Flat number, building, locality, ${defaultCityName}`}
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="br-amount" className={labelClass}>
                    Amount (in Figures) ₹ *
                  </label>
                  <input
                    id="br-amount"
                    type="number"
                    min={0}
                    value={str('amountFigures')}
                    onChange={(e) => updateField('amountFigures', e.target.value)}
                    placeholder="25000"
                    className={`${inputClass} tabular-nums font-semibold`}
                  />
                  {errors.amountFigures && (
                    <p role="alert" className="text-xs text-[#B91C1C] mt-1">
                      {errors.amountFigures}
                    </p>
                  )}
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="br-words" className={labelClass}>
                    Amount (in Words)
                  </label>
                  <input
                    id="br-words"
                    value={str('amountWords')}
                    onChange={(e) => updateField('amountWords', e.target.value)}
                    placeholder="Auto-fills as you type amount in figures"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-6">
                <div>
                  <p className="text-xs font-semibold text-[#0E1B2A]">For {settings.siteName}</p>
                  <p className="mt-8 border-t border-[#0E1B2A]/40 pt-1.5 text-xs text-[#475569]">
                    Authorized Signatory
                  </p>
                </div>
                <div className="w-28 h-28 rounded-full border-2 border-dashed border-[#0E1B2A]/35 flex items-center justify-center text-center text-[11px] font-semibold text-[#475569] p-3">
                  Company Seal
                </div>
              </div>
            </>
          )}

          {/* 5. PROPERTY INSPECTION CHECKLIST */}
          {formConfig.formType === 'property_inspection' && (
            <>
              <div>
                <label htmlFor="pi-address" className={labelClass}>
                  Property Address *
                </label>
                <input
                  id="pi-address"
                  value={str('propertyAddress')}
                  onChange={(e) => updateField('propertyAddress', e.target.value)}
                  placeholder={`Flat number, society name, locality, ${defaultCityName}`}
                  className={inputClass}
                />
                {errors.propertyAddress && (
                  <p role="alert" className="text-xs text-[#B91C1C] mt-1">
                    {errors.propertyAddress}
                  </p>
                )}
              </div>

              <div className="overflow-x-auto border border-[#E8E3DA] rounded-[4px]">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="bg-[#0E1B2A] text-white text-left">
                      <th className="px-3 py-2.5 text-xs font-semibold w-16">SL No.</th>
                      <th className="px-3 py-2.5 text-xs font-semibold">Particulars</th>
                      <th className="px-3 py-2.5 text-xs font-semibold w-64">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8E3DA]">
                    {INSPECTION_ITEMS.map((item) => {
                      const map = (fields.checklist as Record<string, string>) || {};
                      const currentVal = map[item.key] || item.okLabel;
                      return (
                        <tr key={item.key} className="bg-white">
                          <td className="px-3 py-2.5 font-mono-num text-xs text-[#475569]">
                            {item.slNo}
                          </td>
                          <td className="px-3 py-2.5 font-medium text-[#0E1B2A]">{item.label}</td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-4">
                              {[item.okLabel, item.issueLabel].map((opt) => (
                                <label
                                  key={opt}
                                  className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer"
                                >
                                  <input
                                    type="radio"
                                    name={`inspect-${item.key}`}
                                    checked={currentVal === opt}
                                    onChange={() =>
                                      updateField('checklist', { ...map, [item.key]: opt })
                                    }
                                    className="accent-[#9A4E24]"
                                  />
                                  <span
                                    className={
                                      opt === item.okLabel ? 'text-[#15803D]' : 'text-[#B45309]'
                                    }
                                  >
                                    {opt}
                                  </span>
                                </label>
                              ))}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div>
                <label htmlFor="pi-remarks" className={labelClass}>
                  Remarks
                </label>
                <textarea
                  id="pi-remarks"
                  rows={3}
                  value={str('remarks')}
                  onChange={(e) => updateField('remarks', e.target.value)}
                  placeholder="Additional inspection notes, meter readings, key count, or maintenance actions…"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="pi-by" className={labelClass}>
                    Inspected By *
                  </label>
                  <input
                    id="pi-by"
                    value={str('inspectedBy')}
                    onChange={(e) => updateField('inspectedBy', e.target.value)}
                    className={inputClass}
                  />
                  {errors.inspectedBy && (
                    <p role="alert" className="text-xs text-[#B91C1C] mt-1">{errors.inspectedBy}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="pi-date" className={labelClass}>
                    Date
                  </label>
                  <input
                    id="pi-date"
                    type="date"
                    value={str('date')}
                    onChange={(e) => updateField('date', e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
            </>
          )}

          {/* 6. EMPLOYEE APPLICATION FORM (Internal HR) */}
          {formConfig.formType === 'employee_application' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ea-name" className={labelClass}>
                    1. Full Name *
                  </label>
                  <input
                    id="ea-name"
                    value={str('fullName')}
                    onChange={(e) => updateField('fullName', e.target.value)}
                    className={inputClass}
                  />
                  {errors.fullName && (
                    <p role="alert" className="text-xs text-[#B91C1C] mt-1">{errors.fullName}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="ea-pos" className={labelClass}>
                    2. Position Applied For *
                  </label>
                  <input
                    id="ea-pos"
                    value={str('positionAppliedFor')}
                    onChange={(e) => updateField('positionAppliedFor', e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="ea-date" className={labelClass}>
                    3. Date of Application
                  </label>
                  <input
                    id="ea-date"
                    type="date"
                    value={str('dateOfApplication')}
                    onChange={(e) => updateField('dateOfApplication', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="ea-mobile" className={labelClass}>
                    4. Mobile Number *
                  </label>
                  <input
                    id="ea-mobile"
                    type="tel"
                    value={str('mobileNumber')}
                    onChange={(e) => updateField('mobileNumber', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="ea-email" className={labelClass}>
                    5. Email ID *
                  </label>
                  <input
                    id="ea-email"
                    type="email"
                    value={str('email')}
                    onChange={(e) => updateField('email', e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="ea-addr" className={labelClass}>
                  6. Current Address
                </label>
                <textarea
                  id="ea-addr"
                  rows={2}
                  value={str('currentAddress')}
                  onChange={(e) => updateField('currentAddress', e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="ea-edu" className={labelClass}>
                    7. Education Qualification
                  </label>
                  <input
                    id="ea-edu"
                    value={str('educationQualification')}
                    onChange={(e) => updateField('educationQualification', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="ea-exp" className={labelClass}>
                    8. Work Experience
                  </label>
                  <input
                    id="ea-exp"
                    value={str('workExperience')}
                    onChange={(e) => updateField('workExperience', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="ea-sal" className={labelClass}>
                    9. Expected Salary
                  </label>
                  <input
                    id="ea-sal"
                    value={str('expectedSalary')}
                    onChange={(e) => updateField('expectedSalary', e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="p-4 rounded-[4px] border border-[#E8E3DA] bg-[#FAF8F4]">
                <label className="flex items-start gap-2.5 text-sm text-[#0E1B2A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(fields.declarationAccepted)}
                    onChange={(e) => updateField('declarationAccepted', e.target.checked)}
                    className="mt-1 accent-[#9A4E24]"
                  />
                  <span>I hereby declare that the information provided is true and correct.</span>
                </label>
                {errors.declarationAccepted && (
                  <p role="alert" className="text-xs text-[#B91C1C] mt-1.5">
                    {errors.declarationAccepted}
                  </p>
                )}
              </div>

              <div className="pt-6 grid grid-cols-2 gap-10 text-xs text-[#475569]">
                <div className="border-t border-[#0E1B2A]/40 pt-2">Signature of Applicant</div>
                <div className="border-t border-[#0E1B2A]/40 pt-2 text-right">
                  Date: {str('dateOfApplication')}
                </div>
              </div>
            </>
          )}

          {/* 7. EMPLOYEE JOINING FORM */}
          {formConfig.formType === 'employee_joining' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ej-name" className={labelClass}>
                    1. Full Name *
                  </label>
                  <input
                    id="ej-name"
                    value={str('fullName')}
                    onChange={(e) => updateField('fullName', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="ej-date" className={labelClass}>
                    2. Date of Joining *
                  </label>
                  <input
                    id="ej-date"
                    type="date"
                    value={str('dateOfJoining')}
                    onChange={(e) => updateField('dateOfJoining', e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="ej-desig" className={labelClass}>
                    3. Designation *
                  </label>
                  <input
                    id="ej-desig"
                    value={str('designation')}
                    onChange={(e) => updateField('designation', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="ej-dept" className={labelClass}>
                    4. Department *
                  </label>
                  <input
                    id="ej-dept"
                    value={str('department')}
                    onChange={(e) => updateField('department', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="ej-rep" className={labelClass}>
                    5. Reporting To
                  </label>
                  <input
                    id="ej-rep"
                    value={str('reportingTo')}
                    onChange={(e) => updateField('reportingTo', e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <span className={labelClass}>6. Documents Submitted (✓)</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-4 rounded-[4px] border border-[#E8E3DA] bg-[#FAF8F4]">
                  {JOINING_DOCUMENTS_CHECKLIST.map((docItem) => {
                    const selected = Array.isArray(fields.documentsSubmitted)
                      ? (fields.documentsSubmitted as string[])
                      : [];
                    const checked = selected.includes(docItem);
                    return (
                      <label
                        key={docItem}
                        className="inline-flex items-center gap-2.5 text-sm text-[#0E1B2A] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            const next = checked
                              ? selected.filter((x) => x !== docItem)
                              : [...selected, docItem];
                            updateField('documentsSubmitted', next);
                          }}
                          className="accent-[#9A4E24]"
                        />
                        {docItem}
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="pt-8 grid grid-cols-2 gap-10 text-xs text-[#475569]">
                <div className="border-t border-[#0E1B2A]/40 pt-2">Employee Signature</div>
                <div className="border-t border-[#0E1B2A]/40 pt-2 text-right">
                  HR / Authorized Sign ({settings.siteName})
                </div>
              </div>
            </>
          )}

          {/* 8. APPOINTMENT LETTER */}
          {formConfig.formType === 'appointment_letter' && (
            <>
              <div className="no-print grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA]">
                <div>
                  <label htmlFor="al-date" className={labelClass}>
                    Letter Date
                  </label>
                  <input
                    id="al-date"
                    type="date"
                    value={str('date')}
                    onChange={(e) => updateField('date', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="al-eff" className={labelClass}>
                    Effective Joining Date *
                  </label>
                  <input
                    id="al-eff"
                    type="date"
                    value={str('effectiveDate')}
                    onChange={(e) => updateField('effectiveDate', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="al-to" className={labelClass}>
                    Candidate Full Name *
                  </label>
                  <input
                    id="al-to"
                    value={str('candidateName')}
                    onChange={(e) => updateField('candidateName', e.target.value)}
                    placeholder="Mr. / Ms. Full Name"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="al-pos" className={labelClass}>
                    Appointed Position *
                  </label>
                  <input
                    id="al-pos"
                    value={str('position')}
                    onChange={(e) => updateField('position', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="al-addr" className={labelClass}>
                    Candidate Address (Optional)
                  </label>
                  <input
                    id="al-addr"
                    value={str('candidateAddress')}
                    onChange={(e) => updateField('candidateAddress', e.target.value)}
                    placeholder={defaultCityName}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="space-y-5 text-[15px] leading-relaxed text-[#0E1B2A] pt-2">
                <p>
                  <strong>Date:</strong> {str('date') || '____________________'}
                </p>
                <div>
                  <p className="font-semibold">To,</p>
                  <p className="mt-1">{str('candidateName') || '______________________________'}</p>
                  {str('candidateAddress') && (
                    <p className="text-sm text-[#475569]">{str('candidateAddress')}</p>
                  )}
                </div>
                <p className="font-semibold">
                  Subject: Appointment as{' '}
                  <span className="underline">{str('position') || '____________________'}</span>
                </p>
                <p>
                  We are pleased to appoint you as{' '}
                  <strong>{str('position') || '____________________'}</strong> at{' '}
                  <strong>
                    {settings.siteName} – {settings.tagline}
                  </strong>
                  , with effect from{' '}
                  <strong>{str('effectiveDate') || '________________'}</strong>.
                </p>
                <p>
                  Your employment is subject to the terms and conditions mentioned in the Employment
                  Agreement.
                </p>
                <p>We look forward to your valuable contribution.</p>

                <div className="pt-8">
                  <p className="font-semibold">For {settings.siteName},</p>
                  <p className="mt-10 border-t border-[#0E1B2A]/40 pt-1.5 inline-block text-xs text-[#475569]">
                    Authorized Signatory
                  </p>
                </div>
              </div>
            </>
          )}

          {/* 9. EMPLOYMENT AGREEMENT */}
          {formConfig.formType === 'employment_agreement' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ag-date" className={labelClass}>
                    Agreement Date
                  </label>
                  <input
                    id="ag-date"
                    type="date"
                    value={str('agreementDate')}
                    onChange={(e) => updateField('agreementDate', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="ag-emp" className={labelClass}>
                    Employee Name (Mr./Ms.) *
                  </label>
                  <input
                    id="ag-emp"
                    value={str('employeeName')}
                    onChange={(e) => updateField('employeeName', e.target.value)}
                    placeholder="Full Name"
                    className={inputClass}
                  />
                </div>
              </div>

              <p className="text-sm text-[#1F3247] bg-[#FAF8F4] border border-[#E8E3DA] p-3.5 rounded-[4px]">
                This Agreement is made on <strong>{str('agreementDate')}</strong> between{' '}
                <strong>{settings.siteName}</strong> and{' '}
                <strong>Mr./Ms. {str('employeeName') || '____________________'}</strong>.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ag-desig" className={labelClass}>
                    1. Designation *
                  </label>
                  <input
                    id="ag-desig"
                    value={str('designation')}
                    onChange={(e) => updateField('designation', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="ag-doj" className={labelClass}>
                    2. Date of Joining *
                  </label>
                  <input
                    id="ag-doj"
                    type="date"
                    value={str('dateOfJoining')}
                    onChange={(e) => updateField('dateOfJoining', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="ag-ctc" className={labelClass}>
                    3. Salary (CTC) ₹ per month *
                  </label>
                  <input
                    id="ag-ctc"
                    type="number"
                    min={0}
                    value={str('salaryCtc')}
                    onChange={(e) => updateField('salaryCtc', e.target.value)}
                    className={`${inputClass} tabular-nums`}
                  />
                </div>
                <div>
                  <label htmlFor="ag-prob" className={labelClass}>
                    4. Probation Period (months)
                  </label>
                  <input
                    id="ag-prob"
                    type="number"
                    min={0}
                    value={str('probationMonths')}
                    onChange={(e) => updateField('probationMonths', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="ag-loc" className={labelClass}>
                    5. Work Location
                  </label>
                  <input
                    id="ag-loc"
                    value={str('workLocation')}
                    onChange={(e) => updateField('workLocation', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="ag-notice" className={labelClass}>
                    Notice Period
                  </label>
                  <input
                    id="ag-notice"
                    value={str('noticePeriod')}
                    onChange={(e) => updateField('noticePeriod', e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <p className="text-sm font-semibold text-[#0E1B2A]">6. Terms &amp; Conditions:</p>
                <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#1F3247]">
                  <li>Follow company policies and code of conduct.</li>
                  <li>Maintain confidentiality of company &amp; client data.</li>
                  <li>
                    Serve a notice period of <strong>{str('noticePeriod') || '30 days'}</strong> in
                    case of resignation.
                  </li>
                </ul>
              </div>

              <div className="pt-8 grid grid-cols-2 gap-10 text-xs text-[#475569]">
                <div className="border-t border-[#0E1B2A]/40 pt-2">Employee Signature</div>
                <div className="border-t border-[#0E1B2A]/40 pt-2 text-right">
                  Authorized Signatory ({settings.siteName})
                </div>
              </div>
            </>
          )}

          {/* 10. JOB DESCRIPTION */}
          {formConfig.formType === 'job_description' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="jd-desig" className={labelClass}>
                    Designation *
                  </label>
                  <input
                    id="jd-desig"
                    value={str('designation')}
                    onChange={(e) => updateField('designation', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="jd-dept" className={labelClass}>
                    Department *
                  </label>
                  <input
                    id="jd-dept"
                    value={str('department')}
                    onChange={(e) => updateField('department', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="jd-rep" className={labelClass}>
                    Reporting To *
                  </label>
                  <input
                    id="jd-rep"
                    value={str('reportingTo')}
                    onChange={(e) => updateField('reportingTo', e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <p className="text-sm font-semibold text-[#0E1B2A]">Key Responsibilities:</p>
                <div className="space-y-2.5">
                  {(Array.isArray(fields.responsibilities)
                    ? (fields.responsibilities as string[])
                    : [...DEFAULT_JOB_RESPONSIBILITIES]
                  ).map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2.5">
                      <span
                        className="w-2 h-2 rounded-full bg-[#9A4E24] shrink-0"
                        aria-hidden="true"
                      />
                      <input
                        aria-label={`Responsibility ${idx + 1}`}
                        value={item}
                        onChange={(e) => {
                          const list = Array.isArray(fields.responsibilities)
                            ? [...(fields.responsibilities as string[])]
                            : [...DEFAULT_JOB_RESPONSIBILITIES];
                          list[idx] = e.target.value;
                          updateField('responsibilities', list);
                        }}
                        className={inputClass}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-8 grid grid-cols-2 gap-10 text-xs text-[#475569]">
                <div className="border-t border-[#0E1B2A]/40 pt-2">Employee Acknowledgement</div>
                <div className="border-t border-[#0E1B2A]/40 pt-2 text-right">
                  Approved By ({settings.siteName})
                </div>
              </div>
            </>
          )}
        </div>

        {/* Bottom Submit & Print Footer (Hidden in Print) */}
        <div className="no-print px-6 sm:px-10 py-5 bg-[#FAF8F4] border-t border-[#E8E3DA] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs text-[#5B6470]">
            {canSaveToCloud
              ? `Submitting saves a timestamped record to ${settings.siteName}. Printing never sends data online.`
              : 'Configured as a printable template. Fill fields above and print or save as PDF.'}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" variant="secondary" onClick={() => window.print()}>
              <Printer className="w-4 h-4" aria-hidden="true" />
              Print / PDF
            </Button>
            {canSaveToCloud && (
              <Button type="submit" variant="accent" loading={submitting}>
                <Send className="w-4 h-4" aria-hidden="true" />
                Submit &amp; Save Record
              </Button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
