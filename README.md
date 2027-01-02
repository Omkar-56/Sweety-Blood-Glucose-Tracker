# Sweety – Blood Glucose Tracker

Sweety helps users track their blood glucose readings. After logging in, users can add, edit or delete readings and view them on a calendar. The reports page shows daily, month-to-date and monthly summaries, along with a line chart of daily averages.

I built the frontend with React, Vite, Tailwind CSS and Recharts. The backend uses Node.js, Express and PostgreSQL hosted on Supabase.

## Setup

You'll need Node.js, npm and a Supabase project. I tested the app with Node.js 24.

```bash
git clone https://github.com/Omkar-56/Sweety-Blood-Glucose-Tracker.git
cd Sweety-Blood-Glucose-Tracker
npm ci --prefix backend
npm ci --prefix frontend
```

### Database and environment

1. Open the SQL Editor in Supabase and run [Schema.sql](backend/db/Schema.sql) once to create the `users` and `readings` tables.
2. Copy [backend/.env.example](backend/.env.example) to `backend/.env`.
3. Set `DATABASE_URL` to your Supabase PostgreSQL connection string with your database password. Set `JWT_SECRET` using the command in the example file. Keep `PORT=5000` so the frontend can reach the backend.

## Run the app

Open two terminals in the project root.

**Terminal 1 – Backend**

```bash
cd backend
npm run seed
npm run dev
```

The seed script creates a demo user with 242 sample readings. You only need to run it once. It skips the account if it already exists.

**Terminal 2 – Frontend**

```bash
cd frontend
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) and sign up or use the demo account.

| Email | Password |
| --- | --- |
| `demo@sweety.test` | `SweetyDemo42!` |

## Tests

Run the backend tests from the project root. They cover authentication, readings and reports without connecting to Supabase.

```bash
npm test --prefix backend
```

## Notes

**Assumptions**

- Users can skip time slots. Only saved readings count towards the average.
- Month-to-date starts on the first of the selected month and ends on the selected date. The monthly report covers the entire previous month.

**What I'd improve with more time**

- Load readings for the selected month so the dashboard stays fast as more readings are added.
- Add frontend tests for the reading form and its validation messages.
