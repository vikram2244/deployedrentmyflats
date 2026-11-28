import test from 'node:test';
import assert from 'node:assert/strict';
import {
  amountToIndianWords,
  generateReferenceNumber,
  safeParsePayload,
  validateOfficeFormData,
} from './formHelpers.ts';

test('amountToIndianWords formats INR amounts in Indian numbering system', () => {
  assert.equal(amountToIndianWords(0), 'Rupees Zero Only');
  assert.equal(amountToIndianWords(25000), 'Rupees Twenty Five Thousand Only');
  assert.equal(amountToIndianWords(150500), 'Rupees One Lakh Fifty Thousand Five Hundred Only');
  assert.equal(amountToIndianWords(10500000), 'Rupees One Crore Five Lakh Only');
  assert.equal(amountToIndianWords(-10), '');
});

test('generateReferenceNumber follows RMF prefix and date format', () => {
  const ref = generateReferenceNumber('RMF-RCP', new Date('2026-11-25T10:00:00Z'));
  assert.match(ref, /^RMF-RCP-261125-\d{4}$/);
});

test('validateOfficeFormData validates tenant registration, owner details, and employee application', () => {
  const tenantErrors = validateOfficeFormData('tenant_registration', {
    fullName: '',
    mobileNumber: '123',
    email: 'bad-email',
    preferredLocation: '',
  });
  assert.ok(tenantErrors.fullName);
  assert.ok(tenantErrors.mobileNumber);
  assert.ok(tenantErrors.email);
  assert.ok(tenantErrors.preferredLocation);

  const validOwnerErrors = validateOfficeFormData('owner_property_details', {
    ownerName: 'Nagaveni',
    mobileNumber: '+91 98765 43210',
    email: 'info@rentmyflats.in',
    propertyAddress: 'Whitefield Main Road, Bengaluru',
    expectedRent: '38000',
  });
  assert.deepEqual(validOwnerErrors, {});

  const appMissingDeclaration = validateOfficeFormData('employee_application', {
    fullName: 'Aarav Rao',
    positionAppliedFor: 'Property Executive',
    mobileNumber: '+91 98765 43210',
    email: 'aarav@example.com',
    declarationAccepted: false,
  });
  assert.ok(appMissingDeclaration.declarationAccepted);
});

test('safeParsePayload handles invalid JSON without throwing', () => {
  assert.deepEqual(safeParsePayload('{"ownerName":"Nagaveni"}'), { ownerName: 'Nagaveni' });
  assert.deepEqual(safeParsePayload('not-json'), {});
});
