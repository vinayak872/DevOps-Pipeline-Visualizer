# GitHub Actions Realtime Setup For A Chat App

This visualizer can now ingest live updates from a separate GitHub Actions workflow.

## 1. Prepare the visualizer backend

Set a shared secret in the visualizer backend:

```bash
GITHUB_ACTIONS_INGEST_TOKEN=replace-with-a-long-random-secret
```

Make sure the backend is reachable from GitHub Actions.

- Local development: expose the backend with a tunnel such as `ngrok` or `cloudflared`
- Deployed environment: use your public backend URL directly

The ingestion endpoint is:

```text
POST /api/integrations/github/actions
```

## 2. Build a pipeline for your chat app

Create a pipeline in the visualizer and rename stages so they match your GitHub Actions jobs exactly.

Recommended labels:

- `Frontend Build`
- `Backend Build`
- `API Tests`
- `Socket Tests`
- `Security Scan`
- `Deploy`

Use the stage types like this:

- `build`: Frontend Build, Backend Build
- `test`: API Tests, Socket Tests
- `security`: Security Scan
- `deploy`: Deploy

Keep each stage label unique.

## 3. Add secrets to the chat app repository

In the chat app GitHub repository, add these repository secrets:

- `VISUALIZER_URL`
- `VISUALIZER_TOKEN`
- `VISUALIZER_PIPELINE_ID`

Example values:

- `VISUALIZER_URL`: `https://your-visualizer.example.com/api`
- `VISUALIZER_TOKEN`: same value as `GITHUB_ACTIONS_INGEST_TOKEN`
- `VISUALIZER_PIPELINE_ID`: the pipeline id from the visualizer URL

## 4. Example workflow

```yaml
name: chat-app-ci

on:
  push:
    branches: [main]
  workflow_dispatch:

env:
  VISUALIZER_URL: ${{ secrets.VISUALIZER_URL }}
  VISUALIZER_TOKEN: ${{ secrets.VISUALIZER_TOKEN }}
  VISUALIZER_PIPELINE_ID: ${{ secrets.VISUALIZER_PIPELINE_ID }}
  VISUALIZER_RUN_URL: https://github.com/${{ github.repository }}/actions/runs/${{ github.run_id }}

jobs:
  frontend-build:
    name: Frontend Build
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Notify stage start
        run: |
          curl -sS -X POST "$VISUALIZER_URL/integrations/github/actions" \
            -H "Content-Type: application/json" \
            -H "x-visualizer-key: $VISUALIZER_TOKEN" \
            -d '{
              "pipelineId": "'"$VISUALIZER_PIPELINE_ID"'",
              "runId": "'"${{ github.run_id }}"'",
              "runNumber": '"${{ github.run_number }}"',
              "repository": "'"${{ github.repository }}"'",
              "workflow": "'"${{ github.workflow }}"'",
              "branch": "'"${{ github.ref_name }}"'",
              "commitSha": "'"${{ github.sha }}"'",
              "actor": "'"${{ github.actor }}"'",
              "runUrl": "'"$VISUALIZER_RUN_URL"'",
              "stageLabel": "Frontend Build",
              "status": "running",
              "message": "Frontend build started"
            }'

      - uses: actions/setup-node@v4
        with:
          node-version: 20

      - run: npm ci
        working-directory: frontend

      - run: npm run build
        working-directory: frontend

      - name: Notify stage success
        if: ${{ success() }}
        run: |
          curl -sS -X POST "$VISUALIZER_URL/integrations/github/actions" \
            -H "Content-Type: application/json" \
            -H "x-visualizer-key: $VISUALIZER_TOKEN" \
            -d '{
              "pipelineId": "'"$VISUALIZER_PIPELINE_ID"'",
              "runId": "'"${{ github.run_id }}"'",
              "stageLabel": "Frontend Build",
              "status": "success",
              "message": "Frontend build completed"
            }'

      - name: Notify stage failure
        if: ${{ failure() }}
        run: |
          curl -sS -X POST "$VISUALIZER_URL/integrations/github/actions" \
            -H "Content-Type: application/json" \
            -H "x-visualizer-key: $VISUALIZER_TOKEN" \
            -d '{
              "pipelineId": "'"$VISUALIZER_PIPELINE_ID"'",
              "runId": "'"${{ github.run_id }}"'",
              "stageLabel": "Frontend Build",
              "status": "failed",
              "message": "Frontend build failed"
            }'

  backend-build:
    name: Backend Build
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
        working-directory: backend
      - run: npm run build
        working-directory: backend

  api-tests:
    name: API Tests
    runs-on: ubuntu-latest
    needs: [frontend-build, backend-build]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
        working-directory: backend
      - run: npm test
        working-directory: backend

  socket-tests:
    name: Socket Tests
    runs-on: ubuntu-latest
    needs: [frontend-build, backend-build]
    steps:
      - uses: actions/checkout@v4
      - run: echo "Run websocket integration tests here"

  security-scan:
    name: Security Scan
    runs-on: ubuntu-latest
    needs: [api-tests, socket-tests]
    steps:
      - uses: actions/checkout@v4
      - run: npm audit --audit-level=high
        working-directory: backend

  deploy:
    name: Deploy
    runs-on: ubuntu-latest
    needs: [security-scan]
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v4
      - run: echo "Deploy the chat app here"
```

Repeat the same notify pattern from `Frontend Build` for the other jobs, changing only:

- `stageLabel`
- `status`
- `message`

## 5. What happens in the visualizer

When the workflow runs, the visualizer will:

- create a build for the GitHub run
- update stage colors live through Socket.io
- store build logs in MongoDB
- show the GitHub repository, branch, and run link
- mark the pipeline as success or failed when the stages finish

## 6. Payload shape

Each GitHub Actions callback can send:

```json
{
  "pipelineId": "YOUR_PIPELINE_ID",
  "runId": "1234567890",
  "runNumber": 42,
  "repository": "your-name/chat-app",
  "workflow": "chat-app-ci",
  "branch": "main",
  "commitSha": "abc123",
  "actor": "your-github-user",
  "runUrl": "https://github.com/your-name/chat-app/actions/runs/1234567890",
  "stageLabel": "Frontend Build",
  "status": "running",
  "message": "Frontend build started"
}
```

Use `status` values:

- `running`
- `success`
- `failed`
- `queued` for build-level events without a stage label
