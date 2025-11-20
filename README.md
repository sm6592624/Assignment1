# Fullstack Developer Intern Assignment

Project summary

- Backend: Node.js + Express service that fetches users from https://randomuser.me and stores them in a MySQL table.
- Frontend: Vue.js + Vuetify application that consumes the backend API and displays users in a paginated, editable data table.

Quick start (Windows PowerShell)

1. Install MySQL and create a database (example name: `assignment_db`).
2. Copy `backend/.env.example` to `backend/.env` and update DB credentials.

Backend

```powershell
cd 'C:\Users\sm659\assignment\backend'
npm install
npm run dev
```

Seed database (after backend is running):

```powershell
# POST request to seed 1000 users
Invoke-RestMethod -Method POST -Uri 'http://localhost:3000/api/users/fetch'
```

Frontend

```powershell
cd 'C:\Users\sm659\assignment\frontend'
npm install
npm run serve
```

API endpoints

- POST /api/users/fetch — fetch randomuser.me data and insert into the database until 1000 records exist.
- GET /api/users?page=1&perPage=25&name=&email=&city= — list users with pagination and optional filters.
- PUT /api/users/:uuid — update name, email, or city for a user.

Notes

- Configure `backend/.env` with DB_HOST, DB_USER, DB_PASSWORD, DB_NAME, and PORT before starting the backend.
- The backend creates the `users` table if it does not exist.
