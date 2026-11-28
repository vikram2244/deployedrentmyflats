import type { OfficeFormType } from '../types';

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function twoDigitsToWords(n: number): string {
  if (n < 20) return ONES[n];
  const ten = Math.floor(n / 10);
  const rem = n % 10;
  return rem > 0 ? `${TENS[ten]} ${ONES[rem]}` : TENS[ten];
}

function threeDigitsToWords(n: number): string {
  const hundred = Math.floor(n / 100);
  const rem = n % 100;
  if (hundred > 0 && rem > 0) return `${ONES[hundred]} Hundred ${twoDigitsToWords(rem)}`;
  if (hundred > 0) return `${ONES[hundred]} Hundred`;
  return twoDigitsToWords(rem);
}

/**
 * Converts a non-negative INR integer amount into Indian numbering system words
 * (e.g. 25000 -> "Rupees Twenty Five Thousand Only").
 */
export function amountToIndianWords(amount: number): string {
  if (!Number.isFinite(amount) || amount < 0) return '';
  const rounded = Math.round(amount);
  if (rounded === 0) return 'Rupees Zero Only';
  if (rounded > 999999999) return `Rupees ${rounded.toLocaleString('en-IN')} Only`;

  const parts: string[] = [];
  const crores = Math.floor(rounded / 10000000);
  const lakhs = Math.floor((rounded % 10000000) / 100000);
  const thousands = Math.floor((rounded % 100000) / 1000);
  const rest = rounded % 1000;

  if (crores > 0) parts.push(`${twoDigitsToWords(crores)} Crore`);
  if (lakhs > 0) parts.push(`${twoDigitsToWords(lakhs)} Lakh`);
  if (thousands > 0) parts.push(`${twoDigitsToWords(thousands)} Thousand`);
  if (rest > 0) parts.push(threeDigitsToWords(rest));

  return `Rupees ${parts.join(' ')} Only`;
}

export function generateReferenceNumber(prefix: string, date = new Date()): string {
  const y = date.getFullYear().toString().slice(-2);
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  return `${prefix}-${y}${m}${d}-${rand}`;
}

export function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function validateOfficeFormData(
  formType: OfficeFormType,
  fields: Record<string, unknown>
): Record<string, string> {
  const errors: Record<string, string> = {};
  const str = (key: string) => String(fields[key] ?? '').trim();

  const requireText = (key: string, label: string, min = 2) => {
    if (str(key).length < min) {
      errors[key] = `Please enter ${label}.`;
    }
  };

  const validatePhoneIfPresent = (key: string, required: boolean) => {
    const val = str(key);
    if (required && !val) {
      errors[key] = 'Please enter a valid mobile number.';
      return;
    }
    if (val && !/^[0-9+\-\s()]{7,20}$/.test(val)) {
      errors[key] = 'Please enter a valid phone number.';
    }
  };

  const validateEmailIfPresent = (key: string, required: boolean) => {
    const val = str(key);
    if (required && !val) {
      errors[key] = 'Please enter a valid email address.';
      return;
    }
    if (val && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      errors[key] = 'Please enter a valid email address.';
    }
  };

  switch (formType) {
    case 'property_visiting':
      requireText('propertyAddress', 'the property address', 4);
      requireText('clientName', 'the tenant/client name', 2);
      validatePhoneIfPresent('mobileNumber', true);
      requireText('dateOfVisit', 'the date of visit', 4);
      break;
    case 'tenant_registration':
      requireText('fullName', 'your full name', 2);
      validatePhoneIfPresent('mobileNumber', true);
      validateEmailIfPresent('email', true);
      requireText('preferredLocation', 'your preferred location', 2);
      break;
    case 'owner_property_details':
      requireText('ownerName', 'the owner name', 2);
      validatePhoneIfPresent('mobileNumber', true);
      validateEmailIfPresent('email', true);
      requireText('propertyAddress', 'the property address', 4);
      if (!str('expectedRent') || Number(str('expectedRent')) <= 0) {
        errors.expectedRent = 'Please enter a valid expected rent amount.';
      }
      break;
    case 'brokerage_receipt':
      requireText('receiptNo', 'a receipt number', 2);
      requireText('receivedFrom', 'the payer name', 2);
      validatePhoneIfPresent('mobileNumber', true);
      if (!str('amountFigures') || Number(str('amountFigures')) <= 0) {
        errors.amountFigures = 'Please enter a valid amount in figures.';
      }
      break;
    case 'property_inspection':
      requireText('propertyAddress', 'the property address', 4);
      requireText('inspectedBy', 'the inspector name', 2);
      break;
    case 'employee_application':
      requireText('fullName', 'your full name', 2);
      requireText('positionAppliedFor', 'the position applied for', 2);
      validatePhoneIfPresent('mobileNumber', true);
      validateEmailIfPresent('email', true);
      if (!fields.declarationAccepted) {
        errors.declarationAccepted = 'Please confirm the applicant declaration.';
      }
      break;
    case 'employee_joining':
      requireText('fullName', 'the employee full name', 2);
      requireText('dateOfJoining', 'the date of joining', 4);
      requireText('designation', 'the designation', 2);
      requireText('department', 'the department', 2);
      break;
    case 'appointment_letter':
      requireText('candidateName', 'the recipient name', 2);
      requireText('position', 'the appointed position', 2);
      requireText('effectiveDate', 'the effective date', 4);
      break;
    case 'employment_agreement':
      requireText('employeeName', 'the employee name', 2);
      requireText('designation', 'the designation', 2);
      requireText('dateOfJoining', 'the date of joining', 4);
      if (!str('salaryCtc') || Number(str('salaryCtc')) <= 0) {
        errors.salaryCtc = 'Please enter monthly salary (CTC).';
      }
      break;
    case 'job_description':
      requireText('designation', 'the designation', 2);
      requireText('department', 'the department', 2);
      requireText('reportingTo', 'who this role reports to', 2);
      break;
  }

  return errors;
}

export function safeParsePayload(payloadJson: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(payloadJson);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
