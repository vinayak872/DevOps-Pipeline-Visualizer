import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip
} from "chart.js";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import { formatDuration } from "../../utils/metrics";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  BarElement,
  Tooltip,
  Legend,
  Filler
);

function AnalyticsCharts({ analytics }) {
  const trendLabels = analytics.trends.map((entry) => entry.date.slice(5));

  return (
    <div className="grid gap-6 xl:grid-cols-[2fr,1fr]">
      <div className="glass-panel p-5">
        <h3 className="section-title">Build Trend</h3>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Success and failure volume across the selected window.
        </p>
        <div className="mt-5 h-[320px]">
          <Line
            options={{
              maintainAspectRatio: false,
              responsive: true,
              plugins: {
                legend: {
                  labels: {
                    color: "#94a3b8"
                  }
                }
              },
              scales: {
                x: {
                  ticks: { color: "#94a3b8" },
                  grid: { color: "rgba(148,163,184,0.08)" }
                },
                y: {
                  ticks: { color: "#94a3b8" },
                  grid: { color: "rgba(148,163,184,0.08)" }
                }
              }
            }}
            data={{
              labels: trendLabels,
              datasets: [
                {
                  label: "Successful builds",
                  data: analytics.trends.map((entry) => entry.success),
                  borderColor: "#10b981",
                  backgroundColor: "rgba(16,185,129,0.14)",
                  tension: 0.35,
                  fill: true
                },
                {
                  label: "Failed builds",
                  data: analytics.trends.map((entry) => entry.failed),
                  borderColor: "#f43f5e",
                  backgroundColor: "rgba(244,63,94,0.08)",
                  tension: 0.35,
                  fill: true
                }
              ]
            }}
          />
        </div>
      </div>

      <div className="grid gap-6">
        <div className="glass-panel p-5">
          <h3 className="section-title">Status Mix</h3>
          <div className="mt-4 h-[240px]">
            <Doughnut
              options={{
                maintainAspectRatio: false,
                plugins: {
                  legend: {
                    labels: { color: "#94a3b8" }
                  }
                }
              }}
              data={{
                labels: ["Success", "Failed", "Running", "Queued"],
                datasets: [
                  {
                    data: [
                      analytics.statusDistribution.success,
                      analytics.statusDistribution.failed,
                      analytics.statusDistribution.running,
                      analytics.statusDistribution.queued
                    ],
                    backgroundColor: ["#10b981", "#f43f5e", "#38bdf8", "#f59e0b"]
                  }
                ]
              }}
            />
          </div>
        </div>

        <div className="glass-panel p-5">
          <h3 className="section-title">Stage Performance</h3>
          <div className="mt-4 h-[240px]">
            <Bar
              options={{
                maintainAspectRatio: false,
                plugins: {
                  legend: {
                    labels: { color: "#94a3b8" }
                  },
                  tooltip: {
                    callbacks: {
                      label: (context) => `${context.dataset.label}: ${formatDuration(context.parsed.y * 1000)}`
                    }
                  }
                },
                scales: {
                  x: {
                    ticks: { color: "#94a3b8" },
                    grid: { display: false }
                  },
                  y: {
                    ticks: { color: "#94a3b8" },
                    grid: { color: "rgba(148,163,184,0.08)" }
                  }
                }
              }}
              data={{
                labels: analytics.stagePerformance.map((entry) => entry.type),
                datasets: [
                  {
                    label: "Avg duration (seconds)",
                    data: analytics.stagePerformance.map((entry) =>
                      Number((entry.averageDuration / 1000).toFixed(1))
                    ),
                    backgroundColor: ["#38bdf8", "#14b8a6", "#f59e0b", "#818cf8"]
                  }
                ]
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default AnalyticsCharts;

