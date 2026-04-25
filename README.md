# Sentinel Audit Platform - Complete (Phase 1 + Phase 2 + Phase 3)

Complete implementation of the Sentinel Audit Platform combining Phase 1 (Dashboard + Fraud Engine), Phase 2 (Investigations + Alert Center), and Phase 3 (Database + API + Authentication + Upload + Reports + Settings + Users).

## Features

### Phase 1 Features
- **Dashboard** with real-time KPIs, charts, and analytics
- **Fraud Detection Engine** with 7 algorithms:
  - Z-Score Anomaly Detection
  - IQR (Interquartile Range) Outlier Detection
  - Circular Transfer Detection
  - Velocity Fraud Detection
  - Location Jump Detection
  - Dormant Account Reactivation
  - Hybrid Risk Score
- **Transaction Monitoring** with filtering and search
- **Network Graph Visualization** for transaction flows
- **AI Insights** with explainability and recommendations

### Phase 2 Features
- **Investigations Page** with case management:
  - Cases list with search and filters
  - User profile detail view
  - Activity timeline
  - Network graph visualization
  - Notes management (CRUD)
  - Evidence upload and management
- **Alert Center** with alert triage:
  - Severity-based tabs (Critical, High, Medium, Low, Resolved)
  - Bulk actions (Resolve, Assign, Escalate)
  - Alert detail drawer
  - Search and location filters
  - Real-time alert counts

### Phase 3 Features
- **PostgreSQL Database** with Prisma ORM (12 tables)
- **Full REST API** for all operations:
  - Dashboard data
  - Transactions (paginated, filtered)
  - Alerts (CRUD + bulk resolve)
  - Cases (CRUD + notes)
  - Graph data
  - Reports
  - CSV/XLSX Upload pipeline
  - Fraud analysis engine
  - Settings
- **Authentication** with NextAuth (RBAC):
  - Admin, Auditor, Analyst, Viewer roles
  - Secure login
- **Reports Page** with:
  - Executive summaries
  - Audit logs
  - Compliance reports
  - Export functionality
- **Upload Page** with:
  - CSV/XLSX file import
  - Column mapping
  - Validation
  - Import history
- **Settings Page** with:
  - Detection engine configuration
  - Integrations
  - Security settings
  - Notifications
  - Theme preferences
- **Users Page** with:
  - User management
  - Role management
  - Permissions
  - Activity logs

## Tech Stack

- **Framework**: Next.js 15 with React 19
- **Language**: TypeScript
- **State Management**: Zustand
- **Database**: PostgreSQL + Prisma ORM
- **Authentication**: NextAuth v5
- **Validation**: Zod
- **Styling**: TailwindCSS with custom dark theme
- **UI Components**: Radix UI primitives
- **Charts**: Recharts
- **Icons**: Lucide React
- **File Processing**: PapaParse (CSV), XLSX (Excel)

## Installation

```bash
cd sentinel-complete
npm install
```

## Database Setup

### 1. Configure Environment

```bash
cp .env.example .env
# Edit .env with your PostgreSQL credentials
```

### 2. Setup Database

```bash
# Generate Prisma client
npx prisma generate

# Create tables (run migrations)
npx prisma migrate dev --name init

# Seed with 500 users + 25,000 transactions
npm run db:seed
```

### 3. Optional: Visual Database Browser

```bash
npx prisma studio
```

## Running the Application

```bash
npm run dev
```

The application will be available at `http://localhost:3000`

## Test Credentials

| Email | Password | Role |
|-------|----------|------|
| admin@sentinel.id | admin123 | Admin |
| rudi@sentinel.id | auditor123 | Auditor |
| maya@sentinel.id | analyst123 | Analyst |
| viewer@sentinel.id | viewer123 | Viewer |

## Project Structure

