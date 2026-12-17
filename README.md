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
npm run db:seed             # demo account with sample essays
npm run dev                 # http://localhost:3000
```

Log in with the demo account, **demo@overlap.test** / **overlap-demo**, or create
your own on the register page. The demo has one course and one assignment with
12 essays and 1 reference. Some essays copy each other on purpose: a verbatim
copy, a lightly reworded copy, a sentence-shuffled copy, a paragraph taken
from the reference, and a French pair. The rest are clean essays on the same
topic. Running the seed again resets the demo account.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm test` | Vitest |
| `npm run db:migrate` | Apply schema changes |
| `npm run db:reset` | Drop and recreate the database, then re-seed the demo |
| `npm run db:seed` | Create (or reset) the demo account |
