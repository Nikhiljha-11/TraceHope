import { Link } from 'react-router-dom';
import Logo from './Logo';

/**
 * Footer (Landing Page Section 8)
 * Includes TraceHope logo, essential navigation/policy links, and copyright line.
 */
export default function Footer() {
  return (
    <footer className="bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand summary */}
          <div className="md:col-span-5">
            <Logo />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#374151]">
              Every lead matters. Every person matters. A community-powered missing-person
              reporting and sighting coordination platform built with privacy and safety first.
            </p>
          </div>

          {/* Platform links */}
          <div className="md:col-span-3">
            <h3 className="font-display text-sm font-extrabold uppercase tracking-wider text-[#111111]">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm font-medium text-[#374151]">
              <li>
                <Link to="/about" className="transition-colors hover:text-[#2563EB]">
                  About TraceHope
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="transition-colors hover:text-[#2563EB]">
                  How It Works
                </Link>
              </li>
              <li>
                <Link to="/safety" className="transition-colors hover:text-[#2563EB]">
                  Safety Guidelines
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal & Contact links */}
          <div className="md:col-span-4">
            <h3 className="font-display text-sm font-extrabold uppercase tracking-wider text-[#111111]">
              Trust &amp; Support
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm font-medium text-[#374151]">
              <li>
                <Link to="/safety" className="transition-colors hover:text-[#2563EB]">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/safety" className="transition-colors hover:text-[#2563EB]">
                  Terms of Use
                </Link>
              </li>
              <li>
                <Link to="/contact" className="transition-colors hover:text-[#2563EB]">
                  Contact
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom copyright bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t-2 border-[#111111] pt-6 text-xs font-medium text-[#4B5563] sm:flex-row">
          <p>&copy; {new Date().getFullYear()} TraceHope. All rights reserved.</p>
          <p>Prototype MVP · Does not replace official police or emergency services.</p>
        </div>
      </div>
    </footer>
  );
}
