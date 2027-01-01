# LensFlow — AI-Powered Photography Studio SaaS

Stage 1 & Stage 2 MVP built from the **AI-Powered Photography Studio SaaS** Product Architecture Blueprint.

- **Firebase Project**: `lensflow-in-2027` (Display name: `LensFlow`)
- **Database (Now)**: Cloud Firestore **Standard** edition (`asia-south1` Mumbai) + Firebase Auth + Firebase Storage
- **Database (Later)**: Clean Repository abstraction (`web/src/lib/repositories/`) ready to swap to PostgreSQL / Cloud SQL without rewriting UI or business logic.
- **Brand Config**: Single source of truth in `web/src/config/brand.ts`

## Project Structure

```
.
├── firebase.json            # Auth, Firestore & Storage config
├── firestore.rules          # Multi-tenant security rules (authored by firestore-rules-author)
├── firestore.indexes.json   # Composite query indexes
├── storage.rules            # Tenant- & event-scoped private media rules
├── web/                     # Next.js + TypeScript web application
│   └── src/
│       ├── config/brand.ts
│       ├── lib/domain/      # Normalized SQL-friendly types & RBAC permissions
│       ├── lib/repositories/# Repository interfaces + Firebase adapter
│       ├── lib/storage/     # Resumable media upload adapter
│       ├── lib/auth/        # AuthContext + multi-studio workspace switcher
│       └── app/             # Landing, Auth, Onboarding, Dashboard, Events, QR, Team, Audit, Settings, Guest /g/[token]
└── ai-worker/               # Python FastAPI async worker (Stage 2 validation + Stage 3/4 AI hooks)
```

## Quick Start

### 1. Web App
```bash
cd web
npm run dev
```
Open `http://localhost:3000`.

### 2. AI Worker Service (optional for Stage 2, ready for Stage 3/4)
```bash
cd ai-worker
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

## One-time Firebase Console Enablement
Because `lensflow-in-2027` is a brand-new project, enable these APIs once in the Firebase Console:
1. **Cloud Firestore**: https://console.firebase.google.com/project/lensflow-in-2027/firestore (Create Database → Standard → `asia-south1` Mumbai)
2. **Authentication**: https://console.firebase.google.com/project/lensflow-in-2027/authentication (Enable Email/Password & Google Sign-In)
3. **Storage**: https://console.firebase.google.com/project/lensflow-in-2027/storage (Create private bucket)

Then deploy rules, indexes, and auth providers:
```bash
npx -y firebase-tools@latest deploy --only firestore,storage,auth --project lensflow-in-2027
```

## Future Migration: Firebase → PostgreSQL / Cloud SQL
1. Export flat top-level Firestore collections (`users`, `studios`, `memberships`, `events`, `event_qrs`, `media_assets`, `consent_records`, `audit_logs`) — all already carry `studio_id`, `event_id`, UUID string IDs, and ISO-8601 UTC timestamps.
2. Implement `DataRepositories` in `web/src/lib/repositories/postgres/index.ts`.
3. Change `NEXT_PUBLIC_DATA_PROVIDER=postgres` in `web/.env.local`.
