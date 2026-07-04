export const stageLibrary = [
  {
    type: "build",
    label: "Build",
    description: "Compile application artifacts and prepare the release bundle.",
    accent: "from-sky-400 to-cyan-500"
  },
  {
    type: "test",
    label: "Test",
    description: "Execute automated validation suites and smoke checks.",
    accent: "from-emerald-400 to-teal-500"
  },
  {
    type: "security",
    label: "Security Scan",
    description: "Scan dependencies and infrastructure for vulnerabilities.",
    accent: "from-amber-400 to-orange-500"
  },
  {
    type: "deploy",
    label: "Deploy",
    description: "Promote verified changes to production or the target environment.",
    accent: "from-indigo-400 to-sky-500"
  }
];

function StagePalette() {
  return (
    <div className="glass-panel p-5">
      <h3 className="section-title">Stage Library</h3>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Drag stages onto the canvas, then connect them to define your pipeline DAG.
      </p>

      <div className="mt-5 space-y-4">
        {stageLibrary.map((stage) => (
          <div
            key={stage.type}
            draggable
            onDragStart={(event) => {
              event.dataTransfer.setData("application/devops-stage", JSON.stringify(stage));
              event.dataTransfer.effectAllowed = "move";
            }}
            className="cursor-grab rounded-3xl border border-slate-200/70 bg-white/70 p-4 transition hover:-translate-y-1 hover:border-cyan-400 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900/60"
          >
            <div className={`h-1 rounded-full bg-gradient-to-r ${stage.accent}`} />
            <p className="mt-3 font-display text-lg font-semibold">{stage.label}</p>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{stage.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default StagePalette;

