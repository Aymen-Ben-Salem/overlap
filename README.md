# Overlap

A private, local plagiarism-detection dashboard for teachers. Upload a class's
submissions, compare every pair, and see exactly which passages were copied.

Built with Next.js (App Router), TypeScript, Prisma + SQLite, Tailwind CSS and shadcn/ui.

## Setup

Requires Node.js 22 or newer.

```bash
npm install                 # also generates the Prisma client
cp .env.example .env        # SQLite database at prisma/dev.db
npx prisma migrate dev      # creates the database
npm run dev                 # http://localhost:3000
```

Open the app and create an account on the register page.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm test` | Vitest |
| `npm run db:migrate` | Apply schema changes |
| `npm run db:reset` | Drop and recreate the database |
