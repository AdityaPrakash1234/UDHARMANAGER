UDHARMANAGER
Simple Khata. Clear Hisab.

UDHARMANAGER is a digital ledger platform for local shopkeepers and their customers. Shopkeepers can record Udhar and payments, track balances, and manage customer ledgers. Customers can securely view their approved shop-wise ledger history.
Features
- Separate registration and login for shopkeepers and customers
- Shop profile and customer management
- Udhar and payment recording (Cash / UPI)
- Outstanding and advance balance tracking
- Customer ledger access requests with shopkeeper approval
- Transaction history, audit records, and in-app notifications
- Role-based access: customers have read-only ledger access
Tech Stack
- Frontend: Next.js, React, TypeScript, Tailwind CSS
- Backend: Python, Flask, SQLAlchemy, Alembic
- Database: Supabase PostgreSQL
- Authentication: JWT and password hashing
- Testing: Pytest, TypeScript checks
- 
Project Structure
UDHARMANAGER/
├── frontend/       # Next.js application
├── backend/        # Flask REST API
├── database/       # SQL schema and seed files
├── docs/           # API, architecture and database docs
├── README.md
└── start-dev.ps1

Team
Member	Responsibility
Aditya	Authentication & shared foundation
Vansh	Customer portal & ledger access
John	Shopkeeper & customer management
Sonu	Transactions, balance & notifications
