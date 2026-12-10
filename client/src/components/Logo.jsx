import { Link } from 'react-router-dom';

/**
 * TraceHope brand logo badge + wordmark.
 * Links back to the root landing page ("/").
 */
export default function Logo({ className = '' }) {
  return (
    <Link
      to="/"
      className={`inline-flex items-center gap-2.5 group focus:outline-none ${className}`}
      aria-label="TraceHope Home"
    >
      <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border-2 border-[#111111] bg-[#4D91F7] shadow-[2px_2px_0px_#111111] transition-transform duration-150 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M12 3C7.86 3 4.5 6.36 4.5 10.5C4.5 15.75 12 21.5 12 21.5C12 21.5 19.5 15.75 19.5 10.5C19.5 6.36 16.14 3 12 3Z"
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle
            cx="12"
            cy="10.5"
            r="3"
            fill="#FFD21F"
            stroke="#111111"
            strokeWidth="1.75"
          />
        </svg>
      </span>

      <span className="font-display text-xl font-extrabold tracking-tight text-[#111111]">
        TraceHope
      </span>
    </Link>
  );
}
