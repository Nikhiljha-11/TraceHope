import { Link } from 'react-router-dom';
import { ShieldOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getDashboardPath } from '../data/demoUsers';

/**
 * Displayed when a signed-in user tries to access a portal reserved for another role.
 */
export default function UnauthorizedPage() {
  const { user, isAuthenticated } = useAuth();
  const homePath = isAuthenticated ? getDashboardPath(user.role) : '/';

  return (
    <div className="flex min-h-[calc(100vh-74px)] items-center justify-center bg-[#F5F7FA] px-4 py-12">
      <div className="neo-card w-full max-w-md rounded-2xl bg-white p-7 text-center sm:p-8">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[#111111] bg-[#FEE2E2]">
          <ShieldOff className="h-6 w-6 text-[#E5484D]" />
        </div>

        <h1 className="mt-4 font-display text-2xl font-extrabold text-[#111111]">
          Access Restricted
        </h1>

        <p className="mt-2.5 text-sm leading-relaxed text-[#374151]">
          {isAuthenticated
            ? `Your current account (${user.roleLabel}) does not have permission to view this portal.`
            : 'Please sign in with an authorized account to view this page.'}
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            to={homePath}
            className="neo-btn rounded-lg bg-[#4D91F7] px-5 py-2.5 text-sm font-semibold text-[#111111] hover:bg-[#66A3FA]"
          >
            {isAuthenticated ? 'Go to My Dashboard' : 'Back to Home'}
          </Link>
          <Link
            to="/"
            className="neo-btn rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#111111] hover:bg-[#F5F7FA]"
          >
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}
