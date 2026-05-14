# Conversation Notes - AI Services Integration

## Request

The project already implemented an AI Retail Store Assistant, but the AI services were not fully connected to the backend and frontend. The requested work was to correct the AI services, connect them through the backend and frontend, and document what changed and why.

## What I Changed

### 1. Made the Python AI gateway usable

- Updated `ai-services/api-gateway/main.py` so AI endpoints accept clear JSON request bodies and return frontend-ready response fields.
- Added richer responses for:
  - demand forecasting,
  - multilingual voice assistant queries,
  - crowd congestion analysis,
  - shelf detection.
- Fixed the Python import issue by adding an importable `ai-services/shelf_analysis/` package. The gateway was importing `shelf_analysis`, but the existing folder was named `shelf-analysis`, which Python cannot import as a normal module.

Why: the AI gateway should behave like a real microservice boundary. The backend can now call stable endpoints instead of depending on mocked frontend-only logic.

### 2. Added a backend AI gateway client

- Added `backend/src/services/aiGateway.service.ts`.
- Centralized all calls from Express to FastAPI:
  - `GET /health`
  - `POST /api/v1/voice-assistant`
  - `POST /api/v1/demand-forecast`
  - `POST /api/v1/shelf-detection`
  - `GET /api/v1/crowd-analysis`
- Added timeout handling and consistent AI gateway errors.

Why: the backend should be the integration hub. The frontend should not call Python services directly because that spreads service URLs, error handling, and security concerns into the browser layer.

### 3. Connected backend routes to AI services

- Updated `backend/src/routes/voice.routes.ts`:
  - added `POST /api/v1/voice`,
  - forwards assistant queries to FastAPI,
  - stores the interaction in `VoiceQuery`.
- Updated `backend/src/routes/ai.routes.ts`:
  - added `GET /api/v1/ai/health`,
  - added `POST /api/v1/ai/demand-forecast`,
  - added `POST /api/v1/ai/shelf-detection`,
  - stores AI predictions in `AiPrediction`.
- Updated `backend/src/routes/crowd.routes.ts`:
  - returns frontend-friendly crowd fields,
  - falls back to AI crowd analysis if database records are empty.
- Updated `backend/src/routes/inventory.routes.ts`:
  - returns flattened inventory fields like `sku`, `name`, `category`, `capacity`, and `price`,
  - still includes nested `product` and `shelf` for detailed pages.

Why: the frontend pages were expecting data shapes that did not match raw Prisma records. These route changes make the API usable by the existing UI without forcing every component to understand backend database nesting.

### 4. Connected frontend pages to backend-backed AI

- Updated `frontend/lib/api.ts` so `NEXT_PUBLIC_API_URL` works whether it is set to:
  - `http://localhost:5000`
  - or `http://localhost:5000/api/v1`
- Updated analytics demand forecasting to call `POST /api/v1/ai/demand-forecast`.
- Updated dashboard socket import to avoid `require()` and satisfy the Next/TypeScript build.
- Added TypeScript shapes for inventory, crowd, restocking, and vision data.
- Fixed a React Three Fiber typed geometry issue in `frontend/components/three/ThreeBackground.tsx`.
- Set the Next 16 Turbopack root in `frontend/next.config.ts` after checking the local Next docs.
- Replaced render-time random number generation in Three.js components with deterministic seeded values so React lint purity rules pass.
- Tightened security, sustainability, crowd, inventory, restocking, and vision page data types so the app builds cleanly under strict TypeScript.

Why: this makes the frontend consume backend APIs consistently and removes build-blocking type issues introduced by the stricter Next 16/React 19 toolchain.

## Current Data Flow

```text
Frontend Dashboard / Assistant / Analytics
        |
        v
Express Backend /api/v1/*
        |
        v
FastAPI AI Gateway
        |
        v
Mocked AI inference modules
```

For persisted interactions:

```text
Voice query -> Backend -> FastAPI -> Backend saves VoiceQuery -> Frontend receives response
Demand/shelf AI -> Backend -> FastAPI -> Backend saves AiPrediction -> Frontend receives response
```

## Verification

- `backend`: `npm run build` passes.
- `frontend`: `npm run build` passes.
- `frontend`: `npm run lint` exits successfully with warnings only.
- `backend`: `npx prisma validate` passes.
- `ai-services`: Python compile check passes.
- `ai-services`: gateway import and endpoint checks pass inside the local virtual environment.

## Notes

- The AI models are still simulated, but the service contract is now real and replaceable.
- Existing local files such as `.env`, `backend/.env`, `ai-services/venv/`, and the root `package-lock.json` were already present or modified before this work and were not intentionally changed as part of the integration.
- Docker setup still references Dockerfiles under a missing `docker/` directory. That is separate from this AI connection work.
