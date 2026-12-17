# Jenkins CI (local, Docker)

Everything is code: `Dockerfile` + `plugins.txt` build the controller, `casc.yaml` configures it
(users, credentials, the `AutoSenseLK` multibranch job), and `/Jenkinsfile` is the pipeline.

## Start / stop
```powershell
cd jenkins
copy .env.example .env    # then fill in the password and GitHub PAT
docker compose up -d --build
docker compose down       # stop (data kept in volumes)
docker compose down -v    # wipe everything, rebuild from code
```
Open http://localhost:8080 and log in with `JENKINS_ADMIN_ID` / `JENKINS_ADMIN_PASSWORD` from `.env`.

## How builds trigger
The multibranch job scans GitHub every 5 minutes and builds `main`, `Dev` and every pull request
whose code contains a `Jenkinsfile`. Results are posted back to GitHub as commit statuses.
GitHub webhooks can't reach localhost; to get instant builds, forward them with smee.io or ngrok
to `http://localhost:8080/github-webhook/`.

## Pipeline stages
1. **Secret scan**: gitleaks over the full git history.
2. **Build & Test** (parallel):
   - Backend: ruff (syntax / undefined names), pytest against throwaway Mongo + Redis containers, pip-audit.
   - Frontend and Admin dashboard: `npm ci`, lint, build, `npm audit` on production dependencies; `dist/` is archived.

## Changing Jenkins
Edit `casc.yaml` or `plugins.txt`, then `docker compose up -d --build`. UI changes are overwritten on restart.