```
sentinel-complete/
├── app/
│   ├── api/                    ← All API routes
│   │   ├── dashboard/          ← KPI, trends, activity
│   │   ├── transactions/       ← Paginated tx with filters
│   │   ├── alerts/             ← Alert CRUD + bulk resolve
│   │   ├── cases/              ← Case management CRUD
│   │   │   └── [id]/
│   │   │       ├── notes/      ← Case notes CRUD
│   │   │       └── status/     ← Case status update
│   │   ├── graph/              ← Network graph data
│   │   ├── reports/            ← Executive + audit logs
│   │   ├── upload/             ← CSV/XLSX import pipeline
│   │   ├── analyze/            ← Fraud detection engine
│   │   └── settings/           ← Settings CRUD
│   ├── dashboard/              ← Dashboard page (5 tabs)
│   ├── investigations/         ← Case management (6 tabs)
│   ├── alerts/                 ← Alert center (5 tabs)
│   ├── reports/                ← Reports (4 tabs)
│   ├── upload/                 ← Upload pipeline (4 steps)
│   ├── settings/               ← System settings (5 tabs)
│   ├── users/                  ← User management (4 tabs)
│   ├── layout.tsx              ← Root layout
│   └── page.tsx                ← Root page (redirects to dashboard)
├── components/
│   ├── dashboard/              ← Dashboard tab components
│   ├── investigations/         ← Investigations tab components
│   ├── layout/                 ← Layout components (Shell, Sidebar, TopNav)
│   ├── shared/                 ← Shared components (Drawer, Toast)
│   └── ui/                     ← UI components (KPI Card, Risk Badge, etc.)
├── hooks/
│   └── use-dashboard.ts        ← Dashboard data hook
├── lib/
│   ├── prisma.ts               ← Prisma singleton client
│   ├── fraud-engine.ts         ← 7 detection algorithms
│   ├── store.ts                ← Zustand state management
│   ├── seed.ts                 ← Deterministic seed data generation
│   ├── calculations.ts         ← Data processing and calculations
│   ├── validations.ts          ← Zod schemas + API helpers
│   └── utils.ts                ← Utility functions
├── prisma/
│   ├── schema.prisma           ← Full DB schema (12 tables)
│   └── seed.ts                 ← 500 users + 25K transactions
├── types/
│   └── index.ts                ← TypeScript type definitions
└── data/
    └── dummy.ts                ← Legacy dummy data (for reference)
```

## Database Schema

| Table | Purpose |
|-------|---------|
| `system_users` | Admin/Auditor/Analyst/Viewer accounts |
| `bank_users` | Monitored financial accounts (500+) |
| `transactions` | Financial transactions (25,000+) |
| `alerts` | Auto-generated fraud alerts |
| `cases` | Investigation cases |
| `case_notes` | Auditor notes per case |
| `evidences` | Attached files per case |
| `uploads` | CSV import history |
| `graph_edges` | Transaction network edges |
| `settings` | System configuration |
| `audit_logs` | All user actions |
| `reports` | Generated reports |

## API Routes

All routes include **DB + graceful mock fallback**:

```
GET  /api/dashboard          — KPI, trends, activity feed
GET  /api/transactions       — Paginated (page, limit, filters)
GET  /api/alerts             — Filter by riskLevel, status
PATCH /api/alerts            — Bulk resolve alerts
GET  /api/cases              — Paginated case list
POST /api/cases              — Create new case
GET  /api/cases/[id]         — Case detail with relations
PATCH /api/cases/[id]        — Update status/assignee
GET  /api/cases/[id]/notes   — Get case notes
POST /api/cases/[id]/notes   — Add note
GET  /api/graph              — Network graph nodes + edges
GET  /api/reports            — Executive summary + audit logs
POST /api/upload             — Import CSV/XLSX file
GET  /api/upload             — Upload history
GET  /api/analyze            — Engine status
POST /api/analyze            — Run fraud analysis
GET  /api/settings           — Get all settings
PATCH /api/settings          — Update settings
```

## CSV Upload Format

```csv
transaction_id,user_id,receiver_id,amount,timestamp,location
TX001,U001,U099,450000000,2026-04-23 09:00:00,Jakarta Selatan
```

**Auto-detected aliases:**
- `tx_id`, `ref`, `txid` → `transaction_id`
- `cust_id`, `sender_id` → `user_id`
- `target`, `to_id` → `receiver_id`
- `value`, `nominal`, `jumlah` → `amount`
- `date`, `date_tx`, `waktu` → `timestamp`
- `city`, `kota`, `wilayah` → `location`

