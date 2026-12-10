import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, User, X } from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../context/AuthContext';
import { FAMILY_NAV_ITEMS } from '../pages/family/familyNav';
import { COMMUNITY_NAV_ITEMS } from '../pages/community/communityNav';
import { ADMIN_NAV_ITEMS } from '../pages/admin/adminNav';
import { POLICE_NAV_ITEMS } from '../pages/police/policeNav';

const PUBLIC_NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'How It Works', to: '/how-it-works' },
  { label: 'About', to: '/about' },
  { label: 'Safety', to: '/safety' },
];

const ROLE_NAV_MAP = {
  family: FAMILY_NAV_ITEMS,
  community: COMMUNITY_NAV_ITEMS,
  admin: ADMIN_NAV_ITEMS,
  police: POLICE_NAV_ITEMS,
};

/**
 * Responsive neo-brutalist navigation bar for TraceHope.
 * Shows public marketing navigation when signed out, and replaces it completely
 * with role-specific navigation + personal profile access after login.
 */
export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isAuthenticated, user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const closeMenu = () => setMobileMenuOpen(false);

  const handleLogout = () => {
    closeMenu();
    logout();
    navigate('/login');
  };

  const activeNavLinks =
    isAuthenticated && user
      ? ROLE_NAV_MAP[user.role] || []
      : PUBLIC_NAV_LINKS;

  const isLinkActive = (link) =>
    pathname === link.to ||
    (link.matchPrefix && pathname.startsWith(link.matchPrefix));

  const shortRoleLabel = user?.roleLabel?.split(' ')[0] || 'User';

  return (
    <header className="sticky top-0 z-40 w-full border-b-2 border-[#111111] bg-white">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Brand logo */}
        <Logo />

        {/* Center: Public links (logged out) OR Role-specific workspace links (logged in) */}
        <nav
          aria-label={isAuthenticated ? 'Role Navigation' : 'Primary Navigation'}
          className="hidden items-center gap-5 lg:gap-7 md:flex"
        >
          {activeNavLinks.map((link) => {
            const active = isLinkActive(link);
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`whitespace-nowrap text-sm transition-colors hover:text-[#2563EB] ${
                  active
                    ? 'font-bold text-[#2563EB] underline decoration-2 underline-offset-4'
                    : 'font-medium text-[#111111]'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Desktop action buttons */}
        <div className="hidden items-center gap-3 md:flex">
          {isAuthenticated && user ? (
            <>
              <Link
                to="/profile"
                className={`neo-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-semibold text-[#111111] ${
                  pathname === '/profile'
                    ? 'bg-[#FFD21F]'
                    : 'bg-[#E0EDFF] hover:bg-[#FFD21F]'
                }`}
              >
                <User className="h-4 w-4 shrink-0" />
                <span>My Profile ({shortRoleLabel})</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="neo-btn inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-white px-4 py-2 text-sm font-semibold text-[#111111] hover:bg-[#F5F7FA]"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="neo-btn rounded-lg bg-white px-4 py-2 text-sm font-semibold text-[#111111] hover:bg-[#F5F7FA]"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="neo-btn rounded-lg bg-[#4D91F7] px-4 py-2 text-sm font-semibold text-[#111111] hover:bg-[#66A3FA]"
              >
                Report Missing Person
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu toggle button */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="neo-btn inline-flex h-10 w-10 items-center justify-center rounded-lg bg-white text-[#111111] md:hidden"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile dropdown drawer */}
      {mobileMenuOpen && (
        <div className="border-t-2 border-[#111111] bg-white px-4 py-5 md:hidden">
          <nav
            aria-label={isAuthenticated ? 'Mobile Role Navigation' : 'Mobile Navigation'}
            className="flex flex-col gap-2"
          >
            {activeNavLinks.map((link) => {
              const active = isLinkActive(link);
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={closeMenu}
                  className={`rounded-lg px-3 py-2 text-base font-medium text-[#111111] ${
                    active ? 'bg-[#E0EDFF] font-bold text-[#2563EB]' : 'hover:bg-[#E0EDFF]'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-4 flex flex-col gap-3 border-t border-gray-200 pt-4">
            {isAuthenticated && user ? (
              <>
                <Link
                  to="/profile"
                  onClick={closeMenu}
                  className="neo-btn inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#E0EDFF] px-4 py-2.5 text-center text-sm font-semibold text-[#111111] hover:bg-[#FFD21F]"
                >
                  <User className="h-4 w-4" />
                  My Profile ({user.roleLabel})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="neo-btn w-full cursor-pointer rounded-lg bg-white px-4 py-2.5 text-center text-sm font-semibold text-[#111111] hover:bg-[#F5F7FA]"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={closeMenu}
                  className="neo-btn w-full rounded-lg bg-white px-4 py-2.5 text-center text-sm font-semibold text-[#111111] hover:bg-[#F5F7FA]"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={closeMenu}
                  className="neo-btn w-full rounded-lg bg-[#4D91F7] px-4 py-2.5 text-center text-sm font-semibold text-[#111111] hover:bg-[#66A3FA]"
                >
                  Report Missing Person
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
