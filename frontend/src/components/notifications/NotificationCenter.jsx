function NotificationCenter({ notifications, onDismiss }) {
  if (!notifications.length) {
    return null;
  }

  return (
    <div className="fixed right-4 top-4 z-50 flex w-full max-w-sm flex-col gap-3">
      {notifications.map((notification) => (
        <div
          key={notification.id}
          className="glass-panel-strong border-l-4 border-l-cyan-400 p-4 shadow-2xl shadow-slate-900/20"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-display text-sm font-semibold">{notification.title}</p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">{notification.message}</p>
            </div>
            <button
              type="button"
              className="text-slate-400 transition hover:text-slate-700 dark:hover:text-slate-100"
              onClick={() => onDismiss(notification.id)}
            >
              x
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export default NotificationCenter;

