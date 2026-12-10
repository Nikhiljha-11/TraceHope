import { useAuth } from '../context/AuthContext';

/**
 * Clean, calm, accessible wrapper shared by authenticated role portals.
 * Prioritizes readability and privacy over decorative elements.
 * Top role navigation now lives directly in Navbar.
 */
export default function PortalLayout({
  portalTitle,
  subtitle,
  actionButton,
  children,
}) {
  const { user } = useAuth();

  return (
    <div className="min-h-[calc(100vh-74px)] bg-[#F5F7FA] pb-14">
      {/* Calm Portal Sub-Header */}
      <div className="border-b-2 border-[#111111] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md border border-[#111111] bg-[#E0EDFF] px-2.5 py-0.5 text-xs font-bold text-[#111111]">
                  {user?.roleLabel}
                </span>
                <span className="text-xs font-medium text-[#4B5563]">
                  Signed in as {user?.name}
                </span>
              </div>
              <h1 className="mt-2 font-display text-2xl font-extrabold text-[#111111] sm:text-3xl">
                {portalTitle}
              </h1>
              {subtitle && (
                <p className="mt-1 text-sm text-[#4B5563]">{subtitle}</p>
              )}
            </div>

            {actionButton && <div className="shrink-0">{actionButton}</div>}
          </div>
        </div>
      </div>

      {/* Main Portal Content */}
      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">{children}</div>
    </div>
  );
}