## Scripts

```bash
npm run dev          # Development server
npm run build        # Production build
npm run start        # Production server
npm run db:seed      # Seed database (500 users, 25K transactions)
npx prisma studio    # Visual DB browser
npx prisma migrate dev --name <name>   # Create migration
npx prisma generate   # Generate Prisma client
```

## Architecture

### State Management
- **Zustand Store** (`lib/store.ts`) manages global state:
  - Transactions, alerts, cases data
  - Filter state
  - Actions for updating alerts and cases
  - Computed KPIs

### Data Flow
1. **Database** (PostgreSQL) stores persistent data
2. **API Routes** provide REST endpoints with DB + mock fallback
3. **Seed Data** (`prisma/seed.ts`) generates deterministic test data
4. **Store** initializes with seed data on app load
5. **Calculations** (`lib/calculations.ts`) processes data for:
   - KPIs
   - Chart data
   - Graph data
   - Filtered views
6. **Components** consume data via `useDashboardData` hook

### Fraud Engine
The fraud engine (`lib/fraud-engine.ts`) provides:
- Statistical anomaly detection (Z-Score, IQR)
- Pattern-based detection (Circular, Velocity, Location Jump)
- Behavioral analysis (Dormant Reactivation)
- Hybrid scoring combining multiple signals

## Usage

### Dashboard
- Navigate between Overview, Analytics, Transactions, Graph, and AI Insights tabs
- Use global filters to filter by date, risk level, location, and detection method
- View real-time KPIs and trends

### Investigations
- Browse cases in the Cases tab
- Click a case to view details
- Add notes in the Notes tab
- Upload evidence in the Evidence tab
- View network graph in the Network tab
- Track activity in the Timeline tab

### Alert Center
- View alerts by severity level
- Use bulk actions to resolve, assign, or escalate alerts
- Click an alert to view details in the drawer
- Search and filter alerts by location

### Reports
- View executive summaries
- Check audit logs
- Generate compliance reports
- Export data

### Upload
- Upload CSV/XLSX files
- Map columns
- Validate data
- View import history

### Settings
- Configure detection engine
- Manage integrations
- Set security options
- Configure notifications
- Customize theme

### Users
- Manage system users
- Assign roles
- Set permissions
- View activity logs

## Deployment

### Vercel Deployment

1. **Push to GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin <your-github-repo-url>
   git push -u origin main
   ```

2. **Deploy to Vercel**
   - Go to [vercel.com](https://vercel.com)
   - Click "Add New Project"
   - Import your GitHub repository
   - Configure environment variables:
     - `DATABASE_URL` - Your PostgreSQL connection string (use Vercel Postgres or external)
     - `NEXTAUTH_URL` - Your Vercel domain (e.g., `https://your-app.vercel.app`)
     - `NEXTAUTH_SECRET` - Generate a random string (min 32 chars)
     - `JWT_SECRET` - Generate a random string (min 32 chars)
   - Click "Deploy"

3. **Run Database Migrations**
   - After deployment, you need to run migrations on your production database
   - If using Vercel Postgres, use the Vercel dashboard to run Prisma migrations
   - Or run locally with production DATABASE_URL:
     ```bash
     DATABASE_URL="postgresql://..." npx prisma migrate deploy
     ```

4. **Seed Production Database** (optional)
   ```bash
   DATABASE_URL="postgresql://..." npm run db:seed
   ```

### Environment Variables

Required for production:
- `DATABASE_URL` - PostgreSQL connection string
- `NEXTAUTH_URL` - Your production domain
- `NEXTAUTH_SECRET` - Random string for NextAuth
- `JWT_SECRET` - Random string for JWT tokens

Optional:
- `REDIS_URL` - Redis connection for caching
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` - Email configuration for alerts

## Notes

- This is a complete implementation combining Phase 1, Phase 2, and Phase 3
- Uses PostgreSQL database with Prisma ORM for persistent storage
- All state is managed via Zustand store
- Components use the store for real-time updates
- API routes provide full CRUD operations
- Authentication with NextAuth and RBAC
- Premium dark theme with fast interactions
- Mobile-responsive design
