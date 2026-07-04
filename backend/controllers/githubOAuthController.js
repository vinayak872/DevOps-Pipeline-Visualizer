const https = require("https");
const querystring = require("querystring");
const crypto = require("crypto");
const asyncHandler = require("../utils/asyncHandler");
const Integration = require("../models/Integration");
const ApiError = require("../utils/ApiError");

const GITHUB_AUTHORIZE_URL = "https://github.com/login/oauth/authorize";
const GITHUB_TOKEN_URL = "https://github.com/login/oauth/access_token";
const GITHUB_API_HOST = "api.github.com";

const startOAuth = (req, res) => {
  const clientId = process.env.GITHUB_OAUTH_CLIENT_ID;
  const redirect = process.env.GITHUB_OAUTH_REDIRECT || `${req.protocol}://${req.get("host")}/api/integrations/github/oauth/callback`;

  if (!clientId) {
    throw new ApiError(500, "GitHub OAuth client id is not configured");
  }

  const state = crypto.randomBytes(12).toString("hex");
  // store state in short-lived cookie to validate callback
  res.cookie("gh_oauth_state", state, { httpOnly: true, sameSite: "lax" });

  const url = `${GITHUB_AUTHORIZE_URL}?${querystring.stringify({ client_id: clientId, redirect_uri: redirect, scope: "repo,admin:repo_hook,workflow", state })}`;

  res.redirect(url);
};

const exchangeCodeForToken = (code, redirect, clientId, clientSecret) =>
  new Promise((resolve, reject) => {
    const postData = querystring.stringify({ client_id: clientId, client_secret: clientSecret, code, redirect_uri: redirect });

    const req = https.request(
      GITHUB_TOKEN_URL,
      { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded", "Content-Length": Buffer.byteLength(postData) } },
      (res) => {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => {
          try {
            const parsed = JSON.parse(data.toString());
            if (parsed.error) {
              reject(new Error(parsed.error_description || parsed.error));
              return;
            }
            resolve(parsed.access_token);
          } catch (err) {
            reject(err);
          }
        });
      }
    );

    req.on("error", reject);
    req.write(postData);
    req.end();
  });

const oauthCallback = asyncHandler(async (req, res) => {
  const { code, state } = req.query;
  const storedState = req.cookies?.gh_oauth_state;

  if (!code || !state || !storedState || state !== storedState) {
    throw new ApiError(400, "Invalid OAuth callback state");
  }

  const clientId = process.env.GITHUB_OAUTH_CLIENT_ID;
  const clientSecret = process.env.GITHUB_OAUTH_CLIENT_SECRET;
  const redirect = process.env.GITHUB_OAUTH_REDIRECT || `${req.protocol}://${req.get("host")}/api/integrations/github/oauth/callback`;

  if (!clientId || !clientSecret) {
    throw new ApiError(500, "GitHub OAuth client credentials are not configured");
  }

  const token = await exchangeCodeForToken(code, redirect, clientId, clientSecret);

  // upsert integration record and store access token
  let config = await Integration.findOne({ name: "github-actions" });

  if (!config) {
    config = await Integration.create({ name: "github-actions", token: crypto.randomBytes(24).toString("hex"), githubAccessToken: token, githubConnectedAt: new Date() });
  } else {
    config.githubAccessToken = token;
    config.githubConnectedAt = new Date();
    await config.save();
  }

  // clear state cookie and redirect to the frontend integrations page
  // `CLIENT_URL` may contain a comma-separated list (dev/prod). Pick the first origin.
  const clientUrlRaw = process.env.CLIENT_URL || "";
  const clientUrl = clientUrlRaw.split(",")[0].trim();
  const frontendRedirect = clientUrl ? `${clientUrl.replace(/\/$/, "")}/integrations` : "/integrations";
  res.clearCookie("gh_oauth_state");
  res.redirect(frontendRedirect);
});

const githubApiRequest = (path, method = "GET", token, body) =>
  new Promise((resolve, reject) => {
    const options = {
      hostname: GITHUB_API_HOST,
      path,
      method,
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "devops-pipeline-visualizer",
        Authorization: `token ${token}`
      }
    };

    const req = https.request(options, (res) => {
      let data = "";
      res.on("data", (d) => (data += d));
      res.on("end", () => {
        try {
          const parsed = JSON.parse(data || "{}");
          resolve(parsed);
        } catch (err) {
          reject(err);
        }
      });
    });

    req.on("error", reject);

    if (body) {
      const payload = JSON.stringify(body);
      req.setHeader("Content-Type", "application/json");
      req.setHeader("Content-Length", Buffer.byteLength(payload));
      req.write(payload);
    }

    req.end();
  });

const listRepos = asyncHandler(async (req, res) => {
  const config = await Integration.findOne({ name: "github-actions" }).lean();

  if (!config?.githubAccessToken) {
    throw new ApiError(400, "GitHub is not connected");
  }

  const repos = await githubApiRequest(`/user/repos?per_page=100`, "GET", config.githubAccessToken);
  res.json({ repos });
});

const createWebhook = asyncHandler(async (req, res) => {
  const { owner, repo } = req.params;
  const config = await Integration.findOne({ name: "github-actions" });

  if (!config?.githubAccessToken) {
    throw new ApiError(400, "GitHub is not connected");
  }

  const secret = crypto.randomBytes(20).toString("hex");

  const body = {
    name: "web",
    active: true,
    events: ["workflow_job", "workflow_run"],
    config: {
      url: `${process.env.VISUALIZER_PUBLIC_URL || `${req.protocol}://${req.get("host")}`}/api/integrations/github/webhook`,
      content_type: "json",
      secret
    }
  };

  const created = await githubApiRequest(`/repos/${owner}/${repo}/hooks`, "POST", config.githubAccessToken, body);

  if (!created || !created.id) {
    throw new ApiError(500, "Unable to create webhook on repository");
  }

  config.githubRepo = `${owner}/${repo}`;
  config.githubWebhookId = created.id;
  config.githubWebhookSecret = secret;
  await config.save();

  res.json({ message: "Webhook created", hook: created });
});

module.exports = {
  startOAuth,
  oauthCallback,
  listRepos,
  createWebhook
};
