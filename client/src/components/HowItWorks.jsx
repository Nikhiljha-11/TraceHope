import { FileText, MapPin, ShieldCheck } from 'lucide-react';

const STEPS = [
  {
    step: '01',
    title: 'Families submit reports.',
    description:
      'Authorized family members submit essential person details, approximate last-seen area, and optional supporting references through a private form.',
    icon: FileText,
    accentBg: '#E0EDFF',
  },
  {
    step: '02',
    title: 'Communities share possible sightings.',
    description:
      'Once approved, area-based alerts notify nearby community members who can privately submit possible sightings without exposing personal details.',
    icon: MapPin,
    accentBg: '#FFD21F',
  },
  {
    step: '03',
    title: 'Authorized responders review information.',
    description:
      'Administrators and verified police personnel review incoming leads, coordinate investigation notes internally, and publish approved family updates.',
    icon: ShieldCheck,
    accentBg: '#E0EDFF',
  },
];

/**
 * HowItWorks (Landing Page Section 4)
 * Displays the three core stages of the TraceHope workflow.
 */
export default function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="border-b-2 border-[#111111] bg-white py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-lg border-2 border-[#111111] bg-[#E0EDFF] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#111111]">
            How It Works
          </span>
          <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-[#111111] sm:text-4xl">
            Structured coordination from report to review
          </h2>
          <p className="mt-3 text-base text-[#374151] sm:text-lg">
            Every submission follows a guided, privacy-first process designed to protect families
            and channel leads to authorized responders.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.step}
                className="neo-card flex flex-col justify-between rounded-2xl bg-white p-6 sm:p-7"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className="inline-flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[#111111] shadow-[2px_2px_0px_#111111]"
                      style={{ backgroundColor: item.accentBg }}
                    >
                      <Icon className="h-6 w-6 text-[#111111]" />
                    </span>
                    <span className="font-display text-2xl font-extrabold text-[#111111]">
                      {item.step}
                    </span>
                  </div>

                  <h3 className="mt-5 font-display text-xl font-extrabold text-[#111111]">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#374151] sm:text-base">
                    {item.description}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
