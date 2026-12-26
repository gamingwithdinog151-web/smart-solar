# Deploying SmartSolar (LG-15) to Render

SmartSolar is configured as a **single free Render Web Service** where **FastAPI** serves both the NumPy API (`/api/*`) and the built **React + Vite** frontend (`frontend/dist`) from one URL — no CORS setup or second service needed.

## Files Added for Render
- `render.yaml` — One-click Render Blueprint configuration
- `build.sh` — Installs `requirements-render.txt` and builds `frontend/dist`
- `requirements-render.txt` — Lightweight production dependencies (`numpy`, `fastapi`, `uvicorn[standard]`, `pydantic`)
- `.gitignore` — Excludes `.venv/`, `node_modules/`, `frontend/dist/`, and the separate `ScreenAI/` desktop app
- `api.py` — Serves `/api/*` and falls back to `frontend/dist/index.html` for the SPA

## Steps to Push & Deploy

### 1. Push to GitHub
```powershell
cd C:\Users\freef\Downloads\freefall\SmartSolar
git init
git add .
git commit -m "Prepare SmartSolar LG-15 for Render deployment"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
git push -u origin main
```

### 2. Deploy on Render
1. Go to https://dashboard.render.com
2. Click **New + → Blueprint** (or **New + → Web Service**).
3. Connect your GitHub repository.
4. If using **Blueprint**, Render automatically reads `render.yaml` and deploys everything!
5. If creating a **Web Service** manually, use:
   - **Runtime:** Python 3
   - **Build Command:** `chmod +x build.sh && ./build.sh`
   - **Start Command:** `uvicorn api:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path:** `/api/health`

Your live site will be available at `https://<your-service-name>.onrender.com`.

## Verify Locally (Single-Service Production Mode)
```powershell
.\.venv\Scripts\python.exe -m uvicorn api:app --host 127.0.0.1 --port 8000
```
Open http://127.0.0.1:8000 (API + built React UI served together).
