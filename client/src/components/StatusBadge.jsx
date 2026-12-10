import { STATUS_STYLES } from '../data/caseStatuses';

/**
 * Accessible status badge supporting all 8 TraceHope case statuses.
 */
export default function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.Submitted;

  return (
    <span
      className="inline-flex items-center rounded-md border border-[#111111] px-2.5 py-0.5 text-xs font-bold"
      style={{ backgroundColor: style.bg, color: style.text }}
    >
      {status}
    </span>
  );
}
