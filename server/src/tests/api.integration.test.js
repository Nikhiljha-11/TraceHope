import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../app.js';
import { prisma } from '../lib/prisma.js';
import { signAuthToken } from '../lib/auth.js';

const USERS = {
  fam1: {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Priya Sharma',
    email: 'family@tracehope.demo',
    role: 'family',
    status: 'Active',
  },
  fam2: {
    id: '22222222-2222-4222-8222-222222222222',
    name: 'Other Family',
    email: 'other@tracehope.demo',
    role: 'family',
    status: 'Active',
  },
  comm1: {
    id: '33333333-3333-4333-8333-333333333333',
    name: 'Rohan Mehta',
    email: 'community@tracehope.demo',
    role: 'community',
    status: 'Active',
  },
  admin1: {
    id: '44444444-4444-4444-8444-444444444444',
    name: 'Ananya Verma',
    email: 'admin@tracehope.demo',
    role: 'admin',
    status: 'Active',
  },
  police1: {
    id: '55555555-5555-4555-8555-555555555555',
    name: 'Inspector Vikram Rao (Simulated)',
    email: 'police@tracehope.demo',
    role: 'police',
    status: 'Active',
  },
  suspended1: {
    id: '66666666-6666-4666-8666-666666666666',
    name: 'Suspended User',
    email: 'suspended@tracehope.demo',
    role: 'community',
    status: 'Suspended',
  },
};

const SAMPLE_CASES = [
  {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    caseCode: 'TH-104',
    familyUserId: USERS.fam1.id,
    familyUser: { id: USERS.fam1.id, name: USERS.fam1.name },
    personName: 'Maya R.',
    age: 24,
    isMinor: false,
    isVulnerable: false,
    lastSeenDate: '2026-12-01',
    city: 'Metro City',
    approximateArea: 'Northside District',
    areaNote: 'Bus Terminal',
    description: 'Navy blue jacket and black backpack.',
    photoAuthorized: true,
    status: 'Active',
    flagged: false,
    forwardedToPolice: true,
    policeVerified: true,
    policeVerificationStatus: 'Verified',
    contactPhone: '+91-90000-00104',
    homeAddress: '42 Secret Lane',
    firReference: 'DEMO-FIR-104',
    policeStation: 'Northside Precinct',
    correctionRequests: [],
    photos: [],
    documents: [{ id: 'doc-1', fileName: 'fir104.pdf', storagePath: 'missing.pdf', mimeType: 'application/pdf', sizeBytes: 100 }],
    updates: [],
    policeAssignments: [],
    internalNotes: [{ id: 'n1', text: 'Confidential note', author: { id: USERS.police1.id, name: USERS.police1.name }, createdAt: new Date() }],
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    caseCode: 'TH-112',
    familyUserId: USERS.fam2.id,
    familyUser: { id: USERS.fam2.id, name: USERS.fam2.name },
    personName: 'Other Case',
    age: 19,
    isMinor: false,
    isVulnerable: false,
    lastSeenDate: '2026-12-04',
    city: 'Metro City',
    approximateArea: 'Oakridge Park Area',
    areaNote: 'Park Gate',
    description: 'Yellow windbreaker.',
    photoAuthorized: true,
    status: 'Under Review',
    flagged: false,
    forwardedToPolice: false,
    policeVerified: false,
    policeVerificationStatus: 'Not Forwarded',
    contactPhone: '+91-90000-00112',
    homeAddress: '18 Private Court',
    firReference: 'DEMO-FIR-112',
    policeStation: 'Oakridge Station',
    correctionRequests: [],
    photos: [],
    documents: [{ id: 'doc-2', fileName: 'fir112.pdf', storagePath: 'missing.pdf', mimeType: 'application/pdf', sizeBytes: 100 }],
    updates: [],
    policeAssignments: [],
    internalNotes: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

let server;
let baseUrl;
const originals = {};

function stubPrismaMethod(model, method, impl) {
  originals[`${model}.${method}`] = prisma[model][method];
  prisma[model][method] = impl;
}

test.before(async () => {
  stubPrismaMethod('user', 'findUnique', async ({ where }) => {
    const all = Object.values(USERS);
    if (where.id) return all.find((u) => u.id === where.id) || null;
    if (where.email) return all.find((u) => u.email === where.email) || null;
    return null;
  });

  stubPrismaMethod('missingCase', 'findUnique', async ({ where }) => {
    if (where.id) return SAMPLE_CASES.find((c) => c.id === where.id) || null;
    if (where.caseCode) return SAMPLE_CASES.find((c) => c.caseCode === where.caseCode) || null;
    return null;
  });

  stubPrismaMethod('missingCase', 'findMany', async ({ where } = {}) => {
    if (where?.policeVerified === true) {
      return SAMPLE_CASES.filter((c) => c.policeVerified === true);
    }
    if (where?.familyUserId) {
      return SAMPLE_CASES.filter((c) => c.familyUserId === where.familyUserId);
    }
    return SAMPLE_CASES;
  });

  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

test.after(async () => {
  Object.entries(originals).forEach(([key, fn]) => {
    const [model, method] = key.split('.');
    prisma[model][method] = fn;
  });
  await new Promise((resolve) => server.close(resolve));
});

test('GET / and GET /api/health return 200 status', async () => {
  const rootRes = await fetch(`${baseUrl}/`);
  assert.equal(rootRes.status, 200);
  const rootJson = await rootRes.json();
  assert.equal(rootJson.ok, true);

  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthRes.status, 200);
  const healthJson = await healthRes.json();
  assert.equal(healthJson.service, 'tracehope-api');
});

test('POST /api/auth/register blocks admin and police self-registration with 403', async () => {
  for (const role of ['admin', 'police']) {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Attempted Privilege Escalation',
        email: `${role}-new@example.com`,
        password: 'StrongPassword123!',
        role,
      }),
    });
    assert.equal(res.status, 403);
  }
});

