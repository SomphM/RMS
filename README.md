# RMS — Resource Management System

ລະບົບຄຸ້ມຄອງຊັບພະຍາກອນ (SIM Card Tracking) ສຳລັບ Unitel Laos

---

## Tech Stack

| Layer    | Technology                                      |
|----------|-------------------------------------------------|
| Frontend | React 18, Vite, Tailwind CSS, react-i18next     |
| Backend  | Node.js, Express                                |
| Database | Microsoft SQL Server 2022                       |
| Charts   | Recharts                                        |
| Auth     | JWT (8h expiry), bcryptjs                       |
| Export   | xlsx (XLSX upload + download)                   |

---

## Project Structure

```
RMS/
├── client/                  # React frontend (port 3000)
│   └── src/
│       ├── components/
│       │   ├── layout/      # AppLayout, Navbar, Sidebar
│       │   ├── movement/    # UploadZone, PreviewModal, BatchHistoryTable, MsisdnSearch
│       │   └── ui/          # Pagination, Skeleton, EmptyState, ConfirmDialog
│       ├── context/         # AuthContext, ToastContext
│       ├── hooks/           # useDebounce
│       ├── lib/             # dateFormat utilities
│       └── pages/           # LoginPage, AdminDashboard, UserDashboard,
│                            #   MovementPage, LocationsPage, UsersPage,
│                            #   PermissionsPage, ReportsPage
├── server/                  # Express backend (port 5000)
│   ├── controllers/
│   ├── routes/
│   ├── middleware/
│   ├── db/
│   │   └── migrations/      # SQL migration scripts
│   └── uploads/             # Temporary XLSX upload storage
├── package.json             # Root — concurrently dev script
└── .env                     # Environment variables (not committed)
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- Access to SQL Server at `172.28.14.82` (or configure your own via `.env`)

### Install dependencies

```bash
npm run install:all
```

This installs both `server/` and `client/` packages in one command.

### Run in development

```bash
npm run dev
```

Starts both servers concurrently:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

All frontend API calls proxy through `/api/*` → `http://localhost:5000/api/*` (configured in Vite).

---

## Environment Variables

Create a `.env` file in the project root (see `.env.example` if present):

```env
DB_SERVER=172.28.14.82
DB_NAME=RMS
DB_USER=support
DB_PASSWORD=your_password
DB_PORT=1433
JWT_SECRET=your_jwt_secret
```

---

## Database Migrations

Run migration scripts in order from `server/db/migrations/`:

| File                    | Description                                             |
|-------------------------|---------------------------------------------------------|
| `addNewTables.sql`      | Creates RMS_Users, RMS_UserPermissions, RMS_UploadBatch + seeds |
| `addBatchItems.sql`     | Creates RMS_UploadBatch_Items                           |
| `addPermissionRows.sql` | Backfills dashboard/permissions/reports rows for admin  |

> The trigger `trgLocationChanged` fires automatically on `UPDATE LocationID` in `RMS_MSISDN` — controllers never insert directly into `RMS_MovementHis`.

---

## Modules

| Module      | Path                   | Description                                              |
|-------------|------------------------|----------------------------------------------------------|
| Login       | `/login`               | JWT authentication, rate-limited (10 attempts / 15 min)  |
| Admin Dashboard | `/admin`           | Bar chart + area chart (Recharts)                        |
| User Dashboard  | `/dashboard`       | Location summary + SIM balance                           |
| Movement    | `/admin/movement`      | XLSX upload → preview → confirm, batch history, MSISDN timeline |
| Locations   | `/admin/locations`     | Search, filter, edit (no delete)                         |
| Users       | `/admin/users`         | Full CRUD + reset password                               |
| Permissions | `/admin/permissions`   | Role × Module checkbox matrix                            |
| Reports     | `/admin/reports`       | 3 report types, XLSX export, bar chart                   |

---

## Internationalization (i18n)

Default language: **Lao (lo)**

Supported: `lo`, `th`, `en`

| Locale | Date Format  |
|--------|-------------|
| lo, th | DD/MM/YYYY  |
| en     | MM/DD/YYYY  |

Translation files are in `client/src/locales/`.

---

## Security

- Rate limiting on `/api/auth/login` — 10 requests / 15 minutes
- File uploads restricted to `.xlsx` (extension + MIME type both validated)
- Maximum upload size: 10 MB
- All SQL queries fully parameterized (no string concatenation)
- JWT middleware applied to all protected API routes

---

## Shared UI Utilities

| Utility              | Location                          | Description                       |
|----------------------|-----------------------------------|-----------------------------------|
| `useToast()`         | `context/ToastContext.jsx`        | Global toast notifications        |
| `ConfirmDialog`      | `components/ui/ConfirmDialog.jsx` | Confirmation modal                |
| `Pagination`         | `components/ui/Pagination.jsx`    | 20/50/100 rows, full nav buttons  |
| `TableSkeleton`      | `components/ui/Skeleton.jsx`      | Loading skeletons                 |
| `EmptyState`         | `components/ui/EmptyState.jsx`    | Full-width empty table row        |
| `useDebounce(v, 300)`| `hooks/useDebounce.js`            | Debounce hook (300ms default)     |
| `formatDate` etc.    | `lib/dateFormat.js`               | Date formatting utilities         |
