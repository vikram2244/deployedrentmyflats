import type { OfficeFormCategory, OfficeFormType } from '../types';

export const COMPANY_PROFILE = {
  brandName: 'Rent My Flats',
  tagline: 'Rental Flats & Property Management',
  founderName: 'Nagaveni',
  founderRole: 'Founder & Managing Partner',
  employeeId: 'RMF001',
  phone: '+91 98765 43210',
  phoneHref: 'tel:+919876543210',
  email: 'info@rentmyflats.in',
  website: 'www.rentmyflats.in',
  websiteUrl: 'https://www.rentmyflats.in',
  serviceAreas: [
    'Marathahalli',
    'Whitefield',
    'Sarjapur Road',
    'Electronic City',
    'Bengaluru',
  ] as const,
  serviceAreasLine: 'Marathahalli | Whitefield | Sarjapur Road | Electronic City | Bengaluru',
  brandKitImage: '/assets/aistudio/WhatsApp_Image_2026-11-25_at_16.30.01_934eeed8.jpeg',
  coreServices: [
    {
      id: 'rental-flats',
      title: 'Rental Flats',
      subtitle: '1 BHK / 2 BHK / 3 BHK Residences',
      description:
        'Verified apartments, gated communities, and family flats across Marathahalli, Whitefield, Sarjapur Road, and Electronic City.',
    },
    {
      id: 'property-management',
      title: 'Property Management',
      subtitle: 'End-to-End Care & Inspections',
      description:
        'Structured property inspections, rent coordination, handover checklists, and ongoing maintenance oversight for absentee and local owners.',
    },
    {
      id: 'tenant-services',
      title: 'Tenant Services',
      subtitle: 'Guided Visits & Seamless Move-In',
      description:
        'Scheduled site visits, transparent brokerage receipts, documented move-in inspection checklists, and responsive support.',
    },
    {
      id: 'owner-solutions',
      title: 'Owner Solutions',
      subtitle: 'Property Listing & Marketing',
      description:
        'Dedicated listing creation, online marketing, screened tenant onboarding, and clear rental agreements with full documentation.',
    },
  ] as const,
  cardHighlights: [
    'Rental Flats (1BHK / 2BHK / 3BHK)',
    'Property Management',
    'Tenant & Owner Services',
    'Property Listing & Marketing',
  ] as const,
};

export interface OfficeFormDefinition {
  type: OfficeFormType;
  slug: string;
  title: string;
  shortTitle: string;
  category: OfficeFormCategory;
  referencePrefix: string;
  publicSubmittable: boolean;
  description: string;
  highlights: string[];
}