test('Unauthenticated requests to private routes are rejected with 401', async () => {
  const endpoints = [
    '/api/auth/me',
    '/api/cases/my-cases',
    '/api/cases/alerts',
    '/api/sightings/my-reports',
    '/api/admin/cases',
    '/api/police/cases',
    '/api/notifications',
  ];

  for (const endpoint of endpoints) {
    const res = await fetch(`${baseUrl}${endpoint}`);
    assert.equal(res.status, 401, `Expected 401 for ${endpoint}`);
  }
});

test('Suspended user token is blocked with 403', async () => {
  const token = signAuthToken(USERS.suspended1);
  const res = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(res.status, 403);
});

test('RBAC blocks cross-role route access with 403', async () => {
  const familyToken = signAuthToken(USERS.fam1);
  const communityToken = signAuthToken(USERS.comm1);
  const adminToken = signAuthToken(USERS.admin1);

  const r1 = await fetch(`${baseUrl}/api/admin/cases`, {
    headers: { Authorization: `Bearer ${familyToken}` },
  });
  assert.equal(r1.status, 403);

  const r2 = await fetch(`${baseUrl}/api/police/cases`, {
    headers: { Authorization: `Bearer ${communityToken}` },
  });
  assert.equal(r2.status, 403);

  const r3 = await fetch(`${baseUrl}/api/police/cases/TH-112/verify`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ decision: 'verify' }),
  });
  assert.equal(r3.status, 403);
});

test('Family ownership isolation blocks accessing another family case (403)', async () => {
  const familyToken = signAuthToken(USERS.fam1);
  const res = await fetch(`${baseUrl}/api/cases/TH-112`, {
    headers: { Authorization: `Bearer ${familyToken}` },
  });
  assert.equal(res.status, 403);
});

test('Community cannot access FIR documents (403) and alerts strip private fields', async () => {
  const commToken = signAuthToken(USERS.comm1);

  const docRes = await fetch(`${baseUrl}/api/cases/TH-104/document`, {
    headers: { Authorization: `Bearer ${commToken}` },
  });
  assert.equal(docRes.status, 403);

  const alertsRes = await fetch(`${baseUrl}/api/cases/alerts`, {
    headers: { Authorization: `Bearer ${commToken}` },
  });
  assert.equal(alertsRes.status, 200);
  const { alerts } = await alertsRes.json();
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].id, 'TH-104');
  assert.equal(alerts[0].firReference, undefined);
  assert.equal(alerts[0].contactPhone, undefined);
  assert.equal(alerts[0].homeAddress, undefined);
  assert.equal(alerts[0].internalNotes, undefined);
  assert.equal(alerts[0].privateInfo, undefined);
});

