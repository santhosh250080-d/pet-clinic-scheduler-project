# Pet Clinic & Vaccination Scheduler

Species-specific vaccination scheduler for **dogs, cats and birds**, built with vanilla JavaScript and an object-oriented design.

**Live demo:** https://YOUR-USERNAME.github.io/pet-clinic-scheduler/

## Features
- Register pets with validation (unique ID, valid birth date, positive weight)
- Auto-generated vaccine schedule per species, with booster scheduling
- Status tracking: Completed, Due Soon, Overdue, Upcoming
- Alerts tab, KPI dashboard, status chart
- Export / Import JSON backup, Reset Demo Data
- Optional email sign-in: each user's data is saved privately in a PostgreSQL database (Supabase)

## OOP concepts
- **Abstraction:** abstract `Pet` with `getVaccineProtocol()` and `calculateCheckupFee()`
- **Inheritance:** `Dog`, `Cat`, `Bird` extend `Pet`
- **Polymorphism:** each species has its own protocol and fee logic
- **Encapsulation:** validation inside constructors

## Run locally
Open `index.html` in a browser. No build step.

## Enable online storage (SQL database, optional)
Uses **Supabase (PostgreSQL)**. Tables: `pets` and `vaccine_records` with row-level security, so each user only sees their own data.
1. Create a free project at https://supabase.com
2. SQL Editor -> New query -> paste `schema.sql` -> Run
3. Authentication -> URL Configuration -> set Site URL to `https://YOUR-USERNAME.github.io/pet-clinic-scheduler/`
4. Project Settings -> API -> copy the Project URL and `anon` key into `cloud.js`
5. Commit and push. Users sign in with an email link and their data is stored in SQL.

Without the config, the app uses browser localStorage only.

## Tech
HTML, Tailwind CSS (CDN), Chart.js, Lucide icons, Supabase / PostgreSQL (optional)
