import { createContext, useContext, useEffect, useState } from 'react';
import {
  INITIAL_DEMO_CASES,
  INITIAL_DEMO_NOTIFICATIONS,
} from '../data/demoCases';
import {
  INITIAL_ALERT_PREFERENCES,
  INITIAL_COMMUNITY_NOTIFICATIONS,
  INITIAL_DEMO_SIGHTINGS,
} from '../data/demoSightings';
import { INITIAL_AUDIT_LOGS } from '../data/demoAuditLogs';
import { DEMO_CITIES } from '../data/demoAreas';
import { CASE_STATUSES } from '../data/caseStatuses';
import { useAuth } from './AuthContext';
import { apiRequest } from '../services/api';

const CASES_STORAGE_KEY = 'tracehope_cases_v2';
const NOTIFICATIONS_STORAGE_KEY = 'tracehope_notifications_v3';
const SIGHTINGS_STORAGE_KEY = 'tracehope_sightings_v2';
const PREFERENCES_STORAGE_KEY = 'tracehope_alert_prefs_v2';
const AUDIT_LOGS_STORAGE_KEY = 'tracehope_audit_logs_v1';

const PUBLIC_ALERT_STATUSES = ['Approved', 'Active', 'Lead Received'];

const CasesContext = createContext(null);

function loadFromStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function loadObjectFromStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? parsed
      : fallback;
  } catch {
    return fallback;
  }
}

function normalizeStoredCases(rawCases) {
  return rawCases.map((c) => {
    const alreadyVerified =
      c.policeVerified !== undefined
        ? c.policeVerified
        : ['Approved', 'Active', 'Lead Received', 'Resolved'].includes(c.status);
    return {
      ...c,
      forwardedToPolice:
        c.forwardedToPolice !== undefined
          ? c.forwardedToPolice
          : Boolean(c.assignedPoliceId || alreadyVerified),
      policeVerified: alreadyVerified,
      policeVerificationStatus:
        c.policeVerificationStatus ||
        (alreadyVerified
          ? 'Verified'
          : c.assignedPoliceId
          ? 'Pending Police Verification'
          : 'Not Forwarded'),
      privateInfo: {
        ...(c.privateInfo || {}),
        firDocument: c.privateInfo?.firDocument || null,
      },
    };
  });
}

function toPublicAlertSummary(caseRecord) {
  return {
    id: caseRecord.id,
    personName: caseRecord.personName,
    age: caseRecord.age,
    isMinor: Boolean(caseRecord.isMinor),
    isVulnerable: Boolean(caseRecord.isVulnerable),
    lastSeenDate: caseRecord.lastSeenDate,
    city: caseRecord.city,
    approximateArea: caseRecord.approximateArea,
    areaNote: caseRecord.areaNote || '',
    description: caseRecord.description,
    photoUrl: caseRecord.photoAuthorized ? caseRecord.photoUrl || '' : '',
    status: caseRecord.status,
    updatedAt: caseRecord.updatedAt,
  };
}

/**
 * Manages cases, sightings, alert preferences, notifications, and audit logs.
 * Uses the Express + MySQL REST API when running, or local demo storage otherwise.
 */
