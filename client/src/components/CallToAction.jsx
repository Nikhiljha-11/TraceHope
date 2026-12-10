import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getDashboardPath } from '../data/demoUsers';

/**
 * CallToAction (Landing Page Section 7)
 * Invites families and community members to join the platform or learn how it works.
 */
export default function CallToAction() {
  const { isAuthenticated, user } = useAuth();
  const joinPath = isAuthenticated && user ? getDashboardPath(user.role) : '/register';

  return (
    <section className="hero-grid-bg border-b-2 border-[#111111] py-16 sm:py-24">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="neo-card relative overflow-hidden rounded-2xl bg-[#E0EDFF] px-6 py-12 text-center sm:px-12 sm:py-16">
          <span className="inline-block rounded-lg border-2 border-[#111111] bg-[#FFD21F] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#111111] shadow-[2px_2px_0px_#111111]">
            Community Network
          </span>

          <h2 className="mx-auto mt-5 max-w-2xl font-display text-3xl font-extrabold tracking-tight text-[#111111] sm:text-4xl">
            Together, Every Lead Can Make a Difference.
          </h2>

          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#111111]/85 sm:text-lg">
            Help create a trusted connection between families and communities.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              to={joinPath}
              className="neo-btn w-full rounded-lg bg-[#4D91F7] px-7 py-3.5 text-center text-base font-semibold text-[#111111] hover:bg-[#66A3FA] sm:w-auto"
            >
              Join the Community
            </Link>

            <Link
              to="/how-it-works"
              className="neo-btn w-full rounded-lg bg-white px-7 py-3.5 text-center text-base font-semibold text-[#111111] hover:bg-[#F5F7FA] sm:w-auto"
            >
              Learn How It Works
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
