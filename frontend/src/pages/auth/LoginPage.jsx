import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: "",
    password: ""
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const redirectTo = location.state?.from?.pathname || "/dashboard";

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      await login(formData);
      navigate(redirectTo, { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to sign in");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.2fr,0.8fr]">
      <div className="grid-pattern hidden items-end p-10 lg:flex">
        <div className="glass-panel-strong max-w-xl p-8">
          <p className="text-sm uppercase tracking-[0.3em] text-cyan-600 dark:text-cyan-300">Realtime Release Ops</p>
          <h1 className="mt-4 font-display text-5xl font-semibold leading-tight">
            Watch every pipeline move from commit to production.
          </h1>
          <p className="mt-4 text-lg text-slate-600 dark:text-slate-300">
            DevOps Pipeline Visualizer brings execution graphs, build telemetry, and release analytics into one live
            control room.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-center px-4 py-10">
        <form onSubmit={handleSubmit} className="glass-panel-strong w-full max-w-md p-8">
          <p className="text-sm uppercase tracking-[0.3em] text-slate-500 dark:text-slate-400">Welcome back</p>
          <h2 className="mt-3 font-display text-3xl font-semibold">Sign in to continue</h2>

          <div className="mt-8 space-y-5">
            <label className="block">
              <span className="mb-2 block text-sm font-semibold">Email</span>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(event) => setFormData((current) => ({ ...current, email: event.target.value }))}
                className="w-full rounded-2xl border border-slate-300/70 bg-white/70 px-4 py-3 outline-none transition focus:border-cyan-400 dark:border-slate-700 dark:bg-slate-900/60"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-semibold">Password</span>
              <input
                type="password"
                required
                value={formData.password}
                onChange={(event) => setFormData((current) => ({ ...current, password: event.target.value }))}
                className="w-full rounded-2xl border border-slate-300/70 bg-white/70 px-4 py-3 outline-none transition focus:border-cyan-400 dark:border-slate-700 dark:bg-slate-900/60"
              />
            </label>
          </div>

          {error ? <p className="mt-4 text-sm font-semibold text-rose-500">{error}</p> : null}

          <button
            type="submit"
            disabled={submitting}
            className="mt-8 w-full rounded-2xl bg-slate-900 px-4 py-3 font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-70 dark:bg-cyan-400 dark:text-slate-950"
          >
            {submitting ? "Signing in..." : "Login"}
          </button>

          <p className="mt-6 text-sm text-slate-500 dark:text-slate-300">
            Need an account?{" "}
            <Link className="font-semibold text-cyan-600 dark:text-cyan-300" to="/register">
              Register here
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export default LoginPage;

