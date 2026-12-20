<<<<<<< HEAD

## Screenshots

### Dashboard Overview
![MediCore Clinical OS Dashboard](docs/dashboard.png)

### Secondary View
![MediCore Clinical OS View 2](docs/dashboard1.png)
=======
# MediCore HMS (Hospital Management System)

Full-stack Hospital Management System featuring **MediCore Clinical OS**, a dark-glass clinical dashboard with live MySQL-backed CRUD workflows.

## Features
- Live KPI cards (patients, active doctors, appointments, admissions)
- Bed occupancy ring (`conic-gradient`) and payment overview with fallback logic
- Recent appointments, department overview, and quick actions
- Core modules: Patients, Doctors, Appointments, Encounters, Beds/Admissions, Invoices, and Payments

## Tech Stack
- **Frontend:** React, Vite, Tailwind CSS
- **Backend:** Node.js, Express
- **Database:** MySQL

## Run Locally
1. Configure MySQL schema from `database/` and create `backend/.env` (keep `.env` out of Git).
2. Backend: `cd backend && npm install && npm start`
3. Frontend: `cd frontend && npm install && npm run dev` (`http://localhost:5173`)

## Repo Hygiene
- Keep `backend/.env`, `node_modules/`, and `backups/` ignored in `.gitignore`.
>>>>>>> 464dc4cc80e4fdb37ff39b993c17c90a24f365a8
