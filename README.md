# Pet Clinic & Vaccination Scheduler

Species-specific vaccination scheduler for **dogs, cats and birds**, built with vanilla JavaScript and an object-oriented design.

**Live demo:** https://YOUR-USERNAME.github.io/pet-clinic-scheduler/

## Project structure
```text
index.html
css/
  styles.css
js/
  app.js
  cloud.js
database/
  schema.sql
README.md
```

## Features
- Register pets with validation (unique ID, valid birth date, positive weight)
- Auto-generated vaccine schedule per species, with booster scheduling
- Status tracking: Completed, Due Soon, Overdue, Upcoming
- Alerts tab, KPI dashboard, status chart
- Export / Import JSON backup, Reset Demo Data
- Optional email sign-in: each user's data is saved privately in Supabase and updates other signed-in devices live

## OOP concepts
- **Abstraction:** abstract `Pet` with `getVaccineProtocol()` and `calculateCheckupFee()`
- **Inheritance:** `Dog`, `Cat`, `Bird` extend `Pet`
- **Polymorphism:** each species has its own protocol and fee logic
- **Encapsulation:** validation inside constructors

## Run locally
In Visual Studio Code, open this folder, install the **Live Server** extension if needed, then right-click `index.html` and choose **Open with Live Server**. The site opens at a local address such as `http://127.0.0.1:5500`. No build step is needed. Tailwind, Chart.js, icons, and Supabase's browser client load from CDNs, so an internet connection is needed for those features. Data stays in that browser's localStorage when Supabase is not configured.

## Manual check
1. Register a Dog, Cat, and Bird with distinct IDs, valid past birth dates, positive weights, and species-specific details. Confirm each appears in Dashboard & Pets with a generated schedule.
2. Open a pet schedule, mark a vaccine given, choose today's date, and save. Confirm it shows Completed and a future booster appears when that vaccine has a booster interval. Bird Avian Pox has no booster.
3. Search by pet name, owner, or ID; then filter by each species and All. Confirm the cards update and an unmatched search shows the empty state.
4. Open Alerts and check that overdue/due-soon records appear with the right pet. If none are due, the up-to-date message should appear.
5. Export a JSON backup. Import that file and confirm the pets and schedule remain. Try an invalid JSON file and confirm it is rejected without replacing current data.
6. Choose Reset Demo and confirm the prompt. The original demo pets should return.
7. After enabling Supabase, sign in with the same email on a second browser or device. Register a pet or record a dose on one; confirm the other open page updates shortly afterward.

## Enable online storage (SQL database, optional)
Uses **Supabase (PostgreSQL)**. Tables: `pets` and `vaccine_records` with row-level security, so each user only sees their own data.
1. Create a Supabase project at https://supabase.com and wait for it to finish provisioning.
2. In **SQL Editor**, create a query, paste the contents of `database/schema.sql`, and run it. It creates `pets`, `vaccine_records`, a private `user_sync_state` marker, the atomic save function, RLS policies, and enables Realtime for the marker table. The script can be rerun; it recreates policies safely.
3. In **Authentication -> URL Configuration**, set **Site URL** to your deployed GitHub Pages URL, for example `https://YOUR-USERNAME.github.io/pet-clinic-scheduler/`. Add the same URL under **Redirect URLs** if Supabase requires an allowed redirect for your project.
4. In **Project Settings -> API**, copy the Project URL and the public `anon` key into `SUPABASE_URL` and `SUPABASE_ANON_KEY` at the top of `js/cloud.js`. Do not put a service-role key in this static site.
5. Upload and commit all project files and folders, then open the deployed page and choose **Sign in to save online**. Follow the email link back to the site. Confirm the button changes to show the signed-in email and the saved data loads.
6. Sign in with the same email on each device. Register a pet or mark a vaccine given while signed in; allow a moment for the debounced save. In Supabase **Table Editor**, inspect `pets` and `vaccine_records` and confirm rows appear for your authenticated user. The `vaccine_records.pet_id` should match `pets.pet_id`. Other open devices receive changes through Realtime; they need an internet connection and an active signed-in session.

Without the config, the app uses browser localStorage only, separately on each device. With Supabase configured, data is private to the signed-in account under RLS; sign in with the same email on every device. If two devices edit at nearly the same time, the most recent full snapshot save wins.

## Tech
HTML, CSS, vanilla JavaScript, Tailwind CSS (CDN), Chart.js, Supabase / PostgreSQL (optional)
