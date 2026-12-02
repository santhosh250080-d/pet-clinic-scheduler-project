# Pet Clinic & Vaccination Scheduler

Species-specific vaccination scheduler for **dogs, cats and birds**, built with vanilla JavaScript and an object-oriented design.

**Live demo:** https://YOUR-USERNAME.github.io/pet-clinic-scheduler/

## Features
- Register pets with validation (unique ID, valid birth date, positive weight)
- Auto-generated vaccine schedule per species, with booster scheduling
- Status tracking: Completed, Due Soon, Overdue, Upcoming
- Alerts tab, KPI dashboard, status chart
- Export / Import JSON backup, Reset Demo Data
- Optional Google sign-in: each user's data is saved privately online (Firebase Firestore)

## OOP concepts
- **Abstraction:** abstract `Pet` with `getVaccineProtocol()` and `calculateCheckupFee()`
- **Inheritance:** `Dog`, `Cat`, `Bird` extend `Pet`
- **Polymorphism:** each species has its own protocol and fee logic
- **Encapsulation:** validation inside constructors

## Run locally
Open `index.html` in a browser. No build step.

## Enable online storage (optional)
1. Create a project at https://console.firebase.google.com
2. Build -> Authentication -> enable **Google** sign-in
3. Authentication -> Settings -> Authorized domains -> add `YOUR-USERNAME.github.io`
4. Build -> Firestore Database -> create database, then set these rules:
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```
5. Project settings -> Your apps -> Web app -> copy the config into `FIREBASE_CONFIG` in `cloud.js`

Without the config, the app uses browser localStorage only.

## Tech
HTML, Tailwind CSS (CDN), Chart.js, Lucide icons, Firebase (optional)
