import 'dotenv/config';
import { prisma } from '../src/lib/prisma.js';
import { hashPassword } from '../src/lib/auth.js';

async function main() {
  const demoPasswordHash = await hashPassword('DemoPassword123!');

  const familyUser = await prisma.user.upsert({
    where: { email: 'family@tracehope.demo' },
    update: {},
    create: {
      name: 'Priya Sharma',
      email: 'family@tracehope.demo',
      passwordHash: demoPasswordHash,
      role: 'family',
    },
  });

  const communityUser = await prisma.user.upsert({
    where: { email: 'community@tracehope.demo' },
    update: {},
    create: {
      name: 'Rohan Mehta',
      email: 'community@tracehope.demo',
      passwordHash: demoPasswordHash,
      role: 'community',
    },
  });

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@tracehope.demo' },
    update: {},
    create: {
      name: 'Ananya Verma',
      email: 'admin@tracehope.demo',
      passwordHash: demoPasswordHash,
      role: 'admin',
    },
  });

  const policeUser = await prisma.user.upsert({
    where: { email: 'police@tracehope.demo' },
    update: {},
    create: {
      name: 'Inspector Vikram Rao (Simulated)',
      email: 'police@tracehope.demo',
      passwordHash: demoPasswordHash,
      role: 'police',
    },
  });

  await prisma.alertPreference.upsert({
    where: { userId: communityUser.id },
    update: {},
    create: {
      userId: communityUser.id,
      city: 'Indore',
      areas: ['Vijay Nagar', 'Palasia'],
    },
  });

  const existingCase104 = await prisma.missingCase.findUnique({
    where: { caseCode: 'TH-104' },
  });

  if (!existingCase104) {
    const case104 = await prisma.missingCase.create({
      data: {
        caseCode: 'TH-104',
        familyUserId: familyUser.id,
        personName: 'Maya R.',
        age: 24,
        isMinor: false,
        isVulnerable: false,
        lastSeenDate: '2026-12-01',
        city: 'Indore',
        approximateArea: 'Vijay Nagar',
        areaNote: 'Near Vijay Nagar Square BRTS stop',
        description:
          'Last seen wearing a navy blue winter jacket, grey scarf, and dark sneakers. Carries a black canvas backpack.',
        photoAuthorized: true,
        status: 'Active',
        forwardedToPolice: true,
        policeVerified: true,
        policeVerificationStatus: 'Verified',
        contactPhone: '+91-90000-00104 (Demo)',
        homeAddress: '42 Maple Lane, Northside (Private)',
        firReference: 'DEMO-FIR-2026-104',
        policeStation: 'Northside Demo Precinct',
        correctionRequests: [],
        policeAssignments: {
          create: { policeUserId: policeUser.id },
        },
        updates: {
          create: [
            {
              authorId: adminUser.id,
              authorRole: 'Admin',
              message: 'Checked report and FIR reference; forwarded to Police.',
            },
            {
              authorId: policeUser.id,
              authorRole: 'Police (Demo)',
              message: 'Police coordinator verified FIR and published area alert.',
            },
          ],
        },
        internalNotes: {
          create: {
            authorId: policeUser.id,
            text: 'Confidential demo note: Cross-checking SGT-301 transit bay sighting window.',
          },
        },
      },
    });

    await prisma.sighting.create({
      data: {
        sightingCode: 'SGT-301',
        caseId: case104.id,
        reporterUserId: communityUser.id,
        sightingDate: '2026-12-03',
        sightingTime: '17:20',
        city: 'Indore',
        approximateArea: 'Palasia',
        landmarkNote: 'Near Palasia Square BRTS corridor',
        observation:
          'Observed someone matching the jacket and backpack description boarding an eastbound shuttle.',
        status: 'Escalated to Police',
        reviewNote: 'Forwarded privately to assigned coordinator.',
      },
    });
  }

  const existingCase112 = await prisma.missingCase.findUnique({
    where: { caseCode: 'TH-112' },
  });

  if (!existingCase112) {
    await prisma.missingCase.create({
      data: {
        caseCode: 'TH-112',
        familyUserId: familyUser.id,
        personName: 'Elena P.',
        age: 19,
        isMinor: false,
        isVulnerable: false,
        lastSeenDate: '2026-12-04',
        city: 'Delhi',
        approximateArea: 'Connaught Place',
        areaNote: 'Outer Circle near Metro Gate 4',
        description:
          'Wearing a yellow windbreaker and blue jeans. Has a small silver wristwatch on the left wrist.',
        photoAuthorized: true,
        status: 'Under Review',
        forwardedToPolice: false,
        policeVerified: false,
        policeVerificationStatus: 'Not Forwarded',
        contactPhone: '+91-90000-00112 (Demo)',
        homeAddress: '18 Cedar Court, Oakridge (Private)',
        firReference: 'DEMO-FIR-2026-112',
        policeStation: 'Oakridge Demo Station',
        correctionRequests: [],
        updates: {
          create: {
            authorId: adminUser.id,
            authorRole: 'Admin',
            message: 'Submission received and awaiting Admin check before forwarding to Police.',
          },
        },
      },
    });
  }

  console.log('Seed completed successfully for TraceHope demo dataset.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
