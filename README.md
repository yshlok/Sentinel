# Sentinel

Issue-tracking and triage dashboard built with React, Node.js, Express, and MongoDB.

## Features

- Rule-based priority scoring based on severity, impact scope, category, and SLA age
- Role-based workflow transitions for Operations, Tech, and Lead teams
- Search, status, priority, category, and SLA filtering
- Interactive analytics for resolution times, workflow stage bottlenecks, and category trends
- CSV and JSON report exports
- Light and dark themes

## Setup

1. Install dependencies:
   ```bash
   npm run install:all
   ```

2. Configure `server/.env` using `server/.env.example` with your MongoDB URI and JWT secret.

3. Seed sample records:
   ```bash
   npm run seed
   ```

4. Start the backend and frontend together:
   ```bash
   npm run dev
   ```

## Tests

```bash
npm test
```