test('Admin cannot activate unverified case and Police cannot verify unforwarded case', async () => {
  const adminToken = signAuthToken(USERS.admin1);
  const policeToken = signAuthToken(USERS.police1);

  const adminRes = await fetch(`${baseUrl}/api/admin/cases/TH-112/review`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ status: 'Active' }),
  });
  assert.equal(adminRes.status, 400);

  const policeRes = await fetch(`${baseUrl}/api/police/cases/TH-112/verify`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${policeToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ decision: 'verify' }),
  });
  assert.equal(policeRes.status, 400);
});

test('Admin cannot suspend their own active account (400)', async () => {
  const adminToken = signAuthToken(USERS.admin1);
  const res = await fetch(`${baseUrl}/api/admin/users/${USERS.admin1.id}/status`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(res.status, 400);
});

test('Family case submission requires valid fields and FIR document (400)', async () => {
  const familyToken = signAuthToken(USERS.fam1);
  const form = new FormData();
  form.append('personName', 'Test Person');
  form.append('age', '22');
  form.append('lastSeenDate', '2026-12-05');
  form.append('city', 'Metro City');
  form.append('approximateArea', 'Northside District');
  form.append('description', 'Wearing grey coat near metro station.');
  form.append('contactPhone', '+91-90000-00000');
  form.append('homeAddress', '10 Test Street');
  form.append('firReference', 'FIR-TEST-101');
  // Intentionally omit firDocument

  const res = await fetch(`${baseUrl}/api/cases`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${familyToken}` },
    body: form,
  });
  assert.equal(res.status, 400);
  const payload = await res.json();
  assert.match(payload.error, /FIR document/i);
});

test('POST /api/auth/register validates community verification fields when provided (400)', async () => {
  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Community Volunteer',
      email: 'volunteer@example.com',
      password: 'StrongPassword123!',
      role: 'community',
      communityProfile: {
        phone: '123',
        city: 'Indore',
        primaryArea: 'Rajwada',
        affiliation: 'Local Resident / Neighbor',
        idType: 'Aadhaar (Last 4 Digits Only)',
        idReference: '4821',
        motivation: 'I want to help my city safely.',
      },
    }),
  });
  assert.equal(res.status, 400);
  const payload = await res.json();
  assert.match(payload.error, /mobile number/i);
});

test('POST /api/auth/register creates community user atomically with auditCode and Waiting status', async () => {
  const origTx = prisma.$transaction;
  let capturedAudit = null;
  let capturedUser = null;

  prisma.$transaction = async (fn) => {
    const tx = {
      user: {
        create: async ({ data }) => {
          capturedUser = {
            id: '77777777-7777-4777-8777-777777777777',
            ...data,
            status: 'Active',
          };
          return capturedUser;
        },
      },
      alertPreference: { upsert: async () => ({}) },
      auditLog: {
        create: async ({ data }) => {
          capturedAudit = data;
          return data;
        },
      },
      notification: { create: async () => ({}) },
    };
    return fn(tx);
  };

  try {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Verified Applicant',
        email: 'newcomm@example.com',
        password: 'StrongPassword123!',
        role: 'community',
        communityProfile: {
          phone: '9876543210',
          city: 'Indore',
          primaryArea: 'Vijay Nagar',
          affiliation: 'Local Resident / Neighbor',
          idType: 'Aadhaar (Last 4 Digits Only)',
          idReference: '2345',
          motivation: 'I want to assist my local neighborhood responsibly.',
        },
      }),
    });
    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.user.communityVerified, false);
    assert.equal(body.user.verificationStatus, 'Pending Verification');
    assert.ok(capturedAudit?.auditCode?.startsWith('AUD-'));
    assert.equal(capturedAudit?.actorId, capturedUser.id);
    assert.equal(capturedAudit?.action, 'COMMUNITY_VERIFICATION_SUBMITTED');
  } finally {
    prisma.$transaction = origTx;
  }
});
