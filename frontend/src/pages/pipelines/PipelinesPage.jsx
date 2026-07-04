import { useDeferredValue, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Pagination from "../../components/common/Pagination";
import StatusBadge from "../../components/common/StatusBadge";
import { useAuth } from "../../context/AuthContext";
import { useSocket } from "../../hooks/useSocket";
import { getPipelines, startPipeline } from "../../services/pipelineService";
import { formatDateTime } from "../../utils/metrics";

function PipelinesPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket } = useSocket();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const deferredSearch = useDeferredValue(search);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [startError, setStartError] = useState("");
  const [startingPipelineId, setStartingPipelineId] = useState(null);
  const [pipelines, setPipelines] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });

  useEffect(() => {
    let ignore = false;

    const loadPipelines = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await getPipelines({
          page,
          limit: 6,
          search: deferredSearch || undefined,
          status: status || undefined
        });

        if (!ignore) {
          setPipelines(response.pipelines);
          setPagination(response.pagination);
        }
      } catch (requestError) {
        if (!ignore) {
          setError(requestError.response?.data?.message || "Unable to load pipelines");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadPipelines();

    return () => {
      ignore = true;
    };
  }, [deferredSearch, page, refreshKey, status]);

  useEffect(() => {
    if (!socket) {
      return undefined;
    }

    const handleStatusUpdate = () => setRefreshKey((current) => current + 1);

    socket.on("build:status-update", handleStatusUpdate);

    return () => {
      socket.off("build:status-update", handleStatusUpdate);
    };
  }, [socket]);

  const handleStartPipeline = async (pipelineId) => {
    setStartError("");
    setStartingPipelineId(pipelineId);

    try {
      await startPipeline(pipelineId);
      setRefreshKey((current) => current + 1);
    } catch (requestError) {
      setStartError(requestError.response?.data?.message || "Unable to start pipeline");
    } finally {
      setStartingPipelineId(null);
    }
  };

  return (
    <div className="space-y-6">
      <section className="glass-panel-strong p-6">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-cyan-600 dark:text-cyan-300">Pipeline catalog</p>
            <h2 className="mt-3 font-display text-4xl font-semibold">Search, inspect, and trigger delivery flows</h2>
          </div>

          {user?.role === "admin" ? (
            <Link
              to="/pipelines/new"
              className="inline-flex rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700 dark:bg-cyan-400 dark:text-slate-950"
            >
              Create pipeline
            </Link>
          ) : null}
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-[1fr,220px]">
          <input
            type="search"
            placeholder="Search pipelines by name"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            className="w-full rounded-2xl border border-slate-300/70 bg-white/70 px-4 py-3 outline-none transition focus:border-cyan-400 dark:border-slate-700 dark:bg-slate-900/60"
          />

          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="rounded-2xl border border-slate-300/70 bg-white/70 px-4 py-3 outline-none transition focus:border-cyan-400 dark:border-slate-700 dark:bg-slate-900/60"
          >
            <option value="">All statuses</option>
            <option value="draft">Draft</option>
            <option value="running">Running</option>
            <option value="success">Success</option>
            <option value="failed">Failed</option>
          </select>
        </div>

        {startError ? <p className="mt-4 text-sm font-semibold text-rose-500">{startError}</p> : null}
      </section>

      {loading ? (
        <LoadingSpinner label="Loading pipelines" />
      ) : error ? (
        <div className="glass-panel p-6 text-rose-500">{error}</div>
      ) : (
        <>
          <section className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
            {pipelines.length ? (
              pipelines.map((pipeline) => (
                <article key={pipeline._id} className="glass-panel flex h-full flex-col p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-display text-2xl font-semibold">{pipeline.name}</h3>
                      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{pipeline.description}</p>
                    </div>
                    <StatusBadge status={pipeline.status} />
                  </div>

                  <div className="mt-5 space-y-3 text-sm text-slate-500 dark:text-slate-300">
                    <p>Created by {pipeline.createdBy?.name || "Unknown user"}</p>
                    <p>{pipeline.stages.length} stages in this pipeline</p>
                    <p>Last updated {formatDateTime(pipeline.updatedAt)}</p>
                  </div>

                  <div className="mt-6 flex flex-wrap gap-2">
                    {pipeline.stages.map((stage) => (
                      <span
                        key={stage.id}
                        className="rounded-full border border-slate-200/70 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] dark:border-slate-800"
                      >
                        {stage.type}
                      </span>
                    ))}
                  </div>

                  <div className="mt-auto pt-6">
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => navigate(`/pipelines/${pipeline._id}`)}
                        className="rounded-full border border-slate-300/70 px-4 py-2 text-sm font-semibold transition hover:border-cyan-400 hover:text-cyan-700 dark:border-slate-700"
                      >
                        View details
                      </button>
                      {user?.role === "admin" ? (
                        <button
                          type="button"
                          onClick={() => handleStartPipeline(pipeline._id)}
                          disabled={startingPipelineId === pipeline._id}
                          className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-70 dark:bg-cyan-400 dark:text-slate-950"
                        >
                          {startingPipelineId === pipeline._id ? "Starting..." : "Run pipeline"}
                        </button>
                      ) : null}
                    </div>
                  </div>
                </article>
              ))
            ) : (
              <div className="glass-panel p-6 text-sm text-slate-500 dark:text-slate-400">
                No pipelines matched the current filters.
              </div>
            )}
          </section>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onChange={(nextPage) => setPage(nextPage)}
          />
        </>
      )}
    </div>
  );
}

export default PipelinesPage;

