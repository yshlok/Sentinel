# Sentinel

Sentinel is an internal issue-triage and analytics dashboard for Operations, Engineering, and Team Leads.

Teams use it to score incoming bug reports and outages automatically (`0–100` based on severity, impact, category, and SLA deadline), enforce role-based handoffs (`Incoming` -> `Triaged` -> `In progress` -> `In review` -> `Resolved` -> `Closed`), and spot workflow bottlenecks before SLAs breach.

## What It Solves

- **Automatic prioritization**: Scores critical outages above minor requests using transparent rule weights.
- **Structured team handoffs**: Restricts status transitions by role (`ops`, `tech`, `lead`) with a full audit log.
- **Bottleneck visibility**: Measures how long tickets spend in each stage and tracks SLA breaches.
- **Shareable reporting**: Filters tickets by status, priority, category, or SLA health and exports CSV or JSON snapshots.

## Tech Stack

- Frontend: React, Vite, Lucide Icons
- Backend: Node.js, Express (MVC)
- Database: MongoDB Atlas & Mongoose
- Auth: JWT + bcrypt

## Setup

1. Install dependencies:
   ```bash
   npm run install:all
   ```

2. Configure `server/.env` from `server/.env.example` with your MongoDB URI and JWT secret.

3. Seed sample records:
   ```bash
   npm run seed
   ```

4. Start both servers:
   ```bash
   npm run dev
   ```

## Tests

```bash
npm test
```
