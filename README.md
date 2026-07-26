# Folio Mind

An AI-powered personal finance and investment platform. Folio Mind combines portfolio management, market intelligence, and agent-driven insights into a single dashboard built for serious investors.

## Features

- **Dashboard** — Net worth overview, goal progress, risk flags, and a daily briefing at a glance
- **Portfolio & Markets** — Track holdings, watch global markets, and manage a custom watchlist
- **Research** — AI committee-style research flow for investment decisions
- **Goals & Timeline** — Set financial goals and review your investment history
- **Digital Twin** — A model of your investor profile, preferences, and behavior
- **Shadow Portfolio** — Compare hypothetical allocations against your real portfolio
- **Knowledge Graph** — Visualize connections between holdings, sectors, and themes
- **Household & Life Simulator** — Plan shared finances and stress-test life scenarios
- **Agents** — Specialized AI agents for research, risk, and portfolio tasks
- **Memory & Accuracy** — Persistent context and track record for recommendations
- **Risk & News** — Risk monitoring and curated market news

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, shadcn/ui, Framer Motion |
| Backend | Hono, tRPC, SuperJSON |
| Database | MySQL, Drizzle ORM |
| Auth | Kimi OAuth (JWT sessions) |
| Storage | AWS S3 |

## Prerequisites

- Node.js 20+
- MySQL database
- Kimi OAuth credentials (for authentication)

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/CostCreature552/Folio-Mind.git
cd Folio-Mind
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy the example env file and fill in your values:

```bash
cp .env.example .env
```

| Variable | Description |
|----------|-------------|
| `APP_ID` | Application ID |
| `APP_SECRET` | Application secret (JWT signing) |
| `DATABASE_URL` | MySQL connection string (`mysql://user:pass@host:port/db`) |
| `VITE_KIMI_AUTH_URL` | Kimi OAuth server URL (frontend) |
| `VITE_APP_ID` | OAuth application ID (frontend) |
| `KIMI_AUTH_URL` | Kimi OAuth server URL (backend) |
| `KIMI_OPEN_URL` | Kimi Open Platform URL |
| `OWNER_UNION_ID` | Union ID of the app owner (granted admin on first login) |

### 4. Set up the database

```bash
npm run db:push
```

### 5. Run the development server

```bash
npm run dev
```

The app will be available at `http://localhost:5173`.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite dev server with Hono backend |
| `npm run build` | Build frontend and bundle backend |
| `npm run start` | Run production server |
| `npm run check` | Type-check the project |
| `npm run lint` | Run ESLint |
| `npm run format` | Format code with Prettier |
| `npm run test` | Run Vitest tests |
| `npm run db:generate` | Generate Drizzle migrations |
| `npm run db:migrate` | Run Drizzle migrations |
| `npm run db:push` | Push schema to database |

## Project Structure

```
foliomind/
├── api/              # Hono backend, tRPC routers, services
├── db/               # Drizzle schema, migrations, seed
├── src/
│   ├── components/   # UI components (shadcn + custom)
│   ├── pages/        # Route pages
│   ├── hooks/        # React hooks
│   └── providers/    # tRPC & React Query providers
├── contracts/        # Shared types and constants
└── public/           # Static assets
```

## License

Private — all rights reserved.