export function CasesProvider({ children }) {
  const { user, backendReady } = useAuth();

  const [cases, setCases] = useState(() =>
    normalizeStoredCases(loadFromStorage(CASES_STORAGE_KEY, INITIAL_DEMO_CASES))
  );
  const [apiAlerts, setApiAlerts] = useState([]);
  const [notifications, setNotifications] = useState(() =>
    loadFromStorage(NOTIFICATIONS_STORAGE_KEY, [
      ...INITIAL_DEMO_NOTIFICATIONS,
      ...INITIAL_COMMUNITY_NOTIFICATIONS,
    ])
  );
  const [sightings, setSightings] = useState(() =>
    loadFromStorage(SIGHTINGS_STORAGE_KEY, INITIAL_DEMO_SIGHTINGS)
  );
  const [alertPreferencesByUser, setAlertPreferencesByUser] = useState(() =>
    loadObjectFromStorage(PREFERENCES_STORAGE_KEY, INITIAL_ALERT_PREFERENCES)
  );
  const [auditLogs, setAuditLogs] = useState(() =>
    loadFromStorage(AUDIT_LOGS_STORAGE_KEY, INITIAL_AUDIT_LOGS)
  );

  // Hydrate role-specific live data from Express + MySQL when backend is running
  useEffect(() => {
    let cancelled = false;
    async function hydrateFromApi() {
      if (!backendReady || !user?.id) return;

      const notifRes = await apiRequest('/api/notifications');
      if (!cancelled && notifRes.ok && Array.isArray(notifRes.data?.notifications)) {
        setNotifications(notifRes.data.notifications);
      }

      if (user.role === 'family') {
        const res = await apiRequest('/api/cases/my-cases');
        if (!cancelled && res.ok && Array.isArray(res.data?.cases)) {
          setCases(res.data.cases);
        }
      } else if (user.role === 'community') {
        const [alertsRes, sightingsRes, prefsRes] = await Promise.all([
          apiRequest('/api/cases/alerts'),
          apiRequest('/api/sightings/my-reports'),
          apiRequest('/api/sightings/preferences'),
        ]);
        if (!cancelled && alertsRes.ok && Array.isArray(alertsRes.data?.alerts)) {
          setApiAlerts(alertsRes.data.alerts);
        }
        if (!cancelled && sightingsRes.ok && Array.isArray(sightingsRes.data?.sightings)) {
          setSightings(sightingsRes.data.sightings);
        }
        if (!cancelled && prefsRes.ok && prefsRes.data?.preferences) {
          setAlertPreferencesByUser((prev) => ({
            ...prev,
            [user.id]: prefsRes.data.preferences,
          }));
        }
      } else if (user.role === 'admin') {
        const [casesRes, sightingsRes, logsRes] = await Promise.all([
          apiRequest('/api/admin/cases'),
          apiRequest('/api/admin/sightings'),
          apiRequest('/api/admin/audit-logs'),
        ]);
        if (!cancelled && casesRes.ok && Array.isArray(casesRes.data?.cases)) {
          setCases(casesRes.data.cases);
        }
        if (!cancelled && sightingsRes.ok && Array.isArray(sightingsRes.data?.sightings)) {
          setSightings(sightingsRes.data.sightings);
        }
        if (!cancelled && logsRes.ok && Array.isArray(logsRes.data?.logs)) {
          setAuditLogs(logsRes.data.logs);
        }
      } else if (user.role === 'police') {
        const [casesRes, sightingsRes] = await Promise.all([
          apiRequest('/api/police/cases'),
          apiRequest('/api/police/sightings'),
        ]);
        if (!cancelled && casesRes.ok && Array.isArray(casesRes.data?.cases)) {
          setCases(casesRes.data.cases);
        }
        if (!cancelled && sightingsRes.ok && Array.isArray(sightingsRes.data?.sightings)) {
          setSightings(sightingsRes.data.sightings);
        }
      }
    }

    hydrateFromApi();
    return () => {
      cancelled = true;
    };
  }, [backendReady, user?.id, user?.role]);

  const refreshNotifications = async () => {
    if (!backendReady || !user?.id) return;
    const notifRes = await apiRequest('/api/notifications');
    if (notifRes.ok && Array.isArray(notifRes.data?.notifications)) {
      setNotifications(notifRes.data.notifications);
    }
  };

  const refreshAdminAuditLogs = async () => {
    if (!backendReady || user?.role !== 'admin') return;
    const logsRes = await apiRequest('/api/admin/audit-logs');
    if (logsRes.ok && Array.isArray(logsRes.data?.logs)) {
      setAuditLogs(logsRes.data.logs);
    }
  };

  const saveCases = (nextCases) => {
    try {
      localStorage.setItem(CASES_STORAGE_KEY, JSON.stringify(nextCases));
      setCases(nextCases);
      return { ok: true };
    } catch {
      return {
        ok: false,
        error:
          'Unable to save locally (browser storage limit reached). Try using a smaller photo.',
      };
    }
  };

  const saveNotifications = (nextNotifications) => {
    try {
      localStorage.setItem(
        NOTIFICATIONS_STORAGE_KEY,
        JSON.stringify(nextNotifications)
      );
    } catch {
      // Ignore storage errors
    }
    setNotifications(nextNotifications);
  };

  const recordAuditLog = ({
    category = 'GENERAL',
    actor,
    action,
    targetId,
    details,
  }) => {
    const newEntry = {
      id: `AUD-${Math.floor(1010 + Math.random() * 8980)}`,
      category,
      actorId: actor?.id || 'system',
      actorName: actor?.name || 'System',
      actorRole: actor?.role || 'system',
      action,
      targetId,
      details,
      createdAt: new Date().toISOString(),
    };
    const nextLogs = [newEntry, ...auditLogs];
    try {
      localStorage.setItem(AUDIT_LOGS_STORAGE_KEY, JSON.stringify(nextLogs));
    } catch {
      // Ignore storage error
    }
    setAuditLogs(nextLogs);
    return newEntry;
  };

  /* -------------------- Family Portal Methods -------------------- */

  const getFamilyCases = (userId) => {
    if (!userId) return [];
    return cases
      .filter((c) => c.familyUserId === userId)
      .map(({ internalNotes, ...familySafeCase }) => familySafeCase)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  };

  const getFamilyCaseById = (caseId, userId) => {
    if (!caseId || !userId) return null;
    const found =
      cases.find((c) => c.id === caseId && c.familyUserId === userId) || null;
    if (!found) return null;
    const { internalNotes, ...familySafeCase } = found;
    return familySafeCase;
  };

  const createFamilyCase = async (actingUser, formData) => {
    if (!actingUser?.id) {
      return { ok: false, error: 'You must be signed in to submit a report.' };
    }

    if (backendReady) {
      const body = new FormData();
      body.append('personName', formData.personName);
      body.append('age', String(formData.age));
      body.append('isVulnerable', String(Boolean(formData.isVulnerable)));
      body.append('lastSeenDate', formData.lastSeenDate);
      body.append('city', formData.city);
      body.append('approximateArea', formData.approximateArea);
      body.append('areaNote', formData.areaNote || '');
      body.append('description', formData.description);
      body.append('photoAuthorized', String(Boolean(formData.photoAuthorized)));
      body.append('contactPhone', formData.contactPhone);
      body.append('homeAddress', formData.homeAddress);
      body.append('firReference', formData.firReference);
      body.append('policeStation', formData.policeStation || '');
      if (formData.photoFile) body.append('photo', formData.photoFile);
      if (formData.firDocumentFile) body.append('firDocument', formData.firDocumentFile);

      const res = await apiRequest('/api/cases', { method: 'POST', body });
      if (!res.ok) return { ok: false, error: res.error };
      setCases((prev) => [res.data.case, ...prev]);
      refreshNotifications();
      return { ok: true, createdCase: res.data.case };
    }

    const numericAge = Number(formData.age);
    const isMinor = numericAge < 18;
    const now = new Date().toISOString();
    let caseId = `TH-${Math.floor(120 + Math.random() * 870)}`;
    while (cases.some((c) => c.id === caseId)) {
      caseId = `TH-${Math.floor(120 + Math.random() * 870)}`;
    }

    const newCase = {
      id: caseId,
      familyUserId: actingUser.id,
      personName: formData.personName.trim(),
      age: numericAge,
      isMinor,
      isVulnerable: isMinor || Boolean(formData.isVulnerable),
      lastSeenDate: formData.lastSeenDate,
      city: formData.city,
      approximateArea: formData.approximateArea,
      areaNote: formData.areaNote.trim(),
      description: formData.description.trim(),
      photoUrl: formData.photoUrl || '',
      photoAuthorized: Boolean(formData.photoAuthorized),
      status: 'Submitted',
      flagged: false,
      forwardedToPolice: false,
      policeVerified: false,
      policeVerificationStatus: 'Not Forwarded',
      assignedPoliceId: '',
      assignedPoliceName: '',
      createdAt: now,
      updatedAt: now,
      privateInfo: {
        contactName: actingUser.name,
        contactPhone: formData.contactPhone.trim(),
        homeAddress: formData.homeAddress.trim(),
        firReference: formData.firReference.trim(),
        policeStation: formData.policeStation.trim(),
        firDocument: formData.firDocument || null,
      },
      approvedUpdates: [
        {
          id: `upd-${Date.now()}`,
          authorRole: 'System',
          message:
            'Report submitted privately and queued for Admin check and Police verification.',
          createdAt: now,
        },
      ],
      correctionRequests: [],
    };

    const saveResult = saveCases([newCase, ...cases]);
    if (!saveResult.ok) return saveResult;

    const newNotification = {
      id: `notif-${Date.now()}`,
      userId: actingUser.id,
      caseId,
      title: `Report ${caseId} submitted`,
      message: isMinor
        ? `Case ${caseId} has been flagged with minor safeguarding priority and queued for review.`
        : `Case ${caseId} was received and queued for pre-publication review.`,
      read: false,
      createdAt: now,
    };

    saveNotifications([newNotification, ...notifications]);
    return { ok: true, createdCase: newCase };
  };

  const submitCaseCorrectionOrWithdrawal = async (caseId, userId, { type, reason }) => {
    const trimmedReason = reason.trim();
    if (trimmedReason.length < 10) {
      return {
        ok: false,
        error: 'Please explain the correction or withdrawal reason (at least 10 characters).',
      };
    }

    if (backendReady) {
      const res = await apiRequest(`/api/cases/${caseId}`, {
        method: 'PATCH',
        body: JSON.stringify({ type, reason: trimmedReason }),
      });
      if (!res.ok) return { ok: false, error: res.error };
      setCases((prev) => prev.map((c) => (c.id === caseId ? res.data.case : c)));
      return { ok: true };
    }

    const target = getFamilyCaseById(caseId, userId);
    if (!target) {
      return { ok: false, error: 'Case not found or you do not have access to it.' };
    }

    const now = new Date().toISOString();
    const requestEntry = {
      id: `req-${Date.now()}`,
      type,
      reason: trimmedReason,
      status: 'Pending Review',
      createdAt: now,
    };

    const nextCases = cases.map((item) =>
      item.id === caseId
        ? {
            ...item,
            updatedAt: now,
            correctionRequests: [requestEntry, ...(item.correctionRequests || [])],
          }
        : item
    );

    const saveResult = saveCases(nextCases);
    if (!saveResult.ok) return saveResult;

    saveNotifications([
      {
        id: `notif-${Date.now()}`,
        userId,
        caseId,
        title:
          type === 'withdrawal'
            ? `Withdrawal requested for ${caseId}`
            : `Correction requested for ${caseId}`,
        message:
          'Your request has been logged for administrator review. Private records remain protected.',
        read: false,
        createdAt: now,
      },
      ...notifications,
    ]);

    return { ok: true };
  };

  const getUserNotifications = (userId) => {
    if (!userId) return [];
    return notifications
      .filter((n) => n.userId === userId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  };

  const markNotificationRead = async (notificationId, userId) => {
    if (backendReady) {
      await apiRequest(`/api/notifications/${notificationId}/read`, { method: 'PATCH' });
    }
    const next = notifications.map((n) =>
      n.id === notificationId && n.userId === userId ? { ...n, read: true } : n
    );
    saveNotifications(next);
  };

  /* -------------------- Community Portal Methods -------------------- */

  const getAlertPreferences = (userId) => {
    if (userId && alertPreferencesByUser[userId]) {
      return alertPreferencesByUser[userId];
    }
    return { city: DEMO_CITIES[0].city, areas: [], updatedAt: null };
  };

  const saveAlertPreferences = async (userId, { city, areas }) => {
    if (!userId) {
      return { ok: false, error: 'You must be signed in to save preferences.' };
    }
    if (!Array.isArray(areas) || areas.length === 0) {
      return { ok: false, error: 'Please select at least one preferred alert area.' };
    }

    if (backendReady) {
      const res = await apiRequest('/api/sightings/preferences', {
        method: 'PUT',
        body: JSON.stringify({ city, areas }),
      });
      if (!res.ok) return { ok: false, error: res.error };
      setAlertPreferencesByUser((prev) => ({
        ...prev,
        [userId]: res.data.preferences,
      }));
      return { ok: true };
    }

    const nextMap = {
      ...alertPreferencesByUser,
      [userId]: { city, areas, updatedAt: new Date().toISOString() },
    };

    try {
      localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(nextMap));
      setAlertPreferencesByUser(nextMap);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not save alert preferences.' };
    }
  };

  const getPublicAlerts = ({ city, areas } = {}) => {
    const source = backendReady
      ? apiAlerts
      : cases
          .filter(
            (c) =>
              c.policeVerified === true && PUBLIC_ALERT_STATUSES.includes(c.status)
          )
          .map(toPublicAlertSummary);

    return source
      .filter((c) => {
        if (!city) return true;
        if (c.city !== city) return false;
        if (!areas || areas.length === 0) return true;
        return areas.includes(c.approximateArea);
      })
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  };

  const getCommunitySightings = (userId) => {
    if (!userId) return [];
    if (backendReady) return sightings;
    return sightings
      .filter((s) => s.reporterUserId === userId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  };

  const createSighting = async (actingUser, formData) => {
    if (!actingUser?.id) {
      return { ok: false, error: 'You must be signed in to submit a sighting.' };
    }
    if (actingUser.role === 'community' && actingUser.communityVerified === false) {
      return {
        ok: false,
        error:
          'Your community account is waiting for Administrator verification. You can view active missing-person alerts while your profile is under review.',
      };
    }

    if (backendReady) {
      const body = new FormData();
      body.append('caseId', formData.caseId);
      body.append('sightingDate', formData.sightingDate);
      body.append('sightingTime', formData.sightingTime);
      body.append('city', formData.city);
      body.append('approximateArea', formData.approximateArea);
      body.append('landmarkNote', formData.landmarkNote || '');
      body.append('observation', formData.observation);
      if (formData.photoFile) body.append('photo', formData.photoFile);

      const res = await apiRequest('/api/sightings', { method: 'POST', body });
      if (!res.ok) return { ok: false, error: res.error };
      setSightings((prev) => [res.data.sighting, ...prev]);
      refreshNotifications();
      return { ok: true, createdSighting: res.data.sighting };
    }

    const relatedCase = cases.find(
      (c) =>
        c.id === formData.caseId &&
        c.policeVerified === true &&
        PUBLIC_ALERT_STATUSES.includes(c.status)
    );
    if (!relatedCase) {
      return {
        ok: false,
        error: 'Please select a valid Police-verified missing-person alert.',
      };
    }

    const now = new Date().toISOString();
    let sightingId = `SGT-${Math.floor(310 + Math.random() * 680)}`;
    while (sightings.some((s) => s.id === sightingId)) {
      sightingId = `SGT-${Math.floor(310 + Math.random() * 680)}`;
    }

    const newSighting = {
      id: sightingId,
      caseId: relatedCase.id,
      casePersonName: relatedCase.personName,
      reporterUserId: actingUser.id,
      reporterName: actingUser.name,
      sightingDate: formData.sightingDate,
      sightingTime: formData.sightingTime,
      city: formData.city,
      approximateArea: formData.approximateArea,
      landmarkNote: formData.landmarkNote.trim(),
      observation: formData.observation.trim(),
      photoUrl: formData.photoUrl || '',
      status: 'Pending Review',
      reviewNote: '',
      createdAt: now,
      updatedAt: now,
    };

    const nextSightings = [newSighting, ...sightings];
    try {
      localStorage.setItem(SIGHTINGS_STORAGE_KEY, JSON.stringify(nextSightings));
      setSightings(nextSightings);
    } catch {
      return {
        ok: false,
        error:
          'Unable to save sighting locally (storage limit reached). Try removing or shrinking the photo.',
      };
    }

    saveNotifications([
      {
        id: `cnotif-${Date.now()}`,
        userId: actingUser.id,
        caseId: relatedCase.id,
        title: `Sighting ${sightingId} sent to review queue`,
        message: `Your sighting report for ${relatedCase.id} was saved privately for authorized moderation. Thank you for observing safely.`,
        read: false,
        createdAt: now,
      },
      ...notifications,
    ]);

    return { ok: true, createdSighting: newSighting };
  };

  /* -------------------- Admin Portal Methods -------------------- */

  const getAllCasesForAdmin = (actingUser) => {
    if (actingUser?.role !== 'admin') return [];
    return [...cases].sort(
      (a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt)
    );
  };

  const reviewCaseAsAdmin = async (
    actingAdmin,
    caseId,
    {
      status,
      flagged,
      moderatorNote,
      publishNotification,
      assignedPoliceId,
      assignedPoliceName,
    }
  ) => {
    if (actingAdmin?.role !== 'admin') {
      return { ok: false, error: 'Unauthorized: Admin privileges required.' };
    }
    if (!CASE_STATUSES.includes(status)) {
      return { ok: false, error: 'Invalid case status selected.' };
    }

    if (backendReady) {
      const res = await apiRequest(`/api/admin/cases/${caseId}/review`, {
        method: 'PATCH',
        body: JSON.stringify({ status, flagged, moderatorNote, publishNotification }),
      });
      if (!res.ok) return { ok: false, error: res.error };
      setCases((prev) => prev.map((c) => (c.id === caseId ? res.data.case : c)));
      refreshAdminAuditLogs();
      return { ok: true };
    }

    const existing = cases.find((c) => c.id === caseId);
    if (!existing) return { ok: false, error: 'Case not found.' };

    if (PUBLIC_ALERT_STATUSES.includes(status) && !existing.policeVerified) {
      return {
        ok: false,
        error:
          'This case must be forwarded to Police and verified by Police before publishing to Community alerts.',
      };
    }

    const now = new Date().toISOString();
    const trimmedNote = (moderatorNote || '').trim();

    const nextCases = cases.map((item) => {
      if (item.id !== caseId) return item;
      const nextUpdates = [...(item.approvedUpdates || [])];
      if (publishNotification && trimmedNote) {
        nextUpdates.unshift({
          id: `upd-${Date.now()}`,
          authorRole: 'Admin',
          message: trimmedNote,
          createdAt: now,
        });
      } else if (publishNotification && item.status !== status) {
        nextUpdates.unshift({
          id: `upd-${Date.now()}`,
          authorRole: 'Admin',
          message: `Case status updated to "${status}".`,
          createdAt: now,
        });
      }

      return {
        ...item,
        status,
        flagged: Boolean(flagged),
        assignedPoliceId: assignedPoliceId || '',
        assignedPoliceName: assignedPoliceName || '',
        updatedAt: now,
        approvedUpdates: nextUpdates,
      };
    });

    const saveResult = saveCases(nextCases);
    if (!saveResult.ok) return saveResult;

    if (publishNotification) {
      const isPersonFound = status === 'Resolved';
      saveNotifications([
        {
          id: `notif-${Date.now()}`,
          userId: existing.familyUserId,
          caseId,
          title: isPersonFound
            ? `Person Found — Case ${caseId} Resolved`
            : `Case ${caseId} updated to ${status}`,
          message:
            trimmedNote ||
            (isPersonFound
              ? `Good news: Case ${caseId} has been marked Resolved (person safely located).`
              : `Your case ${caseId} status is now "${status}".`),
          read: false,
          createdAt: now,
        },
        ...notifications,
      ]);
    }

    recordAuditLog({
      category: 'CASE_REVIEW',
      actor: actingAdmin,
      action: `CASE_UPDATED_TO_${status.toUpperCase().replace(/\s+/g, '_')}`,
      targetId: caseId,
      details: `${flagged ? '[FLAGGED] ' : ''}Status: ${existing.status} -> ${status}`,
    });

    return { ok: true };
  };

  const forwardCaseToPolice = async (
    actingAdmin,
    caseId,
    { assignedPoliceId, assignedPoliceName, moderatorNote }
  ) => {
    if (actingAdmin?.role !== 'admin') {
      return { ok: false, error: 'Unauthorized: Admin privileges required.' };
    }
    if (!assignedPoliceId) {
      return { ok: false, error: 'Please select a Police coordinator to forward this report.' };
    }

    if (backendReady) {
      const res = await apiRequest(`/api/admin/cases/${caseId}/forward`, {
        method: 'POST',
        body: JSON.stringify({ assignedPoliceId, moderatorNote }),
      });
      if (!res.ok) return { ok: false, error: res.error };
      setCases((prev) => prev.map((c) => (c.id === caseId ? res.data.case : c)));
      refreshAdminAuditLogs();
      return { ok: true };
    }

    const existing = cases.find((c) => c.id === caseId);
    if (!existing) return { ok: false, error: 'Case not found.' };

    const now = new Date().toISOString();
    const trimmedNote = (moderatorNote || '').trim();
    const updateMsg =
      trimmedNote ||
      `Admin checked report and FIR reference (${
        existing.privateInfo?.firReference || 'attached'
      }) and forwarded to ${assignedPoliceName} for police verification.`;

    const nextCases = cases.map((item) =>
      item.id === caseId
        ? {
            ...item,
            status: 'Under Review',
            forwardedToPolice: true,
            policeVerificationStatus: 'Pending Police Verification',
            assignedPoliceId,
            assignedPoliceName,
            updatedAt: now,
            approvedUpdates: [
              {
                id: `upd-${Date.now()}`,
                authorRole: 'Admin',
                message: updateMsg,
                createdAt: now,
              },
              ...(item.approvedUpdates || []),
            ],
          }
        : item
    );

    const saveResult = saveCases(nextCases);
    if (!saveResult.ok) return saveResult;

    saveNotifications([
      {
        id: `notif-${Date.now()}`,
        userId: existing.familyUserId,
        caseId,
        title: `Case ${caseId} forwarded to Police for verification`,
        message: updateMsg,
        read: false,
        createdAt: now,
      },
      ...notifications,
    ]);

    recordAuditLog({
      category: 'POLICE_COORDINATION',
      actor: actingAdmin,
      action: 'FORWARDED_TO_POLICE',
      targetId: caseId,
      details: `Admin checked FIR document/reference and forwarded case ${caseId} to ${assignedPoliceName}.`,
    });

    return { ok: true };
  };

  const resolveCorrectionRequest = async (actingAdmin, caseId, requestId, decision) => {
    if (actingAdmin?.role !== 'admin') {
      return { ok: false, error: 'Unauthorized: Admin privileges required.' };
    }

    if (backendReady) {
      const res = await apiRequest(`/api/admin/cases/${caseId}/requests/${requestId}`, {
        method: 'PATCH',
        body: JSON.stringify({ decision }),
      });
      if (!res.ok) return { ok: false, error: res.error };
      setCases((prev) => prev.map((c) => (c.id === caseId ? res.data.case : c)));
      refreshAdminAuditLogs();
      return { ok: true };
    }

    const targetCase = cases.find((c) => c.id === caseId);
    if (!targetCase) return { ok: false, error: 'Case not found.' };
    const targetReq = (targetCase.correctionRequests || []).find((r) => r.id === requestId);
    if (!targetReq) return { ok: false, error: 'Request not found.' };

    const now = new Date().toISOString();
    const shouldCloseForWithdrawal =
      decision === 'Approved' && targetReq.type === 'withdrawal';

    const nextCases = cases.map((item) => {
      if (item.id !== caseId) return item;
      return {
        ...item,
        status: shouldCloseForWithdrawal ? 'Closed' : item.status,
        updatedAt: now,
        correctionRequests: (item.correctionRequests || []).map((req) =>
          req.id === requestId ? { ...req, status: decision } : req
        ),
        approvedUpdates: [
          {
            id: `upd-${Date.now()}`,
            authorRole: 'Admin',
            message: shouldCloseForWithdrawal
              ? 'Family withdrawal request approved. Case closed and removed from public alerts.'
              : `Family ${targetReq.type} request marked "${decision}" by moderator.`,
            createdAt: now,
          },
          ...(item.approvedUpdates || []),
        ],
      };
    });

    const saveResult = saveCases(nextCases);
    if (!saveResult.ok) return saveResult;

    saveNotifications([
      {
        id: `notif-${Date.now()}`,
        userId: targetCase.familyUserId,
        caseId,
        title: `${targetReq.type === 'withdrawal' ? 'Withdrawal' : 'Correction'} request ${decision}`,
        message: shouldCloseForWithdrawal
          ? `Case ${caseId} was closed per your approved withdrawal request.`
          : `Your ${targetReq.type} request on case ${caseId} was marked ${decision}.`,
        read: false,
        createdAt: now,
      },
      ...notifications,
    ]);

    recordAuditLog({
      category: 'CASE_REVIEW',
      actor: actingAdmin,
      action: `REQUEST_${decision.toUpperCase()}`,
      targetId: caseId,
      details: `${targetReq.type} request (${requestId}) marked ${decision}.`,
    });

    return { ok: true };
  };

  const getAllSightingsForAdmin = (actingUser) => {
    if (actingUser?.role !== 'admin') return [];
    return [...sightings].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
  };

  const reviewSightingAsAdmin = async (
    actingAdmin,
    sightingId,
    { status, reviewNote, markCaseLeadReceived }
  ) => {
    if (actingAdmin?.role !== 'admin') {
      return { ok: false, error: 'Unauthorized: Admin privileges required.' };
    }

    if (backendReady) {
      const res = await apiRequest(`/api/admin/sightings/${sightingId}/review`, {
        method: 'PATCH',
        body: JSON.stringify({ status, reviewNote, markCaseLeadReceived }),
      });
      if (!res.ok) return { ok: false, error: res.error };
      setSightings((prev) =>
        prev.map((s) => (s.id === sightingId ? res.data.sighting : s))
      );
      refreshAdminAuditLogs();
      return { ok: true };
    }

    const target = sightings.find((s) => s.id === sightingId);
    if (!target) return { ok: false, error: 'Sighting record not found.' };

    const now = new Date().toISOString();
    const trimmedNote = (reviewNote || '').trim();

    const nextSightings = sightings.map((item) =>
      item.id === sightingId
        ? {
            ...item,
            status,
            reviewNote: trimmedNote || item.reviewNote,
            updatedAt: now,
          }
        : item
    );

    try {
      localStorage.setItem(SIGHTINGS_STORAGE_KEY, JSON.stringify(nextSightings));
      setSightings(nextSightings);
    } catch {
      return { ok: false, error: 'Could not update sighting.' };
    }

    if (markCaseLeadReceived) {
      saveCases(
        cases.map((c) =>
          c.id !== target.caseId
            ? c
            : {
                ...c,
                status: ['Resolved', 'Closed', 'Rejected'].includes(c.status)
                  ? c.status
                  : 'Lead Received',
                updatedAt: now,
              }
        )
      );
    }

    saveNotifications([
      {
        id: `cnotif-${Date.now()}`,
        userId: target.reporterUserId,
        caseId: target.caseId,
        title: `Sighting ${sightingId}: ${status}`,
        message:
          trimmedNote ||
          `Moderators updated your sighting report (${sightingId}) status to "${status}".`,
        read: false,
        createdAt: now,
      },
      ...notifications,
    ]);

    recordAuditLog({
      category: 'SIGHTING_REVIEW',
      actor: actingAdmin,
      action: `SIGHTING_${status.toUpperCase().replace(/\s+/g, '_')}`,
      targetId: sightingId,
      details: `Sighting for case ${target.caseId} set to "${status}".`,
    });

    return { ok: true };
  };

  const getAuditLogs = (actingUser) => {
    if (actingUser?.role !== 'admin') return [];
    return [...auditLogs].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
  };

  /* -------------------- Police Portal Methods (Simulated Demo) -------------------- */

  const getPoliceCases = (actingPolice) => {
    if (actingPolice?.role !== 'police') return [];
    return [...cases].sort(
      (a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt)
    );
  };

  const getPoliceCaseById = (actingPolice, caseId) => {
    if (actingPolice?.role !== 'police' || !caseId) return null;
    return cases.find((c) => c.id === caseId) || null;
  };

  const addInternalInvestigationNote = async (actingPolice, caseId, noteText) => {
    if (actingPolice?.role !== 'police') {
      return { ok: false, error: 'Unauthorized: Police coordinator role required.' };
    }
    const trimmed = (noteText || '').trim();
    if (trimmed.length < 5) {
      return { ok: false, error: 'Investigation note must be at least 5 characters.' };
    }

    if (backendReady) {
      const res = await apiRequest(`/api/police/cases/${caseId}/notes`, {
        method: 'POST',
        body: JSON.stringify({ text: trimmed }),
      });
      if (!res.ok) return { ok: false, error: res.error };
      setCases((prev) =>
        prev.map((item) =>
          item.id === caseId
            ? {
                ...item,
                internalNotes: [res.data.note, ...(item.internalNotes || [])],
              }
            : item
        )
      );
      return { ok: true };
    }

    const existing = cases.find((c) => c.id === caseId);
    if (!existing) return { ok: false, error: 'Case not found.' };

    const now = new Date().toISOString();
    const noteEntry = {
      id: `pnote-${Date.now()}`,
      authorName: actingPolice.name,
      text: trimmed,
      createdAt: now,
    };

    const saveResult = saveCases(
      cases.map((item) =>
        item.id === caseId
          ? {
              ...item,
              updatedAt: now,
              internalNotes: [noteEntry, ...(item.internalNotes || [])],
            }
          : item
      )
    );
    if (!saveResult.ok) return saveResult;

    recordAuditLog({
      category: 'POLICE_COORDINATION',
      actor: actingPolice,
      action: 'POLICE_INTERNAL_NOTE_ADDED',
      targetId: caseId,
      details: `Confidential investigation note added to case ${caseId}.`,
    });

    return { ok: true };
  };

  const updatePoliceCaseStatusAndUpdate = async (
    actingPolice,
    caseId,
    { status, familyUpdateMessage }
  ) => {
    if (actingPolice?.role !== 'police') {
      return { ok: false, error: 'Unauthorized: Police coordinator role required.' };
    }
    if (!CASE_STATUSES.includes(status)) {
      return { ok: false, error: 'Invalid status selected.' };
    }

    if (backendReady) {
      const res = await apiRequest(`/api/police/cases/${caseId}/updates`, {
        method: 'POST',
        body: JSON.stringify({ status, familyUpdateMessage }),
      });
      if (!res.ok) return { ok: false, error: res.error };
      setCases((prev) => prev.map((c) => (c.id === caseId ? res.data.case : c)));
      return { ok: true };
    }

    const existing = cases.find((c) => c.id === caseId);
    if (!existing) return { ok: false, error: 'Case not found.' };

    if (PUBLIC_ALERT_STATUSES.includes(status) && !existing.policeVerified) {
      return {
        ok: false,
        error:
          'This case must be forwarded to Police and verified by Police before publishing to Community alerts.',
      };
    }

    const now = new Date().toISOString();
    const trimmedUpdate = (familyUpdateMessage || '').trim();
    const isPersonFound = status === 'Resolved';
    const finalMessage =
      trimmedUpdate ||
      (isPersonFound
        ? `Good news: Case ${caseId} has been marked Resolved (person safely located).`
        : `Coordinator updated investigation status to "${status}".`);

    const saveResult = saveCases(
      cases.map((item) => {
        if (item.id !== caseId) return item;
        const nextApproved = [...(item.approvedUpdates || [])];
        if (trimmedUpdate || item.status !== status) {
          nextApproved.unshift({
            id: `upd-${Date.now()}`,
            authorRole: 'Police (Demo)',
            message: finalMessage,
            createdAt: now,
          });
        }
        return { ...item, status, updatedAt: now, approvedUpdates: nextApproved };
      })
    );
    if (!saveResult.ok) return saveResult;

    if (trimmedUpdate || existing.status !== status) {
      const newNotifs = [
        {
          id: `notif-${Date.now()}`,
          userId: existing.familyUserId,
          caseId,
          title: isPersonFound
            ? `Person Found — Case ${caseId} Resolved`
            : `Coordinator update on ${caseId}`,
          message: finalMessage,
          read: false,
          createdAt: now,
        },
      ];

      if (isPersonFound && existing.policeVerified) {
        let count = 0;
        Object.entries(alertPreferencesByUser).forEach(([communityUserId, pref]) => {
          if (
            pref?.city === existing.city &&
            Array.isArray(pref.areas) &&
            pref.areas.includes(existing.approximateArea)
          ) {
            count += 1;
            newNotifs.push({
              id: `cnotif-${Date.now()}-${count}`,
              userId: communityUserId,
              caseId,
              title: `Alert Resolved: ${existing.personName} (${caseId})`,
              message: `Case ${caseId} in ${existing.city} · ${existing.approximateArea} has been marked Resolved (person safely located).`,
              read: false,
              createdAt: now,
            });
          }
        });
      }

      saveNotifications([...newNotifs, ...notifications]);
    }

    recordAuditLog({
      category: 'POLICE_COORDINATION',
      actor: actingPolice,
      action: `POLICE_STATUS_${status.toUpperCase().replace(/\s+/g, '_')}`,
      targetId: caseId,
      details: `Police coordinator updated status (${existing.status} -> ${status}).`,
    });

    return { ok: true };
  };

  const getPoliceSightings = (actingPolice) => {
    if (actingPolice?.role !== 'police') return [];
    if (backendReady) return sightings;
    const assignedIds = new Set(
      cases.filter((c) => c.assignedPoliceId === actingPolice.id).map((c) => c.id)
    );
    return sightings
      .filter(
        (s) =>
          assignedIds.has(s.caseId) ||
          s.status === 'Escalated to Police' ||
          s.status === 'Reviewed'
      )
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  };

  const reviewSightingAsPolice = async (actingPolice, sightingId, { status, reviewNote }) => {
    if (actingPolice?.role !== 'police') {
      return { ok: false, error: 'Unauthorized: Police coordinator role required.' };
    }

    if (backendReady) {
      const res = await apiRequest(`/api/police/sightings/${sightingId}/review`, {
        method: 'PATCH',
        body: JSON.stringify({ status, reviewNote }),
      });
      if (!res.ok) return { ok: false, error: res.error };
      setSightings((prev) =>
        prev.map((s) => (s.id === sightingId ? res.data.sighting : s))
      );
      return { ok: true };
    }

    const target = sightings.find((s) => s.id === sightingId);
    if (!target) return { ok: false, error: 'Sighting record not found.' };

    const now = new Date().toISOString();
    const trimmedNote = (reviewNote || '').trim();
    const nextSightings = sightings.map((item) =>
      item.id === sightingId
        ? { ...item, status, reviewNote: trimmedNote || item.reviewNote, updatedAt: now }
        : item
    );

    try {
      localStorage.setItem(SIGHTINGS_STORAGE_KEY, JSON.stringify(nextSightings));
      setSightings(nextSightings);
    } catch {
      return { ok: false, error: 'Could not update sighting.' };
    }

    recordAuditLog({
      category: 'POLICE_COORDINATION',
      actor: actingPolice,
      action: `POLICE_SIGHTING_${status.toUpperCase().replace(/\s+/g, '_')}`,
      targetId: sightingId,
      details: `Police reviewed sighting ${sightingId} -> "${status}".`,
    });

    return { ok: true };
  };

  const verifyCaseAndPublishAlert = async (
    actingPolice,
    caseId,
    { decision, verificationNote, publishStatus = 'Active' }
  ) => {
    if (actingPolice?.role !== 'police') {
      return { ok: false, error: 'Unauthorized: Police coordinator role required.' };
    }

    if (backendReady) {
      const res = await apiRequest(`/api/police/cases/${caseId}/verify`, {
        method: 'POST',
        body: JSON.stringify({ decision, verificationNote, publishStatus }),
      });
      if (!res.ok) return { ok: false, error: res.error };
      setCases((prev) => prev.map((c) => (c.id === caseId ? res.data.case : c)));
      return { ok: true, notifiedCommunityCount: res.data.notifiedCommunityCount || 0 };
    }

    const existing = cases.find((c) => c.id === caseId);
    if (!existing) return { ok: false, error: 'Case not found.' };
    if (!existing.forwardedToPolice) {
      return {
        ok: false,
        error: 'This case must first be reviewed and forwarded by an Admin.',
      };
    }

    const now = new Date().toISOString();
    const trimmedNote = (verificationNote || '').trim();
    const isVerified = decision === 'verify';
    const nextStatus = isVerified ? publishStatus : 'Rejected';
    const nextVerificationStatus = isVerified ? 'Verified' : 'Verification Rejected';

    const familyMsg = isVerified
      ? trimmedNote ||
        `Police coordinator verified FIR details and published community alert for ${existing.city} · ${existing.approximateArea}.`
      : trimmedNote ||
        'Police verification could not confirm the submitted FIR details. Please contact support or update your report.';

    const saveResult = saveCases(
      cases.map((item) =>
        item.id === caseId
          ? {
              ...item,
              status: nextStatus,
              policeVerified: isVerified,
              policeVerificationStatus: nextVerificationStatus,
              assignedPoliceId: item.assignedPoliceId || actingPolice.id,
              assignedPoliceName: item.assignedPoliceName || actingPolice.name,
              updatedAt: now,
              approvedUpdates: [
                {
                  id: `upd-${Date.now()}`,
                  authorRole: 'Police (Demo)',
                  message: familyMsg,
                  createdAt: now,
                },
                ...(item.approvedUpdates || []),
              ],
            }
          : item
      )
    );
    if (!saveResult.ok) return saveResult;

    const newNotifications = [
      {
        id: `notif-${Date.now()}`,
        userId: existing.familyUserId,
        caseId,
        title: isVerified
          ? `FIR Verified & Alert Published (${caseId})`
          : `FIR Verification Rejected (${caseId})`,
        message: familyMsg,
        read: false,
        createdAt: now,
      },
    ];

    let notifiedCommunityCount = 0;
    if (isVerified) {
      Object.entries(alertPreferencesByUser).forEach(([communityUserId, pref]) => {
        if (
          pref?.city === existing.city &&
          Array.isArray(pref.areas) &&
          pref.areas.includes(existing.approximateArea)
        ) {
          notifiedCommunityCount += 1;
          newNotifications.push({
            id: `cnotif-${Date.now()}-${notifiedCommunityCount}`,
            userId: communityUserId,
            caseId,
            title: `New Verified Area Alert: ${existing.personName} (${caseId})`,
            message: `Police-verified missing-person alert in ${existing.city} · ${existing.approximateArea}. View Active Alerts for public details.`,
            read: false,
            createdAt: now,
          });
        }
      });
    }

    saveNotifications([...newNotifications, ...notifications]);

    recordAuditLog({
      category: 'POLICE_COORDINATION',
      actor: actingPolice,
      action: isVerified
        ? 'POLICE_VERIFIED_AND_PUBLISHED'
        : 'POLICE_VERIFICATION_REJECTED',
      targetId: caseId,
      details: isVerified
        ? `Police verified FIR for ${caseId}, set status to "${nextStatus}", and notified ${notifiedCommunityCount} matching community user(s).`
        : `Police rejected verification for ${caseId}. Note: ${familyMsg}`,
    });

    return { ok: true, notifiedCommunityCount };
  };

  return (
    <CasesContext.Provider
      value={{
        getFamilyCases,
        getFamilyCaseById,
        createFamilyCase,
        submitCaseCorrectionOrWithdrawal,
        getUserNotifications,
        markNotificationRead,
        getAlertPreferences,
        saveAlertPreferences,
        getPublicAlerts,
        getCommunitySightings,
        createSighting,
        getAllCasesForAdmin,
        reviewCaseAsAdmin,
        forwardCaseToPolice,
        resolveCorrectionRequest,
        getAllSightingsForAdmin,
        reviewSightingAsAdmin,
        getAuditLogs,
        recordAuditLog,
        getPoliceCases,
        getPoliceCaseById,
        addInternalInvestigationNote,
        updatePoliceCaseStatusAndUpdate,
        verifyCaseAndPublishAlert,
        getPoliceSightings,
        reviewSightingAsPolice,
      }}
    >
      {children}
    </CasesContext.Provider>
  );
}

export function useCases() {
  const context = useContext(CasesContext);
  if (!context) {
    throw new Error('useCases must be used inside a CasesProvider');
  }
  return context;
}
