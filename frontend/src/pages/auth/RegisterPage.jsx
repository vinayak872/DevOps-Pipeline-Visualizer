import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { extractApiErrorMessages } from "../../utils/apiErrors";

const passwordRules = [
  "At least 8 characters",
  "At least 1 uppercase letter",
  "At least 1 number"
];

const getPasswordValidationMessages = (password) => {
  const validationMessages = [];

  if (password.length < 8) {
    validationMessages.push("Password must be at least 8 characters long");
  }

  if (!/[A-Z]/.test(password)) {
    validationMessages.push("Password must contain at least one uppercase letter");
  }

  if (!/[0-9]/.test(password)) {
    validationMessages.push("Password must contain at least one number");
  }

  return validationMessages;
};

function RegisterPage() {
  const { isAuthenticated, register } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: ""
  });
  const [errors, setErrors] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setErrors([]);

    const passwordValidationMessages = getPasswordValidationMessages(formData.password);

    if (passwordValidationMessages.length > 0) {
      setErrors(passwordValidationMessages);
      setSubmitting(false);
      return;
    }

    try {
      await register(formData);
      navigate("/dashboard", { replace: true });
    } catch (requestError) {
      setErrors(extractApiErrorMessages(requestError, "Unable to register"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <form onSubmit={handleSubmit} className="glass-panel-strong w-full max-w-lg p-8">
        <p className="text-sm uppercase tracking-[0.3em] text-cyan-600 dark:text-cyan-300">Create account</p>
        <h1 className="mt-3 font-display text-4xl font-semibold">Launch your release workspace</h1>
        <p className="mt-3 text-slate-500 dark:text-slate-300">
          The first account registered in an empty database becomes an admin automatically.
        </p>

        <div className="mt-8 grid gap-5">
          <label className="block">
            <span className="mb-2 block text-sm font-semibold">Name</span>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(event) => setFormData((current) => ({ ...current, name: event.target.value }))}
              className="w-full rounded-2xl border border-slate-300/70 bg-white/70 px-4 py-3 outline-none transition focus:border-cyan-400 dark:border-slate-700 dark:bg-slate-900/60"
            />
          </label>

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
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-300">
              Password should have: {passwordRules.join(", ")}.
            </p>
          </label>
        </div>

        {errors.length ? (
          <div className="mt-4 rounded-2xl border border-rose-300/60 bg-rose-500/10 px-4 py-3 text-sm text-rose-600 dark:border-rose-800 dark:text-rose-300">
            <p className="font-semibold">Please fix the following:</p>
            <ul className="mt-2 list-disc pl-5">
              {errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className="mt-8 w-full rounded-2xl bg-slate-900 px-4 py-3 font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-70 dark:bg-cyan-400 dark:text-slate-950"
        >
          {submitting ? "Creating account..." : "Register"}
        </button>

        <p className="mt-6 text-sm text-slate-500 dark:text-slate-300">
          Already registered?{" "}
          <Link className="font-semibold text-cyan-600 dark:text-cyan-300" to="/login">
            Go to login
          </Link>
        </p>
      </form>
    </div>
  );
}

export default RegisterPage;
