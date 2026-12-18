# BookIt Hair Studio — Suite & Snip Reservations

A warm editorial hair salon reservation web application built with **TanStack Start**, **React 19**, **Tailwind CSS v4**, and **Supabase / Lovable Cloud**.

## Key Features

- **Editorial Landing & Studio Experience (`/`, `/about`)** — Warm luxury typography (`Cormorant Garamond` & `DM Sans`), curated salon photography, three-step visit guide, studio pillars, and interactive FAQ accordion.
- **Interactive Service Menu (`/services`)** — Category filtering (`Cut & Style`, `Color`, `Treatments`), live keyword search, sorting by price or duration, and instant one-click reservation prefill.
- **Smart Reservation Modal** — Visual service summary with thumbnail and live appointment end-time window, quick date chips, 30-minute salon slot selector with custom time fallback, and email/OAuth sign-in.
- **Overlap & Future-Time Protection** — Client-side validation paired with PostgreSQL triggers and `tstzrange` exclusion constraints so overlapping visits cannot be double-booked.
- **Guest & Owner Portal (`/account`)** — Upcoming vs. past appointment views, search filter, one-click rebooking, accessible cancellation dialogs, plus an owner workspace with KPI metrics and full service CRUD (create, edit, pause/activate, delete).

## Tech Stack

- **Framework:** TanStack Start + TanStack Router + TanStack Query
- **Styling:** Tailwind CSS v4 + Radix UI primitives + Lucide icons + Sonner toasts
- **Validation & Backend:** Zod + Supabase (Auth, Postgres, RLS) + Lovable Cloud Email notifications
- **Testing & Tooling:** Vitest, Testing Library, TypeScript, ESLint, Prettier

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/a675ad27-198d-4b68-a0da-57e88fabcc6d).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Local Development

You need Node.js (v20+) and npm:

```sh
git clone https://github.com/ajomon2001/suite-and-snip-reservations.git
cd suite-and-snip-reservations
npm install
npm run dev
```

### Useful Scripts

- `npm run dev` — Start the Vite development server
- `npm run build` — Build for production
- `npm test` — Run Vitest unit and routing tests
- `npm run lint` — Run ESLint across the project
- `npm run format` — Format source files with Prettier
