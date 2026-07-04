import { Suspense, lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import LoadingSpinner from "./components/common/LoadingSpinner";
import AppShell from "./components/layout/AppShell";
import ProtectedRoute from "./components/common/ProtectedRoute";

const LoginPage = lazy(() => import("./pages/auth/LoginPage"));
const RegisterPage = lazy(() => import("./pages/auth/RegisterPage"));
const DashboardPage = lazy(() => import("./pages/dashboard/DashboardPage"));
const PipelineBuilderPage = lazy(() => import("./pages/pipelines/PipelineBuilderPage"));
const PipelineDetailsPage = lazy(() => import("./pages/pipelines/PipelineDetailsPage"));
const PipelinesPage = lazy(() => import("./pages/pipelines/PipelinesPage"));
const IntegrationsPage = lazy(() => import("./pages/integrations/IntegrationsPage"));

function App() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <LoadingSpinner label="Loading application" />
        </div>
      }
    >
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<AppShell />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/pipelines" element={<PipelinesPage />} />
            <Route path="/pipelines/new" element={<PipelineBuilderPage />} />
            <Route path="/pipelines/:pipelineId" element={<PipelineDetailsPage />} />
            <Route path="/integrations" element={<IntegrationsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default App;
