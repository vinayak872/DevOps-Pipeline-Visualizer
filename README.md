# DevOps Pipeline Visualizer

DevOps Pipeline Visualizer is a full-stack CI/CD monitoring platform that combines interactive pipeline design, live build execution updates, analytics dashboards, MongoDB-backed build logs, and production delivery assets in one repository.

## Highlights

- JWT authentication with admin and user roles
- Interactive pipeline builder powered by React Flow
- Realtime pipeline status, stage progress, and notifications via Socket.io
- Realtime GitHub Actions ingestion for external repositories
- Dashboard metrics for pipeline health and recent build activity
- Analytics for success rate, failure rate, build duration, and deployment frequency
- MongoDB-backed build history and searchable logs
- Production Dockerfiles, Docker Compose, Nginx reverse proxy, and GitHub Actions CI/CD

## Tech Stack

- Frontend: React, Vite, Tailwind CSS, React Flow, Chart.js, Axios, React Router, Socket.io Client
- Backend: Node.js, Express, MongoDB Atlas, Mongoose, JWT, Socket.io, Winston
- DevOps: Docker, Docker Compose, Nginx, GitHub Actions

## Project Structure

```text
devops-pipeline-visualizer/
├── frontend/
├── backend/
├── nginx/
├── .github/workflows/
├── docker-compose.yml
└── README.md
```

## Local Setup

### 1. Configure environment files

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Update `backend/.env` with your MongoDB Atlas connection string and JWT secret.

If you want to receive live GitHub Actions updates from another repository, also set:

```bash
GITHUB_ACTIONS_INGEST_TOKEN=replace-with-a-long-random-secret
```

### 2. Install dependencies

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 3. Seed sample data

```bash
cd backend
npm run seed
```

Sample credentials:

- Admin: `admin@pipelineviz.dev` / `Admin1234`
- User: `user@pipelineviz.dev` / `User12345`

### 4. Run the application locally

Backend:

```bash
cd backend
npm run dev
```

Frontend:

```bash
cd frontend
npm run dev
```

Default URLs:

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api`

## Docker Deployment

### Build and run with Docker Compose

```bash
docker compose up --build
```

Services:

- Frontend with Nginx: `http://localhost`
- Backend API: `http://localhost:5000/api`

## API Overview

Base URL: `/api`

- `POST /auth/register`
- `POST /auth/login`
- `GET /auth/me`
- `GET /dashboard/overview`
- `GET /analytics/overview`
- `GET /pipelines`
- `POST /pipelines`
- `GET /pipelines/:id`
- `PATCH /pipelines/:id`
- `DELETE /pipelines/:id`
- `POST /pipelines/:id/execute`
- `GET /pipelines/:id/builds`
- `GET /builds`
- `GET /builds/:id`
- `GET /builds/:id/logs`

Full OpenAPI documentation lives at `backend/docs/openapi.yaml`.

## Realtime Events

Socket.io events emitted by the backend:

- `build:stage-update`
- `build:status-update`
- `build:log`
- `notification`

Clients can subscribe to a pipeline room with `pipeline:subscribe` and leave with `pipeline:unsubscribe`.

## GitHub Actions Integration

You can connect this project or a separate GitHub repository to this visualizer in real time by sending workflow job updates to:

```text
POST /api/integrations/github/actions
```

The backend will create or update builds, store logs, and broadcast live status changes over Socket.io.

To wire a GitHub repository into the visualizer, add these repository secrets:

- `VISUALIZER_URL`: your backend base URL, for example `https://your-visualizer.example.com/api`
- `VISUALIZER_TOKEN`: must match `GITHUB_ACTIONS_INGEST_TOKEN` in the visualizer backend
- `VISUALIZER_PIPELINE_ID`: the pipeline id that should receive the updates

For this repo’s workflow, the live stage labels are:

- `Frontend Quality`
- `Backend Quality`
- `Deploy`

Once configured, pushes to `main` will stream updates into the visualizer during the GitHub Actions run.

See the chat app example in [docs/github-actions-chat-app.md](docs/github-actions-chat-app.md).

## Scripts

Backend:

- `npm run dev`
- `npm start`
- `npm run build`
- `npm test`
- `npm run seed`

Frontend:

- `npm run dev`
- `npm run build`
- `npm run preview`
- `npm test`

## CI/CD Pipeline

The GitHub Actions workflow in `.github/workflows/ci-cd.yml` does the following:

- Installs frontend and backend dependencies
- Runs tests
- Builds frontend and backend artifacts
- Builds Docker images
- Pushes Docker images when Docker Hub secrets are available
- Deploys through SSH when deployment secrets are configured

Required GitHub secrets for full automation:

- `DOCKERHUB_USERNAME`
- `DOCKERHUB_TOKEN`
- `DEPLOY_HOST`
- `DEPLOY_USER`
- `DEPLOY_SSH_KEY`
- `DEPLOY_PATH`

## Architecture Notes

- Role-based access is enforced both in the backend middleware and the frontend UI.
- Pipeline execution is simulated server-side to demonstrate stage progression, log persistence, and live updates.
- Build analytics are computed from MongoDB records and returned as dashboard-ready aggregates.
- Nginx serves the Vite production build and proxies API and websocket traffic to the backend service.

## Testing

- Backend tests: `backend/tests/health.test.js`
- Frontend tests: `frontend/src/utils/metrics.test.js`

## Future Enhancements

- Persist notification history in a dedicated collection
- Add pipeline templates and environment promotion rules
- Integrate real CI providers such as GitHub Actions, GitLab CI, or Jenkins
