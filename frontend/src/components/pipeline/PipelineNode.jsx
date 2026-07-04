import { Handle, Position } from "reactflow";

const statusToneMap = {
  pending: "border-slate-300 bg-white/90 text-slate-800 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-100",
  running: "border-sky-400 bg-sky-500/10 text-sky-800 dark:text-sky-100",
  success: "border-emerald-400 bg-emerald-500/10 text-emerald-800 dark:text-emerald-100",
  failed: "border-rose-400 bg-rose-500/10 text-rose-800 dark:text-rose-100"
};

const stageLabelMap = {
  build: "Compile",
  test: "Validate",
  security: "Harden",
  deploy: "Ship"
};

function PipelineNode({ data }) {
  const status = data.status || "pending";

  return (
    <div
      className={`min-w-[200px] rounded-3xl border p-4 shadow-lg shadow-slate-900/10 backdrop-blur-xl ${
        statusToneMap[status] || statusToneMap.pending
      }`}
    >
      <Handle type="target" position={Position.Left} className="!h-3 !w-3 !bg-slate-400" />
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="font-display text-lg font-semibold">{data.label}</p>
          <p className="text-xs uppercase tracking-[0.25em] opacity-70">{stageLabelMap[data.type] || data.type}</p>
        </div>
        <span className="inline-flex h-3 w-3 rounded-full bg-current opacity-70" />
      </div>
      <p className="mt-3 text-xs font-semibold uppercase tracking-[0.25em] opacity-80">{status}</p>
      <Handle type="source" position={Position.Right} className="!h-3 !w-3 !bg-slate-400" />
    </div>
  );
}

export default PipelineNode;

