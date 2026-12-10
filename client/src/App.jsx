import { Suspense, lazy, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import HowItWorks from './components/HowItWorks';
import Features from './components/Features';
import SafetyTrust from './components/SafetyTrust';
import CallToAction from './components/CallToAction';
import LandingPage from './pages/LandingPage';

const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const UnauthorizedPage = lazy(() => import('./pages/UnauthorizedPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));

const FamilyDashboardPage = lazy(() => import('./pages/family/FamilyDashboardPage'));
const ReportMissingPage = lazy(() => import('./pages/family/ReportMissingPage'));
const FamilyCasesPage = lazy(() => import('./pages/family/FamilyCasesPage'));
const FamilyCaseDetailPage = lazy(() => import('./pages/family/FamilyCaseDetailPage'));

const CommunityDashboardPage = lazy(() =>
  import('./pages/community/CommunityDashboardPage')
);
const CommunityAlertsPage = lazy(() => import('./pages/community/CommunityAlertsPage'));
const ReportSightingPage = lazy(() => import('./pages/community/ReportSightingPage'));
const CommunityMyReportsPage = lazy(() =>
  import('./pages/community/CommunityMyReportsPage')
);
const AlertPreferencesPage = lazy(() => import('./pages/community/AlertPreferencesPage'));

const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const AdminCasesPage = lazy(() => import('./pages/admin/AdminCasesPage'));
const AdminSightingsPage = lazy(() => import('./pages/admin/AdminSightingsPage'));
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage'));
const AdminAuditLogsPage = lazy(() => import('./pages/admin/AdminAuditLogsPage'));

const PoliceDashboardPage = lazy(() => import('./pages/police/PoliceDashboardPage'));
const PoliceCasesPage = lazy(() => import('./pages/police/PoliceCasesPage'));
const PoliceSightingsPage = lazy(() => import('./pages/police/PoliceSightingsPage'));
const PoliceCaseDetailPage = lazy(() => import('./pages/police/PoliceCaseDetailPage'));

function PageLoader() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center bg-[#F5F7FA] px-4">
      <div className="rounded-xl border-2 border-[#111111] bg-white px-5 py-3 text-sm font-bold text-[#111111] shadow-[3px_3px_0px_#111111]">
        Loading page...
      </div>
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

/**
 * Root router for TraceHope (Phase 3).
 * Configures all public routes and role-protected portal routes.
 */
export default function App() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#111111]">
      <ScrollToTop />
      <Navbar />

      <main className="flex-1">
        <Suspense fallback={<PageLoader />}>
          <Routes>
          {/* Public Pages */}
          <Route path="/" element={<LandingPage />} />
          <Route
            path="/how-it-works"
            element={
              <>
                <HowItWorks />
                <CallToAction />
              </>
            }
          />
          <Route
            path="/about"
            element={
              <>
                <Features />
                <CallToAction />
              </>
            }
          />
          <Route
            path="/safety"
            element={
              <>
                <SafetyTrust />
                <CallToAction />
              </>
            }
          />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />

          {/* Personal Profile Page (All Authenticated Roles) */}
          <Route
            path="/profile"
            element={
              <ProtectedRoute
                allowedRoles={['family', 'community', 'admin', 'police']}
              >
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          {/* Family Protected Routes (Phase 4) */}
          <Route
            path="/family/dashboard"
            element={
              <ProtectedRoute allowedRoles={['family']}>
                <FamilyDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/family/report-missing"
            element={
              <ProtectedRoute allowedRoles={['family']}>
                <ReportMissingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/family/cases"
            element={
              <ProtectedRoute allowedRoles={['family']}>
                <FamilyCasesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/family/cases/:id"
            element={
              <ProtectedRoute allowedRoles={['family']}>
                <FamilyCaseDetailPage />
              </ProtectedRoute>
            }
          />

          {/* Community Protected Routes (Phase 5) */}
          <Route
            path="/community/dashboard"
            element={
              <ProtectedRoute allowedRoles={['community']}>
                <CommunityDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/community/alerts"
            element={
              <ProtectedRoute allowedRoles={['community']}>
                <CommunityAlertsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/community/report-sighting"
            element={
              <ProtectedRoute allowedRoles={['community']}>
                <ReportSightingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/community/my-reports"
            element={
              <ProtectedRoute allowedRoles={['community']}>
                <CommunityMyReportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/community/preferences"
            element={
              <ProtectedRoute allowedRoles={['community']}>
                <AlertPreferencesPage />
              </ProtectedRoute>
            }
          />

          {/* Admin Protected Routes (Phase 6) */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/cases"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminCasesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/sightings"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminSightingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminUsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/audit-logs"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminAuditLogsPage />
              </ProtectedRoute>
            }
          />

          {/* Police Protected Routes (Phase 7) */}
          <Route
            path="/police/dashboard"
            element={
              <ProtectedRoute allowedRoles={['police']}>
                <PoliceDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/police/cases"
            element={
              <ProtectedRoute allowedRoles={['police']}>
                <PoliceCasesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/police/sightings"
            element={
              <ProtectedRoute allowedRoles={['police']}>
                <PoliceSightingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/police/cases/:id"
            element={
              <ProtectedRoute allowedRoles={['police']}>
                <PoliceCaseDetailPage />
              </ProtectedRoute>
            }
          />

          {/* Fallback route */}
          <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>

      <Footer />
    </div>
  );
}