export const OFFICE_FORMS_CATALOG: OfficeFormDefinition[] = [
  {
    type: 'property_visiting',
    slug: 'property-visiting',
    title: 'Property Visiting Form',
    shortTitle: 'Property Visiting',
    category: 'property',
    referencePrefix: 'RMF-VIS',
    publicSubmittable: true,
    description:
      'Log scheduled flat visits with property ID, BHK configuration, client contact details, visit purpose, and feedback.',
    highlights: ['Property ID & Date of Visit', '1 BHK / 2 BHK / 3 BHK / Other', 'Rent or Purchase Feedback'],
  },
  {
    type: 'tenant_registration',
    slug: 'tenant-registration',
    title: 'Tenant Registration Form',
    shortTitle: 'Tenant Registration',
    category: 'property',
    referencePrefix: 'RMF-TEN',
    publicSubmittable: true,
    description:
      'Register your rental requirements including occupation, family members, preferred Bengaluru corridor, and rent budget.',
    highlights: ['Occupation & Company Details', 'Family Members & Move-in Date', 'Preferred Location & Rent Range'],
  },
  {
    type: 'owner_property_details',
    slug: 'owner-property-details',
    title: 'Owner Property Details Form',
    shortTitle: 'Owner Property Details',
    category: 'property',
    referencePrefix: 'RMF-OWN',
    publicSubmittable: true,
    description:
      'Submit your flat details for rental listing and property management, including furnishing, expected rent, deposit, and brokerage.',
    highlights: ['Property Type & Furnishing Status', 'Expected Rent & Security Deposit', 'Brokerage & Additional Terms'],
  },
  {
    type: 'brokerage_receipt',
    slug: 'brokerage-receipt',
    title: 'Brokerage / Service Receipt',
    shortTitle: 'Brokerage Receipt',
    category: 'property',
    referencePrefix: 'RMF-RCP',
    publicSubmittable: false,
    description:
      'Generate and print official Rent My Flats receipts for Rental Brokerage, Property Management, or Service Fees with automatic amount in words.',
    highlights: ['Auto-Generated Receipt No.', 'Amount in Figures & Indian Words', 'Official Company Seal & Signatory'],
  },
  {
    type: 'property_inspection',
    slug: 'property-inspection',
    title: 'Property Inspection Checklist',
    shortTitle: 'Inspection Checklist',
    category: 'property',
    referencePrefix: 'RMF-INS',
    publicSubmittable: false,
    description:
      'Complete the 8-point move-in / move-out flat inspection covering walls, doors, windows, electrical, plumbing, kitchen, bathroom, and cleanliness.',
    highlights: ['8-Point Condition Audit Table', 'Good / OK vs Repair / Issue Status', 'Inspector Remarks & Sign-off'],
  },
  {
    type: 'employee_application',
    slug: 'employee-application',
    title: 'Employee Application Form',
    shortTitle: 'Employee Application',
    category: 'hr',
    referencePrefix: 'RMF-APP',
    publicSubmittable: true,
    description:
      'Apply for open roles at Rent My Flats with education qualification, work experience, expected salary, and signed declaration.',
    highlights: ['9 Structured Candidate Fields', 'Education, Experience & Salary', 'Applicant Truth Declaration'],
  },
  {
    type: 'employee_joining',
    slug: 'employee-joining',
    title: 'Employee Joining Form',
    shortTitle: 'Employee Joining',
    category: 'hr',
    referencePrefix: 'RMF-JOI',
    publicSubmittable: false,
    description:
      'Complete onboarding details including joining date, designation, department, reporting manager, and submitted KYC documents checklist.',
    highlights: ['Designation & Reporting Manager', '7-Item Document Checklist', 'Employee & HR Signatures'],
  },
  {
    type: 'appointment_letter',
    slug: 'appointment-letter',
    title: 'Appointment Letter',
    shortTitle: 'Appointment Letter',
    category: 'hr',
    referencePrefix: 'RMF-APT',
    publicSubmittable: false,
    description:
      'Prepare and print an official Rent My Flats appointment letter on company letterhead signed by the Authorized Signatory.',
    highlights: ['Official Rent My Flats Letterhead', 'Role & Effective Joining Date', 'Authorized Signatory Block'],
  },
  {
    type: 'employment_agreement',
    slug: 'employment-agreement',
    title: 'Employment Agreement',
    shortTitle: 'Employment Agreement',
    category: 'hr',
    referencePrefix: 'RMF-AGR',
    publicSubmittable: false,
    description:
      'Draft the formal employment agreement specifying CTC, probation period, Bengaluru work location, confidentiality, and notice period.',
    highlights: ['Salary (CTC) & Probation Period', 'Bengaluru Work Location', 'Confidentiality & Notice Period'],
  },
  {
    type: 'job_description',
    slug: 'job-description',
    title: 'Job Description',
    shortTitle: 'Job Description',
    category: 'hr',
    referencePrefix: 'RMF-JDS',
    publicSubmittable: false,
    description:
      'Standardized Rent My Flats role profile detailing designation, department, reporting line, and core property & brokerage responsibilities.',
    highlights: ['Enquiries, Inspections & Visits', 'Listing, Marketing & Lead Follow-up', 'Customer Records & Brokerage Process'],
  },
];

export const INSPECTION_ITEMS = [
  { slNo: 1, key: 'wallsPaint', label: 'Walls & Paint', okLabel: 'Good', issueLabel: 'Needs Repair' },
  { slNo: 2, key: 'doorsLocks', label: 'Doors & Locks', okLabel: 'Good', issueLabel: 'Needs Repair' },
  { slNo: 3, key: 'windows', label: 'Windows', okLabel: 'Good', issueLabel: 'Needs Repair' },
  {
    slNo: 4,
    key: 'electrical',
    label: 'Electrical (Lights, Fans, Sockets)',
    okLabel: 'OK',
    issueLabel: 'Issue',
  },
  {
    slNo: 5,
    key: 'plumbing',
    label: 'Plumbing (Taps, Geyser, Drainage)',
    okLabel: 'OK',
    issueLabel: 'Issue',
  },
  {
    slNo: 6,
    key: 'kitchen',
    label: 'Kitchen (Platform & Fixtures)',
    okLabel: 'OK',
    issueLabel: 'Issue',
  },
  {
    slNo: 7,
    key: 'bathroom',
    label: 'Bathroom (Fittings & Cleanliness)',
    okLabel: 'OK',
    issueLabel: 'Issue',
  },
  {
    slNo: 8,
    key: 'overallCleanliness',
    label: 'Overall Cleanliness',
    okLabel: 'Good',
    issueLabel: 'Needs Cleaning',
  },
] as const;

export const JOINING_DOCUMENTS_CHECKLIST = [
  'Aadhaar Card',
  'PAN Card',
  'Address Proof',
  'Experience Certificates',
  'Passport Size Photo',
  'Resume',
  'Bank Details',
] as const;

export const DEFAULT_JOB_RESPONSIBILITIES = [
  'Handle rental property enquiries (Owners & Tenants)',
  'Property inspections & client visits',
  'Property listing & online marketing',
  'Follow-up and lead conversion',
  'Maintain customer records and reports',
  'Ensure brokerage and documentation process',
] as const;

export function getFormDefinitionBySlug(slug?: string): OfficeFormDefinition | undefined {
  if (!slug) return undefined;
  return OFFICE_FORMS_CATALOG.find((item) => item.slug === slug || item.type === slug);
}
