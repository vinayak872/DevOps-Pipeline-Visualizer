import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useSocket } from "../../hooks/useSocket";
import { useTheme } from "../../context/ThemeContext";
import NotificationCenter from "../notifications/NotificationCenter";

const navItems = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/pipelines", label: "Pipelines" },
  { to: "/pipelines/new", label: "Builder", adminOnly: true },
  { to: "/integrations", label: "Integrations", adminOnly: true }
];

function AppShell() {
  const { user, logout } = useAuth();
  const { notifications, dismissNotification } = useSocket();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen">
      <NotificationCenter notifications={notifications} onDismiss={dismissNotification} />

      <div className="flex min-h-screen flex-col lg:flex-row">
        <aside className="border-b border-slate-200/60 bg-white/50 px-5 py-6 backdrop-blur-xl dark:border-slate-800/70 dark:bg-slate-950/20 lg:w-72 lg:border-b-0 lg:border-r">
          <div className="glass-panel-strong grid-pattern p-5">
            <p className="text-sm uppercase tracking-[0.3em] text-cyan-600 dark:text-cyan-300">Mission Control</p>
            <h1 className="mt-3 font-display text-2xl font-semibold">DevOps Pipeline Visualizer</h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-300">
              Monitor release velocity, orchestration flow, and delivery confidence in one place.
            </p>
          </div>

          <nav className="mt-6 flex flex-col gap-2">
            {navItems
              .filter((item) => !item.adminOnly || user?.role === "admin")
              .map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `rounded-2xl px-4 py-3 text-sm font-semibold transition ${
                    isActive
                      ? "bg-slate-900 text-white shadow-lg shadow-slate-900/20 dark:bg-cyan-400 dark:text-slate-950"
                      : "text-slate-600 hover:bg-white/60 dark:text-slate-200 dark:hover:bg-slate-900/50"
                  }`
                }
                >
                  {item.label}
                </NavLink>
              ))}
          </nav>
        </aside>

        <div className="flex-1">
          <header className="sticky top-0 z-20 border-b border-slate-200/60 bg-white/55 backdrop-blur-xl dark:border-slate-800/60 dark:bg-slate-950/20">
            <div className="page-shell flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm uppercase tracking-[0.25em] text-slate-500 dark:text-slate-400">Signed in as</p>
                <p className="font-display text-lg font-semibold">
                  {user?.name} <span className="text-sm text-cyan-600 dark:text-cyan-300">({user?.role})</span>
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  className="rounded-full border border-slate-300/70 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-cyan-400 hover:text-cyan-700 dark:border-slate-700 dark:text-slate-200"
                  onClick={toggleTheme}
                >
                  {theme === "dark" ? "Light mode" : "Dark mode"}
                </button>
                <button
                  type="button"
                  className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700 dark:bg-white dark:text-slate-950"
                  onClick={logout}
                >
                  Logout
                </button>
              </div>
            </div>
          </header>

          <main className="page-shell">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}

export default AppShell;
