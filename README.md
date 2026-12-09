# FINVERSE

### Your Money. Your Universe.

FINVERSE is a modern, immersive personal finance management application designed to make tracking, managing, and understanding money more intuitive.

Built around a futuristic cyber-finance experience, FINVERSE combines practical financial tools with an interactive 3D dashboard, real-time financial summaries, and visual analytics.

---

## Features

### Personal Finance Dashboard
- Interactive 3D Money Universe.
- Financial overview with income, expenses, and balance.
- Visual financial statistics and charts.
- Recent transaction activity.
- Savings and budget summaries.

### Transaction Management
- Create, view, edit, and delete transactions.
- Categorize income and expenses.
- Track transaction dates and amounts.
- Automatically update financial summaries.

### Budget Management
- Create budgets by category and period.
- Monitor spending against budget limits.
- Track remaining budget amounts.
- Receive alerts as spending approaches or exceeds budget limits.

### Savings Goals
- Create and manage savings goals.
- Set target amounts and deadlines.
- Record savings contributions.
- Track progress toward financial goals.
- View contribution history.

### Authentication and Security
- User registration and login.
- Session-based authentication.
- CSRF protection.
- Password hashing.
- User-specific financial records.
- Rate limiting on authentication endpoints.
- Security response headers and configurable CORS.

### Responsive Experience
- Designed for desktop and mobile screens.
- Dark cyber-finance interface.
- Interactive 3D elements and financial visualizations.

---

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript |
| Styling | CSS, Tailwind CSS |
| 3D Graphics | Three.js, React Three Fiber, Drei |
| Animation | Framer Motion |
| Charts | Recharts |
| Icons | Lucide React |
| Backend | Python, Flask |
| Database | PostgreSQL |
| ORM | Flask-SQLAlchemy, SQLAlchemy |
| Migrations | Flask-Migrate |
| Authentication | Flask sessions, Flask-Bcrypt |
| Security | Flask-WTF CSRF, Flask-Limiter |
| API Requests | Axios |

---

## Project Structure

```text
FINVERSE/
│
├── backend/
│   ├── app/
│   │   ├── models/
│   │   ├── routes/
│   │   └── __init__.py
│   ├── migrations/
│   ├── config.py
│   ├── requirements.txt
│   ├── run.py
│   └── .env
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── 3d/
│   │   │   ├── budgets/
│   │   │   ├── dashboard/
│   │   │   └── transactions/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   └── App.jsx
│   ├── package.json
│   └── .env
│
└── README.md
```

---

## Getting Started

### Prerequisites

Install the following:

- Python 3.8 or later
- Node.js and npm
- PostgreSQL
- Git

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/FINVERSE.git
cd FINVERSE
```

### 2. Backend Setup

```bash
cd backend

python3 -m venv venv
source venv/bin/activate

pip install -r requirements.txt
```

Create a PostgreSQL database and configure your backend `.env` file.

Example environment configuration:

```env
SECRET_KEY=your_strong_secret_key
DATABASE_URL=postgresql://username:password@localhost:5432/finverse_db

COOKIE_SECURE=false

FRONTEND_ORIGINS=http://localhost:5173

RATELIMIT_STORAGE_URI=memory://
```

Use your own database credentials and strong secret key. Never commit real environment secrets.

Apply database migrations:

```bash
python -m flask --app run db upgrade
```

Start the backend:

```bash
python -m flask --app run run --debug
```

The API will be available at:

```text
http://localhost:5000
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend

npm install
```

Create a frontend `.env` file:

```env
VITE_API_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

Open:

```text
http://localhost:5173
```

### 4. Production Build

To create an optimized frontend build:

```bash
cd frontend
npm run build
```

The production build is generated in:

```text
frontend/dist/
```

---

## API Overview

FINVERSE provides API endpoints for authentication, financial records, savings contributions, and dashboard summaries.

### Authentication

```text
GET  /api/auth/csrf
POST /api/auth/register
POST /api/auth/login
POST /api/auth/logout
GET  /api/auth/me
```

### Finance

```text
/api/transactions
/api/budgets
/api/savings
/api/dashboard/summary
```

Finance endpoints support the relevant CRUD operations and user-specific data access.

---

## Security

FINVERSE incorporates security measures including:

- Password hashing.
- Session-based authentication.
- CSRF protection.
- Authentication rate limiting.
- User ownership checks for financial records.
- Input validation.
- Configurable CORS.
- HTTP security headers.

**Important:** Production deployments must use HTTPS, secure cookies, strong environment secrets, production database credentials, and an appropriate shared rate-limit storage service.

Never upload `.env` files, database credentials, private keys, or secret tokens to GitHub.

---

## Design Philosophy

FINVERSE is built around the idea that managing money should be more than looking at numbers.

The application combines financial functionality with a futuristic visual experience, using 3D environments, interactive elements, and intuitive financial insights to make personal finance engaging.

**Your Money. Your Universe.**

---

## Project Status

FINVERSE is under active development. Core finance management, authentication, budgeting, savings, and dashboard functionality have been implemented. Production deployment and further improvements are ongoing.

---

## License

No open-source license has been assigned yet. All rights reserved unless a license is added to this repository.

---

**FINVERSE — Take Control. See the Bigger Picture.**
