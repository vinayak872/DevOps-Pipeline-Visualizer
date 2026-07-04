import { useEffect, useState } from "react";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { getIntegrationConfig, upsertIntegrationConfig } from "../../services/integrationService";
import { getPipelines } from "../../services/pipelineService";

function generateToken() {
  return Array.from(crypto.getRandomValues(new Uint8Array(24)))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function IntegrationsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [token, setToken] = useState("");
  const [pipelineId, setPipelineId] = useState("");
  const [pipelines, setPipelines] = useState([]);
  const [repos, setRepos] = useState([]);
  const [loadingRepos, setLoadingRepos] = useState(false);

  useEffect(() => {
    let ignore = false;

    const load = async () => {
      setLoading(true);

      try {
        const [configResp, pipelinesResp] = await Promise.all([getIntegrationConfig(), getPipelines({ page: 1, limit: 200 })]);

        if (ignore) return;

        if (configResp.config) {
          setToken(configResp.config.token || "");
          setPipelineId(configResp.config.pipelineId || "");
        }

        setPipelines(pipelinesResp.pipelines || []);
      } catch (err) {
        if (!ignore) setError(err.response?.data?.message || "Unable to load integration settings");
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    load();

    return () => {
      ignore = true;
    };
  }, []);

  const handleGenerate = () => {
    try {
      const newToken = generateToken();
      setToken(newToken);
    } catch (err) {
      setError("Unable to generate a token in this browser");
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError("");

    try {
      await upsertIntegrationConfig({ token, pipelineId: pipelineId || undefined });
      setSaving(false);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save settings");
      setSaving(false);
    }
  };

  const handleFetchRepos = async () => {
    setLoadingRepos(true);
    try {
      const { repos: r } = await getGitHubRepos();
      setRepos(Array.isArray(r) ? r : []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to list GitHub repositories");
    } finally {
      setLoadingRepos(false);
    }
  };

  const handleCreateWebhook = async (fullName) => {
    setError("");
    const [owner, repo] = fullName.split("/");
    try {
      await createRepoWebhook(owner, repo);
      setError("Webhook created successfully");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create webhook");
    }
  };

  if (loading) return <LoadingSpinner label="Loading integration settings" />;

  return (
    <div className="space-y-6">
      <section className="glass-panel p-6">
        <h2 className="font-display text-2xl font-semibold">GitHub Actions Integration</h2>
        <p className="mt-2 text-sm text-slate-500">Manage the ingest token and map a pipeline for incoming GitHub Actions events.</p>

        {error ? <p className="mt-4 text-sm text-rose-500">{error}</p> : null}

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-sm font-semibold">Ingest Token</label>
            <div className="mt-2 flex gap-2">
              <input value={token} onChange={(e) => setToken(e.target.value)} className="w-full rounded-md border px-3 py-2" />
              <button type="button" onClick={handleGenerate} className="rounded-md bg-slate-900 px-3 py-2 text-white">Generate</button>
            </div>
            <p className="mt-2 text-xs text-slate-500">Keep this secret. Use it from your GitHub workflows as the `VISUALIZER_TOKEN` secret.</p>
          </div>

          <div>
            <label className="block text-sm font-semibold">Target Pipeline</label>
            <select value={pipelineId || ""} onChange={(e) => setPipelineId(e.target.value)} className="mt-2 w-full rounded-md border px-3 py-2">
              <option value="">(none)</option>
              {pipelines.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </select>
            <p className="mt-2 text-xs text-slate-500">Optional: map incoming runs into a specific pipeline.</p>
          </div>
        </div>

        <div className="mt-6">
          <button type="button" onClick={handleSave} disabled={saving} className="rounded-full bg-cyan-600 px-5 py-2 text-white">
            {saving ? "Saving..." : "Save settings"}
          </button>
        </div>

        <div className="mt-6">
          <h3 className="font-semibold">GitHub integration</h3>
          <p className="mt-2 text-sm text-slate-500">Connect your GitHub account to create repository webhooks automatically.</p>

          <div className="mt-3 flex gap-3">
            <a
              href="/api/integrations/github/oauth/start"
              className="rounded-md bg-slate-900 px-3 py-2 text-white"
            >
              Connect GitHub
            </a>
            <button type="button" onClick={handleFetchRepos} disabled={loadingRepos} className="rounded-md border px-3 py-2">
              {loadingRepos ? "Loading repos..." : "List repositories"}
            </button>
          </div>

          {repos.length ? (
            <div className="mt-4 space-y-2">
              {repos.map((r) => (
                <div key={r.full_name} className="flex items-center justify-between rounded border p-2">
                  <div>
                    <div className="font-semibold">{r.full_name}</div>
                    <div className="text-xs text-slate-500">{r.private ? "Private" : "Public"}</div>
                  </div>
                  <div>
                    <button type="button" onClick={() => handleCreateWebhook(r.full_name)} className="rounded-md bg-cyan-600 px-3 py-2 text-white">
                      Create webhook
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <div className="mt-6 text-sm text-slate-500">
          <p className="font-semibold">Example GitHub Actions secrets</p>
          <pre className="mt-2 rounded bg-slate-100 p-3 text-xs">VISUALIZER_URL: https://your-visualizer.example.com/api
VISUALIZER_TOKEN: (copy above token)
VISUALIZER_PIPELINE_ID: (pipeline id from the visualizer)</pre>
        </div>
      </section>
    </div>
  );
}

export default IntegrationsPage;
