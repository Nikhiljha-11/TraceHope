import { createContext, useContext, useEffect, useState } from 'react';
import { DEMO_USERS } from '../data/demoUsers';
import {
  apiRequest,
  checkBackendHealth,
  getAuthToken,
  setAuthToken,
} from '../services/api';

const SESSION_STORAGE_KEY = 'tracehope_session_user';
const REGISTERED_USERS_KEY = 'tracehope_registered_users';
const SUSPENDED_USERS_KEY = 'tracehope_suspended_users_v1';

const AuthContext = createContext(null);

function sanitizeUser(user) {
  const { password, ...safeUser } = user;
  return safeUser;
}

function readStoredSession() {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.id && parsed.role ? parsed : null;
  } catch {
    return null;
  }
}

function readRegisteredUsers() {
  try {
    const raw = localStorage.getItem(REGISTERED_USERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function readSuspendedUserIds() {
  try {
    const raw = localStorage.getItem(SUSPENDED_USERS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Provides authentication state and helpers across the application.
 * Automatically uses the Express + MySQL API when running, and falls back
 * seamlessly to local demo storage when the backend is not started yet.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredSession);
  const [backendReady, setBackendReady] = useState(false);
  const [apiAccounts, setApiAccounts] = useState([]);
  const [suspendedUserIds, setSuspendedUserIds] = useState(readSuspendedUserIds);

  const persistSession = (safeUser, token = null) => {
    setUser(safeUser);
    if (safeUser) {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(safeUser));
      if (token) setAuthToken(token);
    } else {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      setAuthToken(null);
    }
  };

  useEffect(() => {
    let cancelled = false;
    async function init() {
      const healthy = await checkBackendHealth();
      if (cancelled) return;
      setBackendReady(healthy);

      if (healthy && getAuthToken()) {
        const me = await apiRequest('/api/auth/me');
        if (!cancelled && me.ok && me.data?.user) {
          persistSession(me.data.user);
        } else if (!cancelled && !me.ok) {
          persistSession(null);
        }
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadAdminUsers() {
      if (!backendReady || user?.role !== 'admin') return;
      const res = await apiRequest('/api/admin/users');
      if (!cancelled && res.ok && Array.isArray(res.data?.users)) {
        setApiAccounts(
          res.data.users.map((u) => ({
            ...u,
            accountOrigin: u.email.endsWith('@tracehope.demo') ? 'Demo' : 'Registered',
          }))
        );
      }
    }
    loadAdminUsers();
    return () => {
      cancelled = true;
    };
  }, [backendReady, user?.id, user?.role]);

  const login = async ({ email, password }) => {
    if (backendReady) {
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) return { ok: false, error: res.error };
      persistSession(res.data.user, res.data.token);
      return { ok: true, user: res.data.user };
    }

    const normalizedEmail = email.trim().toLowerCase();
    const allUsers = [...DEMO_USERS, ...readRegisteredUsers()];
    const matched = allUsers.find(
      (account) =>
        account.email.toLowerCase() === normalizedEmail &&
        account.password === password
    );

    if (!matched) {
      return {
        ok: false,
        error: 'Invalid email or password. Please check your credentials and try again.',
      };
    }

    if (suspendedUserIds.includes(matched.id)) {
      return {
        ok: false,
        error: 'This account is currently suspended by a platform administrator.',
      };
    }

    const safeUser = sanitizeUser(matched);
    persistSession(safeUser);
    return { ok: true, user: safeUser };
  };

  const loginWithDemo = async (demoUserId) => {
    const matched = DEMO_USERS.find((account) => account.id === demoUserId);
    if (!matched) {
      return { ok: false, error: 'Demo account not found.' };
    }

    if (backendReady) {
      return login({ email: matched.email, password: matched.password });
    }

    if (suspendedUserIds.includes(matched.id)) {
      return {
        ok: false,
        error: 'This demo account is currently suspended. Re-activate it in Admin Users.',
      };
    }

    const safeUser = sanitizeUser(matched);
    persistSession(safeUser);
    return { ok: true, user: safeUser };
  };

  const refreshCurrentUser = async () => {
    if (backendReady && getAuthToken()) {
      const me = await apiRequest('/api/auth/me');
      if (me.ok && me.data?.user) {
        persistSession(me.data.user);
        return me.data.user;
      }
      return null;
    }

    if (user?.id) {
      const regMatch = readRegisteredUsers().find((u) => u.id === user.id);
      if (regMatch) {
        const safeUser = sanitizeUser(regMatch);
        persistSession(safeUser);
        return safeUser;
      }
    }
    return user;
  };

  const register = async ({
    name,
    email,
    password,
    role,
    communityProfile = null,
    familyProfile = null,
  }) => {
    if (role !== 'family' && role !== 'community') {
      return {
        ok: false,
        error: 'Only Family and Community accounts can be registered publicly.',
      };
    }

    if (backendReady) {
      const res = await apiRequest('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name,
          email,
          password,
          role,
          ...(communityProfile ? { communityProfile } : {}),
          ...(familyProfile ? { familyProfile } : {}),
        }),
      });
      if (!res.ok) return { ok: false, error: res.error };
      persistSession(res.data.user, res.data.token);
      return { ok: true, user: res.data.user };
    }

    const normalizedEmail = email.trim().toLowerCase();
    const registeredUsers = readRegisteredUsers();
    const allUsers = [...DEMO_USERS, ...registeredUsers];

    if (allUsers.some((account) => account.email.toLowerCase() === normalizedEmail)) {
      return {
        ok: false,
        error: 'An account with this email already exists. Please sign in instead.',
      };
    }

    const newUser = {
      id: `user-${Date.now()}`,
      name: name.trim(),
      email: normalizedEmail,
      password,
      role,
      roleLabel: role === 'family' ? 'Family Member' : 'Community Member',
      communityVerified: role !== 'community',
      verificationStatus:
        role === 'community' ? 'Pending Verification' : 'Verified',
      ...(communityProfile ? { communityProfile } : {}),
      ...(familyProfile ? { familyProfile } : {}),
    };

    localStorage.setItem(
      REGISTERED_USERS_KEY,
      JSON.stringify([...registeredUsers, newUser])
    );

    const safeUser = sanitizeUser(newUser);
    persistSession(safeUser);
    return { ok: true, user: safeUser };
  };

  const logout = () => {
    persistSession(null);
  };

  const getAllAccounts = () => {
    if (backendReady && apiAccounts.length > 0) {
      return apiAccounts;
    }
    const demoMarked = DEMO_USERS.map((u) => ({
      ...sanitizeUser(u),
      communityVerified: true,
      verificationStatus: 'Verified',
      accountOrigin: 'Demo',
      status: suspendedUserIds.includes(u.id) ? 'Suspended' : 'Active',
    }));
    const regMarked = readRegisteredUsers().map((u) => ({
      ...sanitizeUser(u),
      communityVerified: u.communityVerified !== undefined ? u.communityVerified : true,
      verificationStatus: u.verificationStatus || 'Verified',
      accountOrigin: 'Registered',
      status: suspendedUserIds.includes(u.id) ? 'Suspended' : 'Active',
    }));
    return [...demoMarked, ...regMarked];
  };

  const getPoliceAccounts = () => {
    if (backendReady && apiAccounts.length > 0) {
      return apiAccounts.filter((u) => u.role === 'police');
    }
    return DEMO_USERS.filter((u) => u.role === 'police').map(sanitizeUser);
  };

  const toggleUserSuspension = async (targetUserId, actingAdmin) => {
    if (actingAdmin?.role !== 'admin') {
      return { ok: false, error: 'Only administrators can modify user status.' };
    }
    if (targetUserId === actingAdmin.id) {
      return { ok: false, error: 'You cannot suspend your own active admin account.' };
    }

    if (backendReady) {
      const res = await apiRequest(`/api/admin/users/${targetUserId}/status`, {
        method: 'PATCH',
      });
      if (!res.ok) return { ok: false, error: res.error };
      setApiAccounts((prev) =>
        prev.map((acc) =>
          acc.id === targetUserId ? { ...acc, status: res.data.user.status } : acc
        )
      );
      return { ok: true, newStatus: res.data.user.status };
    }

    const isCurrentlySuspended = suspendedUserIds.includes(targetUserId);
    const nextSuspended = isCurrentlySuspended
      ? suspendedUserIds.filter((id) => id !== targetUserId)
      : [...suspendedUserIds, targetUserId];

    try {
      localStorage.setItem(SUSPENDED_USERS_KEY, JSON.stringify(nextSuspended));
      setSuspendedUserIds(nextSuspended);
      return {
        ok: true,
        newStatus: isCurrentlySuspended ? 'Active' : 'Suspended',
      };
    } catch {
      return { ok: false, error: 'Could not update user status.' };
    }
  };

  const verifyCommunityMember = async (targetUserId, decision, actingAdmin) => {
    if (actingAdmin?.role !== 'admin') {
      return { ok: false, error: 'Only administrators can verify community members.' };
    }
    if (decision !== 'approve' && decision !== 'reject') {
      return { ok: false, error: 'Invalid verification decision.' };
    }

    if (backendReady) {
      const res = await apiRequest(`/api/admin/users/${targetUserId}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ decision }),
      });
      if (!res.ok) return { ok: false, error: res.error };
      setApiAccounts((prev) =>
        prev.map((acc) =>
          acc.id === targetUserId
            ? {
                ...acc,
                communityVerified: res.data.user.communityVerified,
                verificationStatus: res.data.user.verificationStatus,
              }
            : acc
        )
      );
      return { ok: true, user: res.data.user };
    }

    const approved = decision === 'approve';
    const nextReg = readRegisteredUsers().map((acc) =>
      acc.id === targetUserId
        ? {
            ...acc,
            communityVerified: approved,
            verificationStatus: approved ? 'Verified' : 'Rejected',
          }
        : acc
    );
    try {
      localStorage.setItem(REGISTERED_USERS_KEY, JSON.stringify(nextReg));
      return {
        ok: true,
        user: nextReg.find((acc) => acc.id === targetUserId) || null,
      };
    } catch {
      return { ok: false, error: 'Could not update verification status.' };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        backendReady,
        login,
        loginWithDemo,
        register,
        logout,
        refreshCurrentUser,
        getAllAccounts,
        getPoliceAccounts,
        toggleUserSuspension,
        verifyCommunityMember,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
}
