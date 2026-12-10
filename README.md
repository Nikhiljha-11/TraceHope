# TraceHope — Community Missing-Person Reporting & Sighting Coordination MVP

> **Every lead matters. Every person matters.**

TraceHope is an educational, privacy-focused **Version 1 MVP** web application where families can submit missing-person reports with Police FIR documentation, administrators can moderate submissions and forward them for verification, authorized police accounts (simulated in this demo) can verify FIR details and manage confidential notes, and community members can receive area-based alerts and submit private sightings.

---

## Important Governance & MVP Disclaimer

- **Not Production-Ready:** Passing demo tests does **not** make this prototype production-ready for real-world emergencies.
- **No Official Police Connection:** Admin and Police accounts in this MVP use simulated test credentials and fictional demo records. TraceHope does not connect to real law enforcement databases or replace official police reporting.
- **Real-World Requirements:** Any real deployment requires formal institutional authorization, legal and data protection review, minor/vulnerable-person safeguarding protocols, secure cloud object storage, and audited security hardening.

---

## Tech Stack

- **Frontend (`client/`):** React 19, Vite, Tailwind CSS v4, React Router, Lucide React, Leaflet + OpenStreetMap
- **Backend (`server/`):** Node.js, Express.js, Prisma ORM, MySQL 8.0, `bcryptjs`, `jsonwebtoken`, `multer` v2, `helmet`, `cors`, `express-rate-limit`

---

## Project Structure

```text
TraceHope/
├── client/                  # React + Vite frontend
│   ├── vite.config.js       # /api dev proxy + manual chunk splitting
│   └── src/
│       ├── components/      # Navbar, Hero, Landing sections, Map, ProtectedRoute
│       ├── context/         # AuthContext & CasesContext (live MySQL API + demo fallback)
│       ├── data/            # Demo cities/areas, statuses, fictional sample data
│       ├── pages/           # Public, Auth, Family, Community, Admin & Police portals
│       └── services/        # Fetch & authorized private file download helpers
└── server/                  # Express + Prisma + MySQL backend
    ├── prisma/
    │   ├── schema.prisma    # 12 MySQL models with UUIDs, indexes & relations
    │   └── seed.js          # Seeds 4 demo roles & fictional cases/sightings
    └── src/
        ├── app.js           # Express app factory, Helmet, CORS, rate limiting
        ├── index.js         # Server startup & graceful shutdown
        ├── lib/             # Prisma client, auth/JWT, Multer uploads, DTO serializers
        ├── middleware/      # JWT requireAuth, RBAC requireRole, errorHandler
        ├── routes/          # auth, cases, sightings, admin, police, notifications
        └── tests/           # Unit, RBAC/API integration tests & MySQL check
```

---

## Verification Workflow (4-Step Pipeline)

1. **Family Member (`/family/report-missing`):** Submits missing-person details, authorized photo, private contact/home address, Police FIR reference number, and uploaded FIR document (PDF/image).
2. **Platform Admin (`/admin/cases`):** Checks submitted report and private FIR document, flags/rejects if needed, or clicks **Check & Forward to Police** (admins cannot publish public alerts directly or claim official FIR verification).
3. **Police Coordinator (`/police/cases/:id`):** Inspects the forwarded FIR document, verifies it via **Verify FIR & Notify Community**, and keeps confidential internal investigation notes separate from family-visible updates.
4. **Community Member (`/community/alerts` & `/community/dashboard`):** Receives area-matched notifications and views sanitized public alert details (never seeing private phone numbers, home addresses, FIR documents, or internal police notes).

---

## Local Setup & Running on Windows (MySQL)

### 1. Create the MySQL Database
Open **MySQL Workbench 8.0** (or `mysql.exe`) and run:
```sql
CREATE DATABASE IF NOT EXISTS tracehope;
```

### 2. Configure Backend Environment (`server/.env`)
Copy `server/.env.example` to `server/.env` and update your MySQL credentials:
```env
DATABASE_URL="mysql://root:YOUR_PASSWORD@localhost:3306/tracehope"
JWT_SECRET="replace-with-a-long-random-secret"
PORT=5000
CLIENT_URL="http://localhost:5173"
```
*(If your MySQL password contains `@`, replace it with `%40` in `DATABASE_URL`.)*

### 3. Install Dependencies, Migrate Tables & Seed Demo Data
```powershell
cd server
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
```

### 4. Run Automated Tests & Check Live MySQL
```powershell
cd server
npm test
npm run db:check
```

### 5. Start Both Servers
- **Terminal 1 (Backend API — port 5000):**
  ```powershell
  cd server
  npm run dev
  ```
- **Terminal 2 (Frontend Web App — port 5173):**
  ```powershell
  cd client
  npm install
  npm run dev
  ```

Open **`http://localhost:5173/`** in Chrome/Edge.

---

## Simulated Demo Accounts

Use the **Simulated Demo Accounts** buttons on `/login` (manual password: `DemoPassword123!`):

| Role | Email | Portal Route |
| :--- | :--- | :--- |
| Family Member | `family@tracehope.demo` | `/family/dashboard` |
| Community Member | `community@tracehope.demo` | `/community/dashboard` |
| Platform Admin | `admin@tracehope.demo` | `/admin/dashboard` |
| Police Personnel (Simulated) | `police@tracehope.demo` | `/police/dashboard` |

---

## Deployment Checklist (Staging / Pilot Preparation)

1. **Database:** Provision a managed MySQL 8.0 instance with automated backups and TLS enabled. Run:
   ```bash
   npx prisma migrate deploy
   ```
2. **Environment Secrets:** Set strong, unique `JWT_SECRET`, `DATABASE_URL`, `CLIENT_URL` (your production frontend HTTPS domain), and `NODE_ENV=production` in your backend host (e.g., Railway, Render, Fly.io, or a VPS behind Nginx/Caddy).
3. **Private File Storage:** Replace local disk `server/uploads/private/` with encrypted private object storage (e.g., S3/R2/GCS with signed short-lived URLs) before hosting on ephemeral containers.
4. **Frontend Build:** Build static assets from `client/`:
   ```bash
   cd client
   npm run build
   ```
   Serve `client/dist/` on Vercel, Netlify, Cloudflare Pages, or Nginx, routing `/api/*` requests to the Node.js backend over HTTPS (or configure `VITE_API_URL` if hosted on a separate origin).
5. **Security & Governance Sign-off:** Complete legal, privacy, minor-safeguarding, and institutional review before inviting real users.
