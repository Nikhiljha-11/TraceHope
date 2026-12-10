import test from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, verifyPassword, signAuthToken, verifyAuthToken } from '../lib/auth.js';
import { toPublicAlertDto, toFamilyCaseDto, toPoliceCaseDto } from '../lib/serializers.js';
import { requireRole } from '../middleware/authMiddleware.js';

test('password hashing verifies matching password and rejects wrong password', async () => {
  const hash = await hashPassword('DemoPassword123!');
  assert.notEqual(hash, 'DemoPassword123!');
  assert.equal(await verifyPassword('DemoPassword123!', hash), true);
  assert.equal(await verifyPassword('WrongPass', hash), false);
});

test('JWT signs and verifies user id and role', () => {
  const token = signAuthToken({
    id: 'user-123',
    role: 'family',
    email: 'family@tracehope.demo',
  });
  const decoded = verifyAuthToken(token);
  assert.equal(decoded.sub, 'user-123');
  assert.equal(decoded.role, 'family');
});

test('toPublicAlertDto strips all private family, FIR, and police note fields', () => {
  const mockCase = {
    id: 'uuid-1',
    caseCode: 'TH-104',
    familyUserId: 'fam-1',
    personName: 'Maya R.',
    age: 24,
    isMinor: false,
    isVulnerable: false,
    lastSeenDate: '2026-12-01',
    city: 'Metro City',
    approximateArea: 'Northside District',
    areaNote: 'Bus Terminal',
    description: 'Navy jacket',
    photoAuthorized: true,
    photos: [],
    documents: [{ fileName: 'secret_fir.pdf' }],
    status: 'Active',
    contactPhone: '+91-99999-99999',
    homeAddress: '42 Secret Lane',
    firReference: 'FIR-SECRET-104',
    policeStation: 'Northside Precinct',
    internalNotes: [{ id: 'n1', text: 'Confidential note', author: { name: 'Officer' } }],
    updatedAt: '2026-12-03T14:00:00.000Z',
  };

  const publicAlert = toPublicAlertDto(mockCase);
  assert.equal(publicAlert.id, 'TH-104');
  assert.equal(publicAlert.contactPhone, undefined);
  assert.equal(publicAlert.homeAddress, undefined);
  assert.equal(publicCaseHas(publicAlert, 'firReference'), false);
  assert.equal(publicCaseHas(publicAlert, 'internalNotes'), false);
  assert.equal(publicCaseHas(publicAlert, 'privateInfo'), false);

  const familyView = toFamilyCaseDto(mockCase);
  assert.equal(familyView.internalNotes, undefined);
  assert.equal(familyView.privateInfo.firReference, 'FIR-SECRET-104');

  const policeView = toPoliceCaseDto(mockCase);
  assert.equal(policeView.internalNotes.length, 1);
});

function publicCaseHas(obj, key) {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

test('requireRole middleware blocks unauthorized roles with 403', () => {
  const middleware = requireRole('admin');
  const req = { user: { id: 'u1', role: 'family' } };
  let statusCode = 200;
  let body = null;
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(payload) {
      body = payload;
      return this;
    },
  };
  let nextCalled = false;
  middleware(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(statusCode, 403);
  assert.match(body.error, /Forbidden/i);
});
