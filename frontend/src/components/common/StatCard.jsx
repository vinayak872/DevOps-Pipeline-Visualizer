function StatCard({ title, value, helper, accent }) {
  return (
    <div className="metric-card relative overflow-hidden">
      <div
        className={`absolute inset-x-0 top-0 h-1 ${
          accent || "bg-gradient-to-r from-cyan-400 via-sky-500 to-amber-400"
        }`}
      />
      <p className="text-sm font-medium uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
        {title}
      </p>
      <p className="mt-4 font-display text-4xl font-semibold">{value}</p>
      <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{helper}</p>
    </div>
  );
}

export default StatCard;

