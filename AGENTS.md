# Repository Guidelines

## Project Structure & Module Organization
This repository contains two apps:
- `image-metadata-cleaner-ui/`: React + Vite frontend. Source lives in `src/`, with reusable UI in `src/components/`, domain helpers in `src/utils/`, and constants in `src/constants/`. Build output is written to `dist/`.
- `image-metadata-cleaner-backend/`: Python + FastAPI backend. Application code lives in `app/`, with service logic in `app/services/`, persistence in `app/db/`, request/response schemas in `app/schemas/`, and ORM-style models in `app/models/`.
- `UX/`: design notes and reference assets.
- `storage/` (backend): runtime files such as `originals/`, `cleaned/`, `thumbnails/`, and `tmp/`.

## Build, Test, and Development Commands
Frontend:
- `cd image-metadata-cleaner-ui && npm install`: install dependencies.
- `npm run dev`: start the Vite dev server at `http://localhost:5173`.
- `npm run build`: create a production bundle in `dist/`.
- `npm run preview`: preview the production build locally.

Backend:
- `cd image-metadata-cleaner-backend && pip install -r requirements.txt`: install Python dependencies.
- `uvicorn app.main:app --reload --port 8000`: run the API locally.
- Open `http://127.0.0.1:8000/docs` to inspect the generated FastAPI docs.

## Coding Style & Naming Conventions
Use the existing style in each stack:
- Frontend: ES modules, React function components, 2-space indentation, lowercase file names for utilities, and `PascalCase` for components.
- Backend: Python 3.11+, 4-space indentation, `snake_case` for modules, functions, and variables.
- Keep generated files out of hand edits. Do not modify `dist/` or `storage/` outputs directly.

## Testing Guidelines
No automated test suite is checked in yet. If you add tests, place them near the code they cover and keep names descriptive, such as `app/services/test_clean_service.py` or `src/components/ImageList.test.jsx`. Before opening a PR, run the relevant frontend build and backend startup check at minimum.

## Commit & Pull Request Guidelines
No Git history is available in this workspace, so there is no enforced commit convention to mirror. Use short, imperative commit subjects, for example `Add metadata preview panel`.
For pull requests, include:
- a summary of what changed and why,
- screenshots or short recordings for UI changes,
- setup or migration notes,
- links to related issues when available.

## Configuration & Runtime Notes
The backend depends on ExifTool for metadata extraction and cleanup. On Windows, place `exiftool.exe` in the backend root or ensure it is on `PATH`. Treat `storage/` as runtime data, not source control content.

## Local Startup
Use `start-all.bat` from the repository root to launch the backend and frontend together. It starts the backend with `G:\conda_envs\image-metadata-cleaner-backend` and opens the frontend at `http://localhost:5173`.
