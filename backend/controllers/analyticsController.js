const Build = require("../models/Build");
const asyncHandler = require("../utils/asyncHandler");

const getAnalyticsOverview = asyncHandler(async (req, res) => {
  const days = Math.max(Number(req.query.days) || 30, 1);
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - (days - 1));
  startDate.setHours(0, 0, 0, 0);

  const builds = await Build.find({
    createdAt: {
      $gte: startDate
    }
  }).sort({ createdAt: 1 });

  const totalBuilds = builds.length;
  const successfulBuilds = builds.filter((build) => build.status === "success");
  const failedBuilds = builds.filter((build) => build.status === "failed");
  const completedBuilds = builds.filter((build) => ["success", "failed"].includes(build.status));
  const averageDuration =
    completedBuilds.length > 0
      ? completedBuilds.reduce((sum, build) => sum + build.duration, 0) / completedBuilds.length
      : 0;

  const dailyMap = new Map();
  for (let index = 0; index < days; index += 1) {
    const day = new Date(startDate);
    day.setDate(startDate.getDate() + index);
    const key = day.toISOString().slice(0, 10);
    dailyMap.set(key, { date: key, total: 0, success: 0, failed: 0, running: 0 });
  }

  builds.forEach((build) => {
    const key = build.createdAt.toISOString().slice(0, 10);
    if (!dailyMap.has(key)) {
      dailyMap.set(key, { date: key, total: 0, success: 0, failed: 0, running: 0 });
    }

    const entry = dailyMap.get(key);
    entry.total += 1;

    if (build.status === "success") {
      entry.success += 1;
    } else if (build.status === "failed") {
      entry.failed += 1;
    } else if (build.status === "running") {
      entry.running += 1;
    }
  });

  const stageMetrics = {
    build: { total: 0, successful: 0, duration: 0 },
    test: { total: 0, successful: 0, duration: 0 },
    security: { total: 0, successful: 0, duration: 0 },
    deploy: { total: 0, successful: 0, duration: 0 }
  };

  builds.forEach((build) => {
    build.stageSnapshots.forEach((snapshot) => {
      if (!stageMetrics[snapshot.type]) {
        return;
      }

      stageMetrics[snapshot.type].total += 1;
      stageMetrics[snapshot.type].duration += snapshot.duration || 0;

      if (snapshot.status === "success") {
        stageMetrics[snapshot.type].successful += 1;
      }
    });
  });

  const stagePerformance = Object.entries(stageMetrics).map(([type, metric]) => ({
    type,
    averageDuration: metric.total > 0 ? metric.duration / metric.total : 0,
    successRate: metric.total > 0 ? (metric.successful / metric.total) * 100 : 0
  }));

  res.json({
    summary: {
      totalBuilds,
      successRate: totalBuilds > 0 ? (successfulBuilds.length / totalBuilds) * 100 : 0,
      failureRate: totalBuilds > 0 ? (failedBuilds.length / totalBuilds) * 100 : 0,
      averageDuration,
      deploymentFrequency: days > 0 ? successfulBuilds.length / days : 0
    },
    trends: Array.from(dailyMap.values()),
    statusDistribution: {
      success: successfulBuilds.length,
      failed: failedBuilds.length,
      running: builds.filter((build) => build.status === "running").length,
      queued: builds.filter((build) => build.status === "queued").length
    },
    stagePerformance
  });
});

module.exports = {
  getAnalyticsOverview
};

