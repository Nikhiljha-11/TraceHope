/**
 * Data serializers enforcing strict separation between:
 * - Public alert summaries (never expose contact info, address, FIR, or police notes)
 * - Family views (own cases + approved updates, never internal police notes)
 * - Admin views (moderation + private references, never internal police notes)
 * - Police views (assigned cases + confidential internal investigation notes)
 */

export function toPublicAlertDto(caseRow) {
  const firstPhoto = caseRow.photos?.[0] || null;
  return {
    id: caseRow.caseCode,
    dbId: caseRow.id,
    personName: caseRow.personName,
    age: caseRow.age,
    isMinor: caseRow.isMinor,
    isVulnerable: caseRow.isVulnerable,
    lastSeenDate: caseRow.lastSeenDate,
    city: caseRow.city,
    approximateArea: caseRow.approximateArea,
    areaNote: caseRow.areaNote,
    description: caseRow.description,
    photoUrl: caseRow.photoAuthorized && firstPhoto ? `/api/cases/${caseRow.caseCode}/photo` : '',
    status: caseRow.status,
    updatedAt: caseRow.updatedAt,
  };
}

function buildBaseCaseDto(caseRow) {
  const firstPhoto = caseRow.photos?.[0] || null;
  const firDoc = caseRow.documents?.[0] || null;
  const assignment = caseRow.policeAssignments?.[0] || null;

  return {
    id: caseRow.caseCode,
    dbId: caseRow.id,
    familyUserId: caseRow.familyUserId,
    personName: caseRow.personName,
    age: caseRow.age,
    isMinor: caseRow.isMinor,
    isVulnerable: caseRow.isVulnerable,
    lastSeenDate: caseRow.lastSeenDate,
    city: caseRow.city,
    approximateArea: caseRow.approximateArea,
    areaNote: caseRow.areaNote,
    description: caseRow.description,
    photoUrl: firstPhoto ? `/api/cases/${caseRow.caseCode}/photo` : '',
    photoAuthorized: caseRow.photoAuthorized,
    status: caseRow.status,
    flagged: caseRow.flagged,
    forwardedToPolice: caseRow.forwardedToPolice,
    policeVerified: caseRow.policeVerified,
    policeVerificationStatus: caseRow.policeVerificationStatus,
    assignedPoliceId: assignment?.policeUser?.id || '',
    assignedPoliceName: assignment?.policeUser?.name || '',
    createdAt: caseRow.createdAt,
    updatedAt: caseRow.updatedAt,
    privateInfo: {
      contactName: caseRow.familyUser?.name || '',
      contactPhone: caseRow.contactPhone,
      homeAddress: caseRow.homeAddress,
      firReference: caseRow.firReference,
      policeStation: caseRow.policeStation,
      firDocument: firDoc
        ? {
            fileName: firDoc.fileName,
            mimeType: firDoc.mimeType,
            downloadUrl: `/api/cases/${caseRow.caseCode}/document`,
          }
        : null,
    },
    approvedUpdates: (caseRow.updates || []).map((u) => ({
      id: u.id,
      authorRole: u.authorRole,
      message: u.message,
      createdAt: u.createdAt,
    })),
    correctionRequests: Array.isArray(caseRow.correctionRequests)
      ? caseRow.correctionRequests
      : [],
  };
}

export function toFamilyCaseDto(caseRow) {
  return buildBaseCaseDto(caseRow);
}

export function toAdminCaseDto(caseRow) {
  return buildBaseCaseDto(caseRow);
}

export function toPoliceCaseDto(caseRow) {
  return {
    ...buildBaseCaseDto(caseRow),
    internalNotes: (caseRow.internalNotes || []).map((note) => ({
      id: note.id,
      authorName: note.author?.name || 'Police Coordinator',
      text: note.text,
      createdAt: note.createdAt,
    })),
  };
}

export function toSightingDto(sightingRow, { includeReporter = false } = {}) {
  const firstPhoto = sightingRow.photos?.[0] || null;
  return {
    id: sightingRow.sightingCode,
    dbId: sightingRow.id,
    caseId: sightingRow.missingCase?.caseCode || sightingRow.caseId,
    casePersonName: sightingRow.missingCase?.personName || '',
    ...(includeReporter
      ? {
          reporterUserId: sightingRow.reporterUserId,
          reporterName: sightingRow.reporter?.name || '',
        }
      : {}),
    sightingDate: sightingRow.sightingDate,
    sightingTime: sightingRow.sightingTime,
    city: sightingRow.city,
    approximateArea: sightingRow.approximateArea,
    landmarkNote: sightingRow.landmarkNote,
    observation: sightingRow.observation,
    photoUrl: firstPhoto ? `/api/sightings/${sightingRow.sightingCode}/photo` : '',
    status: sightingRow.status,
    reviewNote: sightingRow.reviewNote,
    createdAt: sightingRow.createdAt,
    updatedAt: sightingRow.updatedAt,
  };
}
