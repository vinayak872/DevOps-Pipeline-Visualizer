import { useState } from "react";
import ReactFlow, { Background, Controls, MiniMap, addEdge } from "reactflow";
import PipelineNode from "./PipelineNode";

const nodeTypes = {
  stageNode: PipelineNode
};

function PipelineCanvas({
  nodes,
  edges,
  onNodesChange,
  onEdgesChange,
  setNodes,
  setEdges,
  readOnly = false,
  emptyLabel = "Drag stages here to begin composing the pipeline."
}) {
  const [reactFlowInstance, setReactFlowInstance] = useState(null);

  const handleDrop = (event) => {
    event.preventDefault();

    if (readOnly || !reactFlowInstance) {
      return;
    }

    const rawPayload = event.dataTransfer.getData("application/devops-stage");

    if (!rawPayload) {
      return;
    }

    const stage = JSON.parse(rawPayload);
    const position = reactFlowInstance.screenToFlowPosition({
      x: event.clientX,
      y: event.clientY
    });
    const timestamp = Date.now();

    setNodes((currentNodes) => [
      ...currentNodes,
      {
        id: `${stage.type}-${timestamp}`,
        type: "stageNode",
        position,
        data: {
          label: stage.label,
          type: stage.type,
          status: "pending"
        }
      }
    ]);
  };

  return (
    <div className="glass-panel relative h-[560px] overflow-hidden">
      {!nodes.length ? (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <div className="rounded-3xl border border-dashed border-slate-300/80 bg-white/70 px-6 py-4 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-950/40 dark:text-slate-300">
            {emptyLabel}
          </div>
        </div>
      ) : null}

      <ReactFlow
        nodes={nodes.map((node) => ({
          ...node,
          type: node.type || "stageNode"
        }))}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={(connection) => {
          if (readOnly) {
            return;
          }

          setEdges((currentEdges) =>
            addEdge(
              {
                ...connection,
                animated: true,
                style: { stroke: "#38bdf8", strokeWidth: 2 }
              },
              currentEdges
            )
          );
        }}
        onDrop={handleDrop}
        onDragOver={(event) => {
          event.preventDefault();
          event.dataTransfer.dropEffect = "move";
        }}
        onInit={setReactFlowInstance}
        fitView
        nodesDraggable={!readOnly}
        nodesConnectable={!readOnly}
        elementsSelectable={!readOnly}
        className="bg-transparent"
      >
        <MiniMap
          pannable
          zoomable
          nodeColor={(node) => {
            const status = node.data?.status;

            if (status === "success") {
              return "#10b981";
            }

            if (status === "failed") {
              return "#f43f5e";
            }

            if (status === "running") {
              return "#38bdf8";
            }

            return "#94a3b8";
          }}
        />
        <Controls />
        <Background gap={22} size={1} color="rgba(148,163,184,0.2)" />
      </ReactFlow>
    </div>
  );
}

export default PipelineCanvas;

