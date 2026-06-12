# BDI TaskHub - Full-Stack Secure Task Management Portal

A secure, scalable, and modular web application built for the **Backend Developer (Intern) Assignment**. It features a robust REST API backend with JSON Web Token (JWT) authentication, Role-Based Access Control (RBAC), database seeding, auto-generated Swagger API documentation, and a premium, responsive glassmorphic React dashboard for manual testing.

---

## 🚀 Tech Stack

### Backend (Primary Focus)
* **Runtime & Language**: Node.js + TypeScript
* **Framework**: Express.js
* **Database**: MySQL (via Prisma ORM)
* **Security & Auth**: JWT (JsonWebToken), BcryptJS (password hashing), Helmet (header security), Express Rate Limit (DDoS mitigation)
* **Validation & Logging**: Zod schemas (request verification), Winston + Morgan (structured logging)
* **API Documentation**: Swagger (via JSDoc annotations)

### Frontend (Supportive UI)
* **Framework**: React.js (via Vite + TypeScript)
* **Styling**: Premium Custom Vanilla CSS (Dark mode, glassmorphic widgets, input glows, micro-animations, flexbox/grid layout)
* **Icons**: Optimized inline SVGs (no external dependencies)

---

## 🔑 Default Credentials (Pre-seeded)

The database automatically seeds with the following credentials for immediate manual evaluation:

| Account Type | Email | Password | Role | Access Scope |
|---|---|---|---|---|
| **Administrator** | `admin@bdi.com` | `admin123` | `ADMIN` | Global Access (See all users, assign/edit tasks for any user) |
| **Standard User** | `user@bdi.com` | `user123` | `USER` | Scoped Access (Create/edit/delete only their own tasks) |

*You can also register new accounts directly from the UI with either role.*

---

## 📁 Project Structure

```
BDI/
├── backend/
│   ├── prisma/             # Schema, migrations, database seeds
│   ├── src/
│   │   ├── config/         # Database and environment configs
│   │   ├── controllers/    # Route controllers (Auth, Tasks, Users)
│   │   ├── middleware/     # Auth, Roles, Zod validation, Error handlers
│   │   ├── routes/         # Express router modules (v1 namespaces)
│   │   ├── utils/          # Custom HTTP errors, Winston logger, Zod schemas
│   │   ├── app.ts          # Express configuration and middlewares
│   │   └── server.ts       # Server bootstrap & process lifecycle
│   ├── Dockerfile
│   ├── tsconfig.json
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/     # UI Pages (AuthPage, Dashboard)
│   │   ├── context/        # React Context (Auth State Manager)
│   │   ├── services/       # API Fetch client wrapper
│   │   ├── App.tsx         # Root container & Toast Alerts Manager
│   │   ├── index.css       # Custom premium stylesheet (Dark/Glass)
│   │   └── main.tsx        # React entrypoint
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
├── SCALABILITY.md          # Technical analysis on scaling database/caching
└── README.md
```

---

## ⚙️ Quick Start Installation

### Prerequisites
* **Node.js** (v18.0.0+ recommended)
* **npm** (v9.0.0+)

---

### Step 1: Clone and Configure Backend

1. Navigate to the `backend` folder:
   ```bash
   cd backend
   ```
2. Install backend dependencies:
   ```bash
   npm install
   ```
3. Initialize the database, execute migrations, and seed initial values:
   ```bash
   npm run prisma:migrate
   ```
4. Start the backend development server:
   ```bash
   npm run dev
   ```
   *The server starts on `http://localhost:5000`.*
   *API documentation will be live at `http://localhost:5000/api-docs`.*

---

### Step 2: Configure and Run Frontend

1. Open a new terminal window and navigate to the `frontend` folder:
   ```bash
   cd frontend
   ```
2. Install frontend dependencies:
   ```bash
   npm install
   ```
3. Start the Vite React development server:
   ```bash
   npm run dev
   ```
   *The client opens at `http://localhost:5173` (or check terminal for mapped port).*

---

## 🐳 Docker Deployment (Alternative)

To spin up the entire multi-container service in one command:

1. In the root workspace directory, run:
   ```bash
   docker-compose up --build
   ```
2. Once built, access:
   * **Frontend Interface**: `http://localhost:3000`
   * **Backend API Documentation**: `http://localhost:5000/api-docs`

---

## 📝 API Endpoints Summary

### Authentication (`/api/v1/auth`)
* `POST /register`: Registers a new user. Returns a signed JWT.
* `POST /login`: Verifies user credentials. Returns a signed JWT.
* `GET /me`: *(Protected)* Retrieves profile info of the authenticated user.

### Tasks (`/api/v1/tasks`)
* `GET /`: *(Protected)* Retrieves tasks. Users get their own tasks; Admins get all tasks. Supports filters: `status`, `priority`, `search`, and `userId` (Admin only).
* `POST /`: *(Protected)* Creates a task. Admins can assign to any `userId`.
* `GET /:id`: *(Protected)* Retrieves a single task. Checked for ownership.
* `PUT /:id`: *(Protected)* Updates a task's title, description, status, priority, or assignee (Admin only).
* `DELETE /:id`: *(Protected)* Deletes a task. Checked for ownership.

### Users (`/api/v1/users`)
* `GET /`: *(Protected, Admin Only)* Lists all registered users on the system.
