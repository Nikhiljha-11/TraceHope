import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getDashboardPath } from '../data/demoUsers';
import demoProfileImg from '../assets/demo-profile.jpg';

/**
 * TraceHope Hero Section (Phase 1 + Fictional Demo Portrait Card)
 * Features a subtle square grid background, bold neo-brutalist headline with yellow
 * highlighted phrase, mission copy, primary & secondary CTAs, decorative geometric
 * accents, and a fictional demo profile card on the right (below text on mobile).
 */
export default function Hero() {
  const { isAuthenticated, user } = useAuth();

  const reportPath =
    isAuthenticated && user?.role === 'family'
      ? '/family/report-missing'
      : isAuthenticated
      ? getDashboardPath(user.role)
      : '/register';

  const alertsPath = !isAuthenticated
    ? '/login'
    : user?.role === 'community'
    ? '/community/alerts'
    : user?.role === 'family'
    ? '/family/cases'
    : user?.role === 'admin'
    ? '/admin/cases'
    : '/police/cases';

  return (
    <section
      id="home"
      className="hero-grid-bg relative overflow-hidden"
    >
      {/* Decorative Top-Left Yellow Starburst */}
      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="pointer-events-none absolute -left-4 top-4 h-16 w-16 sm:left-4 sm:top-12 sm:h-24 sm:w-24 lg:left-8 lg:h-28 lg:w-28"
      >
        <path
          d="M60 4 L69 27 L91 12 L86 36 L112 34 L94 53 L116 67 L91 73 L103 97 L78 89 L75 115 L60 95 L45 115 L42 89 L17 97 L29 73 L4 67 L26 53 L8 34 L34 36 L29 12 L51 27 Z"
          fill="#FFD21F"
          stroke="#111111"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      </svg>

      {/* Decorative Top-Right Light-Blue Geometric Diamond Accent */}
      <svg
        aria-hidden="true"
        viewBox="0 0 80 80"
        className="pointer-events-none hidden sm:block absolute right-10 top-10 h-12 w-12 lg:right-20 lg:top-12"
      >
        <rect
          x="18"
          y="18"
          width="44"
          height="44"
          rx="8"
          transform="rotate(18 40 40)"
          fill="#E0EDFF"
          stroke="#111111"
          strokeWidth="2.5"
        />
        <circle cx="40" cy="40" r="8" fill="#4D91F7" stroke="#111111" strokeWidth="2" />
      </svg>

      {/* Decorative Right-Side Blue Abstract Beacon / Clover Shape */}
      <svg
        aria-hidden="true"
        viewBox="0 0 130 130"
        className="pointer-events-none absolute -right-4 bottom-4 h-16 w-16 sm:-right-4 sm:bottom-12 sm:h-24 sm:w-24 lg:right-6 lg:h-28 lg:w-28"
      >
        <path
          d="M65 14 C86 14 96 31 86 47 C104 42 118 57 111 76 C105 94 84 96 74 83 C79 102 64 118 45 113 C27 108 24 88 37 77 C18 81 8 65 15 47 C22 29 44 30 53 43 C48 25 54 14 65 14 Z"
          fill="#4D91F7"
          stroke="#111111"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <circle cx="63" cy="64" r="10" fill="#FFD21F" stroke="#111111" strokeWidth="2.5" />
      </svg>

      {/* Decorative Bottom-Left Blue & Yellow Geometric Badge */}
      <svg
        aria-hidden="true"
        viewBox="0 0 90 90"
        className="pointer-events-none hidden md:block absolute left-10 bottom-10 h-14 w-14 lg:left-20 lg:bottom-12"
      >
        <circle cx="45" cy="45" r="26" fill="#E0EDFF" stroke="#111111" strokeWidth="2.5" />
        <path
          d="M45 27 L50 40 L63 45 L50 50 L45 63 L40 50 L27 45 L40 40 Z"
          fill="#FFD21F"
          stroke="#111111"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>

      {/* Responsive 2-Column Hero Layout: Text Left, Fictional Demo Portrait Right */}
      <div className="relative z-10 mx-auto max-w-7xl px-4 pb-12 pt-16 sm:px-6 sm:pb-16 sm:pt-20 lg:px-8 lg:pb-20 lg:pt-24">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-10">
          {/* Left: Heading, Description, and Action Buttons */}
          <div className="text-center lg:col-span-7 lg:text-left">
            <h1 className="font-display text-3xl font-extrabold leading-[1.15] tracking-tight text-[#111111] sm:text-5xl lg:text-[2.75rem] xl:text-[3.35rem]">
              <span className="block">Every Lead Matters.</span>
              <span className="mt-3 block">
                <span className="neo-highlight sm:whitespace-nowrap">
                  Every Person Matters.
                </span>
              </span>
            </h1>

            <p className="mx-auto mt-7 max-w-2xl text-base leading-relaxed text-[#374151] sm:mt-8 sm:text-lg md:text-xl lg:mx-0">
              Connecting families, communities and authorized responders through a trusted
              missing-person reporting and sighting coordination platform.
            </p>

            {/* Primary & Secondary Call-To-Action Buttons */}
            <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:mt-10 sm:flex-row lg:justify-start">
              <Link
                to={reportPath}
                className="neo-btn w-full rounded-lg bg-[#4D91F7] px-7 py-3.5 text-center text-base font-semibold text-[#111111] hover:bg-[#66A3FA] sm:w-auto"
              >
                Report Missing Person
              </Link>

              <Link
                to={alertsPath}
                className="neo-btn w-full rounded-lg bg-white px-7 py-3.5 text-center text-base font-semibold text-[#111111] hover:bg-[#F5F7FA] sm:w-auto"
              >
                View Active Alerts
              </Link>
            </div>
          </div>

          {/* Right: Fictional Portrait Card with Footer MISSING Banner */}
          <div className="flex justify-center lg:col-span-5 lg:justify-end">
            <figure className="w-full max-w-xs rounded-2xl border-2 border-[#111111] bg-white p-3.5 shadow-[6px_6px_0px_#111111] sm:max-w-sm sm:p-4">
              <div className="relative overflow-hidden rounded-xl border-2 border-[#111111] bg-[#E0EDFF]">
                <img
                  src={demoProfileImg}
                  alt="Fictional illustrated demo profile portrait"
                  className="aspect-square w-full object-cover object-top"
                />

                {/* MISSING Banner in the Footer of the Portrait Image (Face Unobstructed) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 border-t-2 border-[#111111] bg-[#E5484D] px-4 py-1.5 text-center"
                >
                  <span className="font-display text-lg font-extrabold tracking-[0.26em] text-white sm:text-xl">
                    MISSING
                  </span>
                </div>
              </div>

              <figcaption className="mt-3 flex items-center justify-between gap-2">
                <span className="inline-block rounded-md border-2 border-[#111111] bg-[#FFD21F] px-2.5 py-0.5 text-xs font-extrabold tracking-wider text-[#111111]">
                  DEMO PROFILE
                </span>
                <span className="text-xs font-semibold text-[#4B5563]">
                  Fictional illustration
                </span>
              </figcaption>
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
}
