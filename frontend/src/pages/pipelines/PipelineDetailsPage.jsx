import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import StatusBadge from "../../components/common/StatusBadge";
import LogTable from "../../components/logs/LogTable";
import PipelineCanvas from "../../components/pipeline/PipelineCanvas";
import { useAuth } from "../../context/AuthContext";
import { useSocket } from "../../hooks/useSocket";
import { getBuildLogs } from "../../services/buildService";
import { getPipelineBuilds, getPipelineById, startPipeline } from "../../services/pipelineService";
import { formatDateTime, formatDuration } from "../../utils/metrics";

function PipelineDetailsPage() {
  const { pipelineId } = useParams();
  const { user } = useAuth();
  const { socket } = useSocket();
  const [refreshKey, setRefreshKey] = useState(0);
  const [logsRefreshKey, setLogsRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [logsLoading, setLogsLoading] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [pipeline, setPipeline] = useState(null);
  const [latestBuild, setLatestBuild] = useState(null);
  const [builds, setBuilds] = useState([]);
  const [activeBuildId, setActiveBuildId] = useState("");
  const [logs, setLogs] = useState([]);
  const [logsMeta, setLogsMeta] = useState({ totalLogs: 0 });
  const [logFilters, setLogFilters] = useState({
    q: "",
    stage: "",
    level: ""
  });
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    let ignore = false;

    const loadPipelineDetails = async () => {
      setLoading(true);
      setError("");

      try {
        const [pipelineResponse, buildsResponse] = await Promise.all([
          getPipelineById(pipelineId),
          getPipelineBuilds(pipelineId, { page: 1, limit: 10 })
        ]);

        if (!ignore) {
          setPipeline(pipelineResponse.pipeline);
          setLatestBuild(pipelineResponse.latestBuild);
          setBuilds(buildsResponse.builds);
          setActiveBuildId((current) => current || buildsResponse.builds[0]?._id || pipelineResponse.latestBuild?._id || "");
        }
      } catch (requestError) {
        if (!ignore) {
          setError(requestError.response?.data?.message || "Unable to load pipeline details");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadPipelineDetails();

    return () => {
      ignore = true;
    };
  }, [pipelineId, refreshKey]);

  useEffect(() => {
    let ignore = false;

    const loadLogs = async () => {
      if (!activeBuildId) {
        setLogs([]);
        setLogsMeta({ totalLogs: 0 });
        return;
      }

      setLogsLoading(true);

      try {
        const response = await getBuildLogs(activeBuildId, {
          q: logFilters.q || undefined,
          stage: logFilters.stage || undefined,
          level: logFilters.level || undefined
        });

        if (!ignore) {
          setLogs(response.logs);
          setLogsMeta({
            totalLogs: response.totalLogs
          });
        }
      } catch (_error) {
        if (!ignore) {
          setLogs([]);
          setLogsMeta({ totalLogs: 0 });
        }
      } finally {
        if (!ignore) {
          setLogsLoading(false);
        }
      }
    };

    loadLogs();

    return () => {
      ignore = true;
    };
  }, [activeBuildId, logFilters.level, logFilters.q, logFilters.stage, logsRefreshKey]);

  useEffect(() => {
    if (!socket || !pipelineId) {
      return undefined;
    }

    socket.emit("pipeline:subscribe", pipelineId);

    const handleStageUpdate = (event) => {
      if (event.pipelineId === pipelineId) {
        setRefreshKey((current) => current + 1);
      }
    };

    const handleStatusUpdate = (event) => {
      if (event.pipelineId === pipelineId) {
        setRefreshKey((current) => current + 1);
      }
    };

    const handleLog = (event) => {
      if (event.pipelineId === pipelineId && (!activeBuildId || event.buildId === activeBuildId)) {
        setLogsRefreshKey((current) => current + 1);
      }
    };

    socket.on("build:stage-update", handleStageUpdate);
    socket.on("build:status-update", handleStatusUpdate);
    socket.on("build:log", handleLog);

    return () => {
      socket.emit("pipeline:unsubscribe", pipelineId);
      socket.off("build:stage-update", handleStageUpdate);
      socket.off("build:status-update", handleStatusUpdate);
      socket.off("build:log", handleLog);
    };
  }, [activeBuildId, pipelineId, socket]);

  const activeBuild = useMemo(
    () => builds.find((build) => build._id === activeBuildId) || latestBuild || null,
    [activeBuildId, builds, latestBuild]
  );

  const graphNodes = useMemo(() => {
    if (!pipeline) {
      return [];
    }

    return pipeline.stages.map((stage) => {
      const stageSnapshot = activeBuild?.stageSnapshots?.find((snapshot) => snapshot.stageId === stage.id);

      return {
        id: stage.id,
        type: "stageNode",
        position: stage.position,
        data: {
          label: stage.label,
          type: stage.type,
          status: stageSnapshot?.status || stage.status
        }
      };
    });
  }, [activeBuild, pipeline]);

  const graphEdges = useMemo(() => {
    if (!pipeline) {
      return [];
    }

    const explicitEdges = pipeline.stages.flatMap((stage) =>
      (stage.dependencies || []).map((dependency) => ({
        id: `${dependency}-${stage.id}`,
        source: dependency,
        target: stage.id,
        animated: true,
        style: { stroke: "#38bdf8", strokeWidth: 2 }
      }))
    );

    if (explicitEdges.length) {
      return explicitEdges;
    }

    const orderedStages = [...pipeline.stages].sort((left, right) => left.order - right.order);

    return orderedStages
      .slice(1)
      .map((stage, index) => ({
        id: `${orderedStages[index].id}-${stage.id}`,
        source: orderedStages[index].id,
        target: stage.id,
        animated: true,
        style: { stroke: "#38bdf8", strokeWidth: 2 }
      }));
  }, [pipeline]);

  const stageOptions = pipeline?.stages || [];

  const handleStartPipeline = async () => {
    setStarting(true);
    setActionError("");

    try {
      await startPipeline(pipelineId);
      setRefreshKey((current) => current + 1);
    } catch (requestError) {
      setActionError(requestError.response?.data?.message || "Unable to start pipeline");
    } finally {
      setStarting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading pipeline details" />;
  }

  if (error) {
    return <div className="glass-panel p-6 text-rose-500">{error}</div>;
  }

  return (
    <div className="space-y-6">
      <section className="glass-panel-strong p-6">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-display text-4xl font-semibold">{pipeline.name}</h2>
              <StatusBadge status={pipeline.status} />
            </div>
            <p className="mt-3 max-w-3xl text-slate-500 dark:text-slate-300">{pipeline.description}</p>
          </div>

          {user?.role === "admin" ? (
            <button
              type="button"
              onClick={handleStartPipeline}
              disabled={starting}
              className="rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-70 dark:bg-cyan-400 dark:text-slate-950"
            >
              {starting ? "Starting..." : "Run pipeline"}
            </button>
          ) : null}
        </div>

        {actionError ? <p className="mt-4 text-sm font-semibold text-rose-500">{actionError}</p> : null}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.4fr,0.8fr]">
        <PipelineCanvas
          nodes={graphNodes}
          edges={graphEdges}
          onNodesChange={() => {}}
          onEdgesChange={() => {}}
          setNodes={() => {}}
          setEdges={() => {}}
          readOnly
          emptyLabel="This pipeline does not have any stages yet."
        />

        <div className="space-y-6">
          <div className="glass-panel p-5">
            <h3 className="section-title">Latest Build Snapshot</h3>
            {activeBuild ? (
              <div className="mt-5 space-y-3 text-sm text-slate-500 dark:text-slate-300">
                <div className="flex items-center justify-between">
                  <span>Build number</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">#{activeBuild.buildNumber}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Status</span>
                  <StatusBadge status={activeBuild.status} />
                </div>
                <div className="flex items-center justify-between">
                  <span>Duration</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {formatDuration(activeBuild.duration)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Triggered</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {formatDateTime(activeBuild.createdAt)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Source</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {activeBuild.source === "github-actions" ? "GitHub Actions" : "Manual"}
                  </span>
                </div>
                {activeBuild.externalRepository ? (
                  <div className="flex items-center justify-between gap-3">
                    <span>Repository</span>
                    <span className="truncate font-semibold text-slate-900 dark:text-slate-100">
                      {activeBuild.externalRepository}
                    </span>
                  </div>
                ) : null}
                {activeBuild.externalBranch ? (
                  <div className="flex items-center justify-between gap-3">
                    <span>Branch</span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">{activeBuild.externalBranch}</span>
                  </div>
                ) : null}
                {activeBuild.externalUrl ? (
                  <div className="flex items-center justify-between gap-3">
                    <span>Run link</span>
                    <a
                      href={activeBuild.externalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-cyan-700 transition hover:text-cyan-500 dark:text-cyan-300"
                    >
                      Open run
                    </a>
                  </div>
                ) : null}
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">No builds have been executed yet.</p>
            )}
          </div>

          <div className="glass-panel p-5">
            <h3 className="section-title">Build History</h3>
            <div className="mt-5 space-y-3">
              {builds.length ? (
                builds.map((build) => (
                  <button
                    key={build._id}
                    type="button"
                    onClick={() => setActiveBuildId(build._id)}
                    className={`w-full rounded-2xl border p-4 text-left transition ${
                      activeBuildId === build._id
                        ? "border-cyan-400 bg-cyan-500/8"
                        : "border-slate-200/70 hover:border-cyan-300 dark:border-slate-800"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-semibold">Build #{build.buildNumber}</p>
                      <StatusBadge status={build.status} />
                    </div>
                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-300">{formatDateTime(build.createdAt)}</p>
                  </button>
                ))
              ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400">No build history available.</p>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="section-title">Build Logs</h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{logsMeta.totalLogs} log entries matched</p>
          </div>
        </div>

        <LogTable
          logs={logs}
          filters={logFilters}
          onFilterChange={(key, value) => setLogFilters((current) => ({ ...current, [key]: value }))}
          stageOptions={stageOptions}
          loading={logsLoading}
        />
      </section>
    </div>
  );
}

export default PipelineDetailsPage;
