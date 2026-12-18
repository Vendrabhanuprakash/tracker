# GameForge HQ — independent hosting edition

A private, single-owner game development workspace with 13 modules: portfolio, tasks, publishing, qualification, analytics history, mobile readiness, release gates, builds, ideas, challenges, asset metadata, showcase and backups.

## Run on Render (Node 22 or newer)

- Build command: `npm ci --include=dev && npm run build`
- Start command: `npm start`
- HTTP health check: `/healthz`
- Runtime environment variables (set privately in the hosting dashboard):
  - `DATABASE_URL`: PostgreSQL connection string (for example, a Neon database with TLS enabled).
  - `STUDIO_PASSWORD`: a unique strong owner password, at least 12 characters.
- No account or password is hardcoded. Login and private image uploads are served by the Node backend.
- The app automatically creates its own two PostgreSQL tables. Use a separate database for this app.
- A free Render instance sleeps after inactivity and its disk is temporary. All workspace metadata and uploaded images are stored in PostgreSQL, not on the Render disk. External database quotas and plans apply.
- A public repository is safe to inspect because it contains no personal workspace records and no secrets.

## Move from the ChatGPT-hosted edition

1. Open the existing workspace and choose **Data & Backup → Export JSON**.
2. Sign in to this app. Choose **Data & Backup → Import backup** and select the exported file. Import merges without replacing existing entries.
3. Re-upload game cover images and screenshots; a metadata-only backup contains media IDs but no binary files.
4. Keep the old site and original backup unchanged until the new data and images have been checked.

Playgama statistics require manual reporting. The independent edition does not expose the ChatGPT-hosted MCP connection.

## Local test

```sh
npm ci
npm run build
npm test
STUDIO_PASSWORD='replace-with-your-own-strong-password' LOCAL_DB=./dev.sqlite npm start
```

Open localhost:3000. SQLite is for local development only; Render requires an external database. The workspace uses revision checks to prevent one device from overwriting a newer change. Password-protected session cookies are HTTP-only and production cookies are Secure.

Backup records regularly, and retain copies of uploaded images outside the service.
