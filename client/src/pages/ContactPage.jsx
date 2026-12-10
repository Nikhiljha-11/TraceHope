import { AlertTriangle, Mail, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

/**
 * Public Contact & Support page (route: "/contact").
 */
export default function ContactPage() {
  return (
    <div className="min-h-[calc(100vh-74px)] bg-[#F5F7FA] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="neo-card rounded-2xl bg-white p-6 sm:p-8">
          <span className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#111111] bg-[#E0EDFF] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#111111]">
            <Mail className="h-3.5 w-3.5" />
            Contact TraceHope
          </span>

          <h1 className="mt-4 font-display text-3xl font-extrabold text-[#111111]">
            Platform Support &amp; Inquiries
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-[#374151] sm:text-base">
            TraceHope is currently an educational MVP prototype demonstrating community-powered
            missing-person reporting and sighting coordination workflows.
          </p>

          <div className="mt-6 rounded-xl border-2 border-[#111111] bg-[#E0EDFF] p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#E5484D]" />
              <div className="text-sm text-[#111111]">
                <p className="font-bold">Emergency Notice</p>
                <p className="mt-1">
                  If someone is currently missing or in immediate danger, contact your local
                  police department or emergency services immediately. Do not wait for platform
                  responses.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center gap-2 text-sm text-[#374151]">
            <ShieldCheck className="h-4 w-4 text-[#18C784]" />
            <span>
              General prototype contact: <strong>support@tracehope.demo</strong>
            </span>
          </div>

          <div className="mt-6">
            <Link
              to="/"
              className="neo-btn inline-block rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#111111] hover:bg-[#F5F7FA]"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
