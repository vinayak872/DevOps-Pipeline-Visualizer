const toneMap = {
  draft: "bg-slate-500/15 text-slate-700 ring-slate-400/20 dark:text-slate-200",
  queued: "bg-amber-500/15 text-amber-700 ring-amber-400/20 dark:text-amber-200",
  pending: "bg-slate-500/15 text-slate-700 ring-slate-400/20 dark:text-slate-200",
  running: "bg-sky-500/15 text-sky-700 ring-sky-400/20 dark:text-sky-200",
  success: "bg-emerald-500/15 text-emerald-700 ring-emerald-400/20 dark:text-emerald-200",
  failed: "bg-rose-500/15 text-rose-700 ring-rose-400/20 dark:text-rose-200"
};

function StatusBadge({ status = "draft" }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${
        toneMap[status] || toneMap.draft
      }`}
    >
      {status}
    </span>
  );
}

export default StatusBadge;

