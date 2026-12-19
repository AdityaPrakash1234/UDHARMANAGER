# UDHARMANAGER — Four-Member Team Collaboration Guide

The codebase is cleanly partitioned so four team members can work in parallel with minimal merge conflicts.

## Work Package Division

### Member 1: Frontend UI & User Flows
- **Owned Directories**: `frontend/src/app/`, `frontend/src/components/`, `frontend/src/features/`
- **Responsibilities**:
  - Registration & login pages (`/customer/*`, `/shopkeeper/*`)
  - Shopkeeper dashboard, customer ledger view, modals
  - Customer dashboard & read-only shop ledger views
  - Responsive layout & `#171A18` / `#222722` / `#B8E986` design system adherence

### Member 2: Backend Routes, Auth & Security
- **Owned Directories**: `backend/app/routes/`, `backend/app/middleware/`, `backend/app/schemas/`, `backend/app/services/auth_service.py`, `backend/app/utils/security.py`
- **Responsibilities**:
  - Customer & shopkeeper registration/login endpoints
  - Bcrypt hashing, JWT issuance, role-based guards (`@require_auth`)
  - Login rate limiting & CORS configuration
  - Password change flow

### Member 3: Database, Ledger Engine & Core Business Services
- **Owned Directories**: `database/`, `backend/migrations/`, `backend/app/models/`, `backend/app/services/ledger_service.py`, `backend/app/services/transaction_service.py`, `backend/app/services/customer_service.py`, `backend/app/services/link_request_service.py`
- **Responsibilities**:
  - PostgreSQL schema & Alembic migrations
  - Exact `Decimal` balance & advance calculation engine
  - Transaction edit/soft-delete audit logs & row-level locking
  - Manual customer-shopkeeper linking workflow & in-app notifications

### Member 4: Frontend API Integration, Testing & Deployment
- **Owned Directories**: `frontend/src/services/`, `frontend/src/hooks/`, `frontend/src/types/`, `backend/tests/`, `docs/`, `README.md`
- **Responsibilities**:
  - Typed REST client modules (`apiRequest` and domain services)
  - Pytest coverage for ledger math, authorization, linking, and cross-shop isolation
  - TypeScript & Next.js production build verification
  - Render, Vercel, and Supabase deployment configuration

## Shared Contracts

- API request/response contracts are documented in [`docs/API.md`](API.md).
- Shared TypeScript interfaces live in `frontend/src/types/index.ts` and mirror backend serializers in `backend/app/utils/serializers.py`.
- Git workflow: create feature branches (`feat/frontend-...`, `feat/backend-...`, `feat/db-...`) and open PRs into `main` after running `pytest` and `npm run build`.
