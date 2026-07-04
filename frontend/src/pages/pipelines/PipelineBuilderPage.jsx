import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useEdgesState, useNodesState } from "reactflow";
import StagePalette from "../../components/pipeline/StagePalette";
import PipelineCanvas from "../../components/pipeline/PipelineCanvas";
import { useAuth } from "../../context/AuthContext";
import { createPipeline } from "../../services/pipelineService";

const createStarterFlow = () => {
  const timestamp = Date.now();

  return {
    nodes: [
      {
        id: `build-${timestamp}`,
        type: "stageNode",
        position: { x: 60, y: 120 },
        data: { label: "Build", type: "build", status: "pending" }
      },
      {
        id: `test-${timestamp}`,
        type: "stageNode",
        position: { x: 340, y: 120 },
        data: { label: "Test", type: "test", status: "pending" }
      },
      {
        id: `security-${timestamp}`,
        type: "stageNode",
        position: { x: 620, y: 120 },
        data: { label: "Security Scan", type: "security", status: "pending" }
      },
      {
        id: `deploy-${timestamp}`,
        type: "stageNode",
        position: { x: 900, y: 120 },
        data: { label: "Deploy", type: "deploy", status: "pending" }
      }
    ],
    edges: [
      {
        id: `edge-build-test-${timestamp}`,
        source: `build-${timestamp}`,
        target: `test-${timestamp}`,
        animated: true,
        style: { stroke: "#38bdf8", strokeWidth: 2 }
      },
      {
        id: `edge-test-security-${timestamp}`,
        source: `test-${timestamp}`,
        target: `security-${timestamp}`,
        animated: true,
        style: { stroke: "#38bdf8", strokeWidth: 2 }
      },
      {
        id: `edge-security-deploy-${timestamp}`,
        source: `security-${timestamp}`,
        target: `deploy-${timestamp}`,
        animated: true,
        style: { stroke: "#38bdf8", strokeWidth: 2 }
      }
    ]
  };
};

function PipelineBuilderPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const starterFlow = useMemo(() => createStarterFlow(), []);
  const [nodes, setNodes, onNodesChange] = useNodesState(starterFlow.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(starterFlow.edges);
  const [formData, setFormData] = useState({
    name: "",
    description: ""
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const sortedNodes = [...nodes].sort((left, right) => left.position.x - right.position.x);

  if (user?.role !== "admin") {
    return (
      <div className="glass-panel p-6">
        <h2 className="section-title">Admin access required</h2>
        <p className="mt-3 text-slate-500 dark:text-slate-300">
          Only admins can create or modify pipeline definitions.
        </p>
      </div>
    );
  }

  const handleSavePipeline = async () => {
    if (!formData.name.trim()) {
      setError("A pipeline name is required");
      return;
    }

    if (!nodes.length) {
      setError("Add at least one stage to the canvas");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const sortedNodes = [...nodes].sort((left, right) => left.position.x - right.position.x);
      const normalizedLabels = sortedNodes.map((node) => node.data.label.trim().toLowerCase());

      if (normalizedLabels.some((label) => !label)) {
        setError("Every stage needs a label before you can save the pipeline");
        setSubmitting(false);
        return;
      }

      if (new Set(normalizedLabels).size !== normalizedLabels.length) {
        setError("Stage labels must be unique so GitHub Actions jobs can map correctly");
        setSubmitting(false);
        return;
      }

      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        stages: sortedNodes.map((node, index) => ({
          id: node.id,
          label: node.data.label,
          type: node.data.type,
          order: index + 1,
          position: node.position,
          dependencies: edges.filter((edge) => edge.target === node.id).map((edge) => edge.source)
        }))
      };

      const response = await createPipeline(payload);
      navigate(`/pipelines/${response.pipeline._id}`);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to create pipeline");
    } finally {
      setSubmitting(false);
    }
  };

  const updateNodeLabel = (nodeId, label) => {
    setNodes((currentNodes) =>
      currentNodes.map((node) =>
        node.id === nodeId
          ? {
              ...node,
              data: {
                ...node.data,
                label
              }
            }
          : node
      )
    );
  };

  return (
    <div className="space-y-6">
      <section className="glass-panel-strong p-6">
        <p className="text-sm uppercase tracking-[0.3em] text-cyan-600 dark:text-cyan-300">Builder</p>
        <h2 className="mt-3 font-display text-4xl font-semibold">Compose your pipeline DAG</h2>
        <p className="mt-3 max-w-3xl text-slate-500 dark:text-slate-300">
          Start from the default golden path, drag in extra stages as needed, then save the graph for live execution.
        </p>
      </section>

      <section className="grid gap-6 xl:grid-cols-[320px,1fr]">
        <StagePalette />

        <div className="space-y-5">
          <div className="glass-panel p-5">
            <div className="grid gap-4 md:grid-cols-2">
              <input
                type="text"
                placeholder="Pipeline name"
                value={formData.name}
                onChange={(event) => setFormData((current) => ({ ...current, name: event.target.value }))}
                className="w-full rounded-2xl border border-slate-300/70 bg-white/70 px-4 py-3 outline-none transition focus:border-cyan-400 dark:border-slate-700 dark:bg-slate-900/60"
              />
              <input
                type="text"
                placeholder="Description"
                value={formData.description}
                onChange={(event) => setFormData((current) => ({ ...current, description: event.target.value }))}
                className="w-full rounded-2xl border border-slate-300/70 bg-white/70 px-4 py-3 outline-none transition focus:border-cyan-400 dark:border-slate-700 dark:bg-slate-900/60"
              />
            </div>

            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  const flow = createStarterFlow();
                  setNodes(flow.nodes);
                  setEdges(flow.edges);
                }}
                className="rounded-full border border-slate-300/70 px-4 py-2 text-sm font-semibold transition hover:border-cyan-400 dark:border-slate-700"
              >
                Reset starter flow
              </button>
              <button
                type="button"
                onClick={handleSavePipeline}
                disabled={submitting}
                className="rounded-full bg-slate-900 px-5 py-2 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-70 dark:bg-cyan-400 dark:text-slate-950"
              >
                {submitting ? "Saving..." : "Save pipeline"}
              </button>
            </div>

            {error ? <p className="mt-4 text-sm font-semibold text-rose-500">{error}</p> : null}
          </div>

          <div className="glass-panel p-5">
            <h3 className="section-title">Stage labels</h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Rename stages to match your real GitHub Actions jobs like Frontend Build, Socket Tests, or Deploy API.
            </p>

            <div className="mt-5 space-y-4">
              {sortedNodes.length ? (
                sortedNodes.map((node, index) => (
                  <div
                    key={node.id}
                    className="grid gap-3 rounded-2xl border border-slate-200/70 p-4 md:grid-cols-[96px,1fr] dark:border-slate-800"
                  >
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Stage {index + 1}</p>
                      <p className="mt-2 text-sm font-semibold uppercase tracking-[0.16em] text-cyan-700 dark:text-cyan-300">
                        {node.data.type}
                      </p>
                    </div>
                    <input
                      type="text"
                      value={node.data.label}
                      onChange={(event) => updateNodeLabel(node.id, event.target.value)}
                      placeholder="Stage label"
                      className="w-full rounded-2xl border border-slate-300/70 bg-white/70 px-4 py-3 outline-none transition focus:border-cyan-400 dark:border-slate-700 dark:bg-slate-900/60"
                    />
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Add stages to the canvas first, then rename them to match your workflow jobs.
                </p>
              )}
            </div>
          </div>

          <PipelineCanvas
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            setNodes={setNodes}
            setEdges={setEdges}
          />
        </div>
      </section>
    </div>
  );
}

export default PipelineBuilderPage;
