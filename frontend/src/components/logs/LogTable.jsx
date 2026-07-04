import { formatDateTime } from "../../utils/metrics";
import LoadingSpinner from "../common/LoadingSpinner";

function LogTable({ logs, filters, onFilterChange, stageOptions, loading }) {
  return (
    <div className="glass-panel overflow-hidden">
      <div className="border-b border-slate-200/70 p-5 dark:border-slate-800">
        <div className="flex flex-col gap-4 lg:flex-row">
          <input
            type="search"
            placeholder="Search log messages"
            value={filters.q}
            onChange={(event) => onFilterChange("q", event.target.value)}
            className="w-full rounded-2xl border border-slate-300/70 bg-white/70 px-4 py-3 outline-none transition focus:border-cyan-400 dark:border-slate-700 dark:bg-slate-900/60"
          />

          <select
            value={filters.stage}
            onChange={(event) => onFilterChange("stage", event.target.value)}
            className="rounded-2xl border border-slate-300/70 bg-white/70 px-4 py-3 outline-none transition focus:border-cyan-400 dark:border-slate-700 dark:bg-slate-900/60"
          >
            <option value="">All stages</option>
            {stageOptions.map((stage) => (
              <option key={stage.id} value={stage.label}>
                {stage.label}
              </option>
            ))}
          </select>

          <select
            value={filters.level}
            onChange={(event) => onFilterChange("level", event.target.value)}
            className="rounded-2xl border border-slate-300/70 bg-white/70 px-4 py-3 outline-none transition focus:border-cyan-400 dark:border-slate-700 dark:bg-slate-900/60"
          >
            <option value="">All levels</option>
            <option value="info">Info</option>
            <option value="success">Success</option>
            <option value="warn">Warning</option>
            <option value="error">Error</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        {loading ? (
          <div className="p-5">
            <LoadingSpinner label="Loading build logs" />
          </div>
        ) : (
          <table className="min-w-full divide-y divide-slate-200/70 text-sm dark:divide-slate-800">
            <thead className="bg-slate-50/80 dark:bg-slate-900/50">
              <tr>
                <th className="px-5 py-3 text-left font-semibold uppercase tracking-[0.2em] text-slate-500">Time</th>
                <th className="px-5 py-3 text-left font-semibold uppercase tracking-[0.2em] text-slate-500">Stage</th>
                <th className="px-5 py-3 text-left font-semibold uppercase tracking-[0.2em] text-slate-500">Level</th>
                <th className="px-5 py-3 text-left font-semibold uppercase tracking-[0.2em] text-slate-500">
                  Message
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
              {logs.length ? (
                logs.map((log, index) => (
                  <tr key={`${log.timestamp}-${index}`}>
                    <td className="px-5 py-4 text-slate-500 dark:text-slate-300">{formatDateTime(log.timestamp)}</td>
                    <td className="px-5 py-4">{log.stageLabel || "System"}</td>
                    <td className="px-5 py-4 capitalize">{log.level}</td>
                    <td className="px-5 py-4 text-slate-600 dark:text-slate-200">{log.message}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4" className="px-5 py-8 text-center text-slate-500 dark:text-slate-400">
                    No logs matched the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default LogTable;

