import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DEMO_USERS, getDashboardPath } from '../data/demoUsers';

/**
 * Clean, accessible Sign In page with simulated demo role quick-login buttons
 * for Phase 3 testing across all four user roles.
 */
export default function LoginPage() {
  const { isAuthenticated, user, login, loginWithDemo } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated && user) {
    return <Navigate to={getDashboardPath(user.role)} replace />;
  }

  const redirectAfterLogin = (loggedInUser) => {
    const fromLocation = location.state?.from;
    const requestedPath = fromLocation?.pathname;
    if (requestedPath && requestedPath.startsWith(`/${loggedInUser.role}`)) {
      navigate(`${requestedPath}${fromLocation?.search || ''}`, { replace: true });
      return;
    }
    navigate(getDashboardPath(loggedInUser.role), { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    const result = await login({ email, password });
    if (!result.ok) {
      setError(result.error);
      return;
    }

    redirectAfterLogin(result.user);
  };

  const handleDemoLogin = async (demoUserId) => {
    setError('');
    const result = await loginWithDemo(demoUserId);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    redirectAfterLogin(result.user);
  };

  return (
    <div className="min-h-[calc(100vh-74px)] bg-[#F5F7FA] px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left: Sign In Form */}
        <section className="neo-card rounded-2xl bg-white p-6 sm:p-8 lg:col-span-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#111111] bg-[#E0EDFF]">
              <KeyRound className="h-5 w-5 text-[#2563EB]" />
            </span>
            <div>
              <h1 className="font-display text-2xl font-extrabold text-[#111111]">
                Sign in to TraceHope
              </h1>
              <p className="text-xs text-[#4B5563]">
                Access your authorized dashboard
              </p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-xl border-2 border-[#111111] bg-[#FEE2E2] p-3.5 text-sm font-medium text-[#111111]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E5484D]" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label
                htmlFor="login-email"
                className="block text-sm font-semibold text-[#111111]"
              >
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-lg border-2 border-[#111111] bg-white px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                required
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-semibold text-[#111111]"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-lg border-2 border-[#111111] bg-white py-2.5 pl-3.5 pr-11 text-sm text-[#111111] focus:border-[#2563EB] focus:outline-none"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-[#4B5563] hover:text-[#111111]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="neo-btn mt-2 w-full cursor-pointer rounded-lg bg-[#4D91F7] px-5 py-3 text-sm font-semibold text-[#111111] hover:bg-[#66A3FA]"
            >
              Sign In
            </button>
          </form>

          <p className="mt-6 border-t border-gray-200 pt-5 text-center text-sm text-[#374151]">
            Need a Family or Community account?{' '}
            <Link
              to="/register"
              className="font-semibold text-[#2563EB] underline-offset-2 hover:underline"
            >
              Create an account
            </Link>
          </p>
        </section>

        {/* Right: Simulated Demo Accounts for Phase 3 Role Testing */}
        <section className="neo-card rounded-2xl bg-white p-6 sm:p-8 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-extrabold text-[#111111]">
              Simulated Demo Accounts
            </h2>
            <span className="rounded-md border border-[#111111] bg-[#FFD21F] px-2.5 py-0.5 text-xs font-bold text-[#111111]">
              Dev Preview
            </span>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-[#4B5563] sm:text-sm">
            Use any simulated test account below to inspect role-based route protection.
            Simulated Police and Admin accounts use fictional data only and do not connect
            to real police systems.
          </p>

          <div className="mt-5 space-y-3">
            {DEMO_USERS.map((demo) => (
              <div
                key={demo.id}
                className="flex flex-col justify-between gap-3 rounded-xl border-2 border-[#111111] bg-[#F5F7FA] p-3.5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm font-extrabold text-[#111111]">
                      {demo.roleLabel}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-[#2563EB]">
                    {demo.email}
                  </p>
                  <p className="mt-0.5 text-xs text-[#4B5563]">{demo.badgeNote}</p>
                </div>

                <button
                  type="button"
                  onClick={() => handleDemoLogin(demo.id)}
                  className="neo-btn shrink-0 cursor-pointer rounded-lg bg-white px-3.5 py-2 text-xs font-bold text-[#111111] hover:bg-[#E0EDFF]"
                >
                  Use Demo
                </button>
              </div>
            ))}
          </div>

          <div className="mt-5 flex items-start gap-2 rounded-xl border border-[#111111] bg-[#E0EDFF] p-3 text-xs text-[#111111]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
            <span>
              Demo password for manual sign-in: <code className="font-bold">DemoPassword123!</code>
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
