const request = require("supertest");

const app = require("../app");

describe("Health endpoint", () => {
  it("returns API health metadata", async () => {
    const response = await request(app).get("/api/health");

    expect(response.statusCode).toBe(200);
    expect(response.body.status).toBe("ok");
    expect(response.body.service).toBe("devops-pipeline-visualizer-backend");
  });
});
