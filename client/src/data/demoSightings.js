/**
 * Fictional demo sighting submissions and default alert preferences for Indore, Delhi, and Mumbai.
 * Sightings are stored privately and reviewed by authorized administrators/police.
 */
export const INITIAL_DEMO_SIGHTINGS = [
  {
    id: 'SGT-301',
    caseId: 'TH-104',
    casePersonName: 'Maya R.',
    reporterUserId: 'demo-community-01',
    reporterName: 'Rohan Mehta',
    sightingDate: '2026-12-03',
    sightingTime: '17:20',
    city: 'Indore',
    approximateArea: 'Palasia',
    landmarkNote: 'Near Palasia Square BRTS corridor',
    observation:
      'Observed someone matching the jacket and backpack description boarding a southbound bus around 5:20 PM. Did not approach.',
    photoUrl: '',
    status: 'Escalated to Police',
    reviewNote:
      'Forwarded privately to assigned coordinator for timeline cross-check.',
    createdAt: '2026-12-03T17:35:00.000Z',
    updatedAt: '2026-12-03T18:10:00.000Z',
  },
  {
    id: 'SGT-399',
    caseId: 'TH-201',
    casePersonName: 'Private Family Case',
    reporterUserId: 'demo-community-other',
    reporterName: 'Other Community User',
    sightingDate: '2026-12-02',
    sightingTime: '14:15',
    city: 'Mumbai',
    approximateArea: 'Bandra',
    landmarkNote: 'Near Bandra West walkway',
    observation: 'Fictional sighting owned by another user to verify privacy isolation.',
    photoUrl: '',
    status: 'Pending Review',
    reviewNote: '',
    createdAt: '2026-12-02T14:30:00.000Z',
    updatedAt: '2026-12-02T14:30:00.000Z',
  },
];

export const INITIAL_ALERT_PREFERENCES = {
  'demo-community-01': {
    city: 'Indore',
    areas: ['Vijay Nagar', 'Palasia'],
    updatedAt: '2026-12-01T09:00:00.000Z',
  },
};

export const INITIAL_COMMUNITY_NOTIFICATIONS = [
  {
    id: 'cnotif-1',
    userId: 'demo-community-01',
    caseId: 'TH-104',
    title: 'Sighting SGT-301 escalated for authorized review',
    message:
      'Thank you for submitting lead SGT-301 privately. Moderators forwarded it to the assigned coordinator.',
    read: false,
    createdAt: '2026-12-03T18:10:00.000Z',
  },
];
