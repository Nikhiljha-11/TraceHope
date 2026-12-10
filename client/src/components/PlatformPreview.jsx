import { Clock, MapPin, ShieldCheck, CheckCircle2 } from 'lucide-react';

const PREVIEW_COLUMNS = [
  {
    title: 'Active Cases',
    count: 2,
    dotColor: '#4D91F7',
    cards: [
      {
        code: 'TH-104',
        title: 'Maya R. (Age 24)',
        area: 'Northside District',
        time: 'Updated 2h ago',
        badge: 'Active',
        badgeBg: '#E0EDFF',
      },
      {
        code: 'TH-109',
        title: 'Aarav K. (Age 68)',
        area: 'Central Transit Area',
        time: 'Updated 5h ago',
        badge: 'Active',
        badgeBg: '#E0EDFF',
      },
    ],
  },
  {
    title: 'Under Review',
    count: 1,
    dotColor: '#FFD21F',
    cards: [
      {
        code: 'TH-112',
        title: 'Elena P. (Age 19)',
        area: 'Oakridge Park Area',
        time: 'Submitted 40m ago',
        badge: 'Under Review',
        badgeBg: '#FFF3BF',
      },
    ],
  },
  {
    title: 'Sightings Received',
    count: 2,
    dotColor: '#2563EB',
    cards: [
      {
        code: 'LEAD-42',
        title: 'Ref: Case TH-104',
        area: 'Riverwalk Crossing',
        time: 'Private review queue',
        badge: 'Lead Received',
        badgeBg: '#E0EDFF',
      },
      {
        code: 'LEAD-41',
        title: 'Ref: Case TH-109',
        area: 'East Market Zone',
        time: 'Queued for police',
        badge: 'Lead Received',
        badgeBg: '#E0EDFF',
      },
    ],
  },
  {
    title: 'Resolved Cases',
    count: 1,
    dotColor: '#18C784',
    cards: [
      {
        code: 'TH-098',
        title: 'Liam T. (Age 15)',
        area: 'Westwood Sector',
        time: 'Safely reunited',
        badge: 'Resolved',
        badgeBg: '#D1FAE5',
      },
    ],
  },
];

/**
 * PlatformPreview (Landing Page Section 3)
 * Inspired by the Planly kanban preview: light-blue workspace window, crisp black borders,
 * offset shadow, and a tilted yellow floating label. Uses fictional demo records only.
 */
export default function PlatformPreview() {
  return (
    <section
      aria-label="Platform Coordination Preview"
      className="hero-grid-bg border-b-2 border-[#111111] pb-16 pt-2 sm:pb-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="relative">
          {/* Floating tilted yellow label inspired by reference screenshot */}
          <div className="mb-3 inline-flex sm:absolute sm:-top-5 sm:right-6 sm:z-20 sm:mb-0">
            <span className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#111111] bg-[#FFD21F] px-3.5 py-1.5 text-xs font-bold tracking-tight text-[#111111] shadow-[3px_3px_0px_#111111] sm:rotate-2 sm:text-sm">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              Community-powered coordination
            </span>
          </div>

          {/* Main preview window */}
          <div className="overflow-hidden rounded-2xl border-2 border-[#111111] bg-[#E0EDFF] shadow-[6px_6px_0px_#111111]">
            {/* Browser/App Window Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#111111] bg-white px-4 py-3 sm:px-6">
              <div className="flex items-center gap-2" aria-hidden="true">
                <span className="h-3 w-3 rounded-full border border-[#111111] bg-[#E5484D]" />
                <span className="h-3 w-3 rounded-full border border-[#111111] bg-[#FFD21F]" />
                <span className="h-3 w-3 rounded-full border border-[#111111] bg-[#18C784]" />
                <span className="ml-2 hidden text-xs font-medium text-[#4B5563] sm:inline">
                  Authorized workflow overview
                </span>
              </div>

              <p className="font-display text-xs font-bold tracking-tight text-[#111111] sm:text-sm">
                TraceHope · Case Coordination Board
              </p>

              <span className="rounded-md border border-[#111111] bg-[#F5F7FA] px-2.5 py-0.5 text-[11px] font-semibold text-[#111111]">
                Demo Preview
              </span>
            </div>

            {/* 4-Column Kanban Grid */}
            <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
              {PREVIEW_COLUMNS.map((column) => (
                <div
                  key={column.title}
                  className="flex flex-col gap-3 rounded-xl border-2 border-[#111111] bg-[#F5F7FA] p-3.5"
                >
                  {/* Column header */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full border border-[#111111]"
                        style={{ backgroundColor: column.dotColor }}
                        aria-hidden="true"
                      />
                      <h2 className="font-display text-sm font-bold text-[#111111]">
                        {column.title}
                      </h2>
                    </div>
                    <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-[#111111] bg-white px-1.5 text-xs font-bold text-[#111111]">
                      {column.count}
                    </span>
                  </div>

                  {/* Fictional demo cards */}
                  <div className="flex flex-col gap-2.5">
                    {column.cards.map((card) => (
                      <article
                        key={card.code}
                        className="rounded-lg border-2 border-[#111111] bg-white p-3 shadow-[2px_2px_0px_#111111]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold tracking-wide text-[#2563EB]">
                            {card.code}
                          </span>
                          <span
                            className="rounded border border-[#111111] px-2 py-0.5 text-[10px] font-bold text-[#111111]"
                            style={{ backgroundColor: card.badgeBg }}
                          >
                            {card.badge}
                          </span>
                        </div>

                        <p className="mt-1.5 text-sm font-bold text-[#111111]">{card.title}</p>

                        <div className="mt-2 flex flex-col gap-1 text-xs text-[#4B5563]">
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#111111]" />
                            {card.area}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            {card.badge === 'Resolved' ? (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#18C784]" />
                            ) : (
                              <Clock className="h-3.5 w-3.5 shrink-0 text-[#111111]" />
                            )}
                            {card.time}
                          </span>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom disclaimer bar */}
            <div className="border-t-2 border-[#111111] bg-white px-4 py-2.5 text-center text-xs font-medium text-[#4B5563] sm:px-6">
              Illustrative product preview using fictional sample records — sensitive family data and
              private sighting reports are never publicly exposed.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
