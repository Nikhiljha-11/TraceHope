import { AlertTriangle, CheckCircle2, Lock, ShieldAlert } from 'lucide-react';

const SAFETY_GUARANTEES = [
  {
    title: 'Reports are reviewed before publication.',
    detail:
      'Every submitted missing-person report enters an authorized moderation queue before any public alert is published.',
  },
  {
    title: 'Sensitive information is not publicly displayed.',
    detail:
      'Family phone numbers, home addresses, identity records, FIR uploads, and exact sensitive locations remain strictly private.',
  },
  {
    title: 'Sightings are reviewed by authorized personnel.',
    detail:
      'Community sighting submissions are saved privately and inspected by administrators and authorized police personnel—never auto-published.',
  },
  {
    title: 'The platform does not replace official police reporting.',
    detail:
      'Families should always contact official law enforcement and emergency services immediately when someone goes missing.',
  },
  {
    title: 'Never confront or follow a person based on an alert.',
    detail:
      'Community members must only observe safely from a distance and submit information through official channels—never approach or detain anyone.',
  },
];

/**
 * SafetyTrust (Landing Page Section 6)
 * Highlights verification safeguards, privacy protection, and responsible community conduct.
 */
export default function SafetyTrust() {
  return (
    <section
      id="safety"
      className="border-b-2 border-[#111111] bg-white py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left column: overview & critical safety notice */}
          <div className="lg:col-span-5">
            <span className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#111111] bg-[#FFD21F] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#111111]">
              <Lock className="h-3.5 w-3.5" />
              Safety &amp; Trust
            </span>

            <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-[#111111] sm:text-4xl">
              Safety and privacy guide every interaction
            </h2>

            <p className="mt-4 text-base leading-relaxed text-[#374151]">
              Missing-person coordination carries real responsibility. TraceHope is designed
              to protect vulnerable individuals, safeguard family privacy, and keep all
              verification in authorized hands.
            </p>

            {/* Important Safety Warning Box */}
            <div className="neo-card mt-7 rounded-2xl bg-[#E0EDFF] p-5">
              <div className="flex items-start gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#111111] bg-white">
                  <AlertTriangle className="h-5 w-5 text-[#E5484D]" />
                </span>
                <div>
                  <h3 className="font-display text-base font-extrabold text-[#111111]">
                    Emergency &amp; Field Safety Reminder
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#111111]">
                    In an immediate emergency, call local police or emergency services right away.
                    Do not follow, confront, or attempt to detain anyone.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right column: 5 structured safety & trust points */}
          <div className="lg:col-span-7">
            <div className="neo-card rounded-2xl bg-[#F5F7FA] p-6 sm:p-8">
              <div className="flex items-center gap-2 border-b-2 border-[#111111] pb-4">
                <ShieldAlert className="h-5 w-5 text-[#2563EB]" />
                <h3 className="font-display text-lg font-extrabold text-[#111111]">
                  Core Platform Safeguards
                </h3>
              </div>

              <ul className="mt-5 space-y-4">
                {SAFETY_GUARANTEES.map((item) => (
                  <li
                    key={item.title}
                    className="flex items-start gap-3.5 rounded-xl border-2 border-[#111111] bg-white p-4"
                  >
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#18C784]" />
                    <div>
                      <p className="font-display text-sm font-extrabold text-[#111111] sm:text-base">
                        {item.title}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-[#374151]">
                        {item.detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
