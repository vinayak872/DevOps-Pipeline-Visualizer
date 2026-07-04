import { useEffect, useState } from "react";
import AnalyticsCharts from "../../components/charts/AnalyticsCharts";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import StatCard from "../../components/common/StatCard";
import { useSocket } from "../../hooks/useSocket";
import { getAnalyticsOverview } from "../../services/analyticsService";
import { getDashboardOverview } from "../../services/dashboardService";
import { formatDateTime, formatDuration, formatFrequency, formatRate } from "../../utils/metrics";

function DashboardPage() {
  const { socket } = useSocket();
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [overview, setOverview] = useState(null);
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    let ignore = false;

    const loadDashboard = async () => {
      setLoading(true);
      setError("");

      try {
        const [overviewResponse, analyticsResponse] = await Promise.all([
          getDashboardOverview(),
          getAnalyticsOverview()
        ]);

        if (!ignore) {
          setOverview(overviewResponse);
          setAnalytics(analyticsResponse);
        }
      } catch (requestError) {
        if (!ignore) {
          setError(requestError.response?.data?.message || "Unable to load dashboard");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadDashboard();

    return () => {
      ignore = true;
    };
  }, [refreshKey]);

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

  if (loading) {
    return <LoadingSpinner label="Loading dashboard metrics" />;
  }

  if (error) {
    return <div className="glass-panel p-6 text-rose-500">{error}</div>;
  }

  return (
    <div className="space-y-6">
      <section className="glass-panel-strong grid-pattern p-6">
        <p className="text-sm uppercase tracking-[0.3em] text-cyan-600 dark:text-cyan-300">Release telemetry</p>
        <h2 className="mt-3 font-display text-4xl font-semibold">Operational confidence at a glance</h2>
        <p className="mt-3 max-w-3xl text-slate-500 dark:text-slate-300">
          Track pipeline health, recent release activity, and execution trends as your delivery graph changes in real
          time.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Pipelines"
          value={overview.stats.totalPipelines}
          helper="All registered deployment flows"
        />
        <StatCard
          title="Running"
          value={overview.stats.runningPipelines}
          helper="Pipelines currently executing"
          accent="bg-gradient-to-r from-sky-400 to-cyan-500"
        />
        <StatCard
          title="Successful"
          value={overview.stats.successfulPipelines}
          helper={`Success rate ${formatRate(analytics.summary.successRate)}`}
          accent="bg-gradient-to-r from-emerald-400 to-teal-500"
        />
        <StatCard
          title="Failed"
          value={overview.stats.failedPipelines}
          helper={`Failure rate ${formatRate(analytics.summary.failureRate)}`}
          accent="bg-gradient-to-r from-rose-400 to-red-500"
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.2fr,0.8fr]">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="glass-panel p-5">
            <p className="text-sm uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Avg duration</p>
            <p className="mt-3 font-display text-3xl font-semibold">{formatDuration(analytics.summary.averageDuration)}</p>
          </div>
          <div className="glass-panel p-5">
            <p className="text-sm uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Deploy frequency</p>
            <p className="mt-3 font-display text-3xl font-semibold">{formatFrequency(analytics.summary.deploymentFrequency)}</p>
          </div>
          <div className="glass-panel p-5">
            <p className="text-sm uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Build volume</p>
            <p className="mt-3 font-display text-3xl font-semibold">{analytics.summary.totalBuilds}</p>
          </div>
        </div>

        <div className="glass-panel p-5">
          <h3 className="section-title">Recent Activities</h3>
          <div className="mt-5 space-y-4">
            {overview.recentActivities.length ? (
              overview.recentActivities.map((activity) => (
                <div key={activity.id} className="rounded-2xl border border-slate-200/70 p-4 dark:border-slate-800">
                  <p className="font-semibold">{activity.pipelineName}</p>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">{activity.message}</p>
                  <p className="mt-2 text-xs uppercase tracking-[0.2em] text-slate-400">
                    {activity.actor} • {formatDateTime(activity.createdAt)}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">No recent build activity yet.</p>
            )}
          </div>
        </div>
      </section>

      <AnalyticsCharts analytics={analytics} />
    </div>
  );
}

export default DashboardPage;

