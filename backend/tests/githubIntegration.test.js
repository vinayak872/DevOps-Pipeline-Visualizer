const request = require("supertest");

const app = require("../app");

describe("GitHub Actions integration endpoint", () => {
  const originalToken = process.env.GITHUB_ACTIONS_INGEST_TOKEN;

  afterEach(() => {
    if (typeof originalToken === "string") {
      process.env.GITHUB_ACTIONS_INGEST_TOKEN = originalToken;
    } else {
      delete process.env.GITHUB_ACTIONS_INGEST_TOKEN;
    }
  });

  it("returns 503 when the integration token is not configured", async () => {
    delete process.env.GITHUB_ACTIONS_INGEST_TOKEN;

    const response = await request(app).post("/api/integrations/github/actions").send({});

    expect(response.statusCode).toBe(503);
    expect(response.body.message).toBe("GitHub Actions ingestion is not configured");
  });

  it("returns 401 when the integration token is invalid", async () => {
    process.env.GITHUB_ACTIONS_INGEST_TOKEN = "correct-secret";

    const response = await request(app)
      .post("/api/integrations/github/actions")
      .set("x-visualizer-key", "wrong-secret")
      .send({});

    expect(response.statusCode).toBe(401);
    expect(response.body.message).toBe("Invalid integration token");
  });

  it("validates the event payload after authentication", async () => {
    process.env.GITHUB_ACTIONS_INGEST_TOKEN = "correct-secret";

    const response = await request(app)
      .post("/api/integrations/github/actions")
      .set("x-visualizer-key", "correct-secret")
      .send({});

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Validation failed");
  });
});
