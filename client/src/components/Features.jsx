import {
  Activity,
  BadgeCheck,
  BellRing,
  Eye,
  Lock,
  Shield,
} from 'lucide-react';

const FEATURES = [
  {
    title: 'Secure Missing-Person Reporting',
    description:
      'Structured case intake for families with private storage for contact details, photos, and supporting complaint references.',
    icon: Lock,
    iconBg: '#E0EDFF',
  },
  {
    title: 'Location-Based Alerts',
    description:
      'Community members manually choose preferred cities and areas—no continuous GPS tracking or background location monitoring.',
    icon: BellRing,
    iconBg: '#FFD21F',
  },
  {
    title: 'Community Sighting Reports',
    description:
      'Simple sighting submission forms with approximate area, date, time, and observations routed directly to authorized review queues.',
    icon: Eye,
    iconBg: '#E0EDFF',
  },
  {
    title: 'Case Status Tracking',
    description:
      'Clear status milestones from Submitted and Under Review through Active, Lead Received, and Resolved so families stay informed.',
    icon: Activity,
    iconBg: '#E0EDFF',
  },
  {
    title: 'Authorized Police Coordination',
    description:
      'Dedicated role-restricted workspace for verified police accounts to review leads, keep internal notes, and post family-visible updates.',
    icon: BadgeCheck,
    iconBg: '#FFD21F',
  },
  {
    title: 'Privacy-Focused Design',
    description:
      'Strict separation between public alert details and confidential records—home addresses, phone numbers, and documents stay hidden.',
    icon: Shield,
    iconBg: '#E0EDFF',
  },
];

/**
 * Features (Landing Page Section 5 / About TraceHope)
 * Showcases the core platform capabilities with clean neo-brutalist cards.
 */
export default function Features() {
  return (
    <section
      id="about"
      className="border-b-2 border-[#111111] bg-[#F5F7FA] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-lg border-2 border-[#111111] bg-white px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#111111]">
            Platform Features
          </span>
          <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-[#111111] sm:text-4xl">
            Built for clarity, accountability, and trust
          </h2>
          <p className="mt-3 text-base text-[#374151] sm:text-lg">
            TraceHope separates public awareness from sensitive case management so every role
            sees only what it is authorized to access.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <article
                key={feature.title}
                className="neo-card rounded-2xl bg-white p-6"
              >
                <div
                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#111111] shadow-[2px_2px_0px_#111111]"
                  style={{ backgroundColor: feature.iconBg }}
                >
                  <Icon className="h-5 w-5 text-[#111111]" />
                </div>

                <h3 className="mt-4 font-display text-lg font-extrabold text-[#111111]">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#374151]">
                  {feature.description}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
