# Aditya — Identity, Authentication & Shared Foundation

## Owned module
Customer/shopkeeper registration and login, password security, role-based access, and shared application foundation.

### Authentication files
- `backend/app/models/user.py`, `routes/auth_routes.py`, `schemas/auth_schema.py`, `services/auth_service.py`
- `backend/app/middleware/auth.py`, `backend/app/utils/security.py`
- `frontend/src/app/customer/login/page.tsx`, `customer/register/page.tsx`
- `frontend/src/app/shopkeeper/login/page.tsx`, `shopkeeper/register/page.tsx`
- `frontend/src/components/AuthShell.tsx`, `PasswordInput.tsx`, `ChangePasswordModal.tsx`
- `frontend/src/hooks/useAuth.ts`, `frontend/src/services/authService.ts`

### Shared foundation owned by Aditya
Root files, configuration, package initializers, common utilities, migrations, existing test baseline, database/docs, shared UI primitives, API client, shared types, and global styling.

## Rules
- Keep the existing UI design frozen.
- Never commit real `.env` or `.env.local`, database files, `.venv`, `node_modules`, or `.next`.
- Coordinate shared types, model/route initializers, and schema migrations with the other members.
- The `.env.example` files contain placeholders only. Never share real credentials.
