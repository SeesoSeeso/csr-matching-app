CSR Volunteer Matching System
================================

Stack:
- Frontend: React.js
- Backend: Express.js + MongoDB (Mongoose)
- Auth: JWT (basic login/register)
- Testing: Jest + Supertest (backend)
- CI/CD: GitHub Actions workflow set up to run tests and build
- Local dev: `concurrently` to run frontend + backend together

Main Roles for the project report (from spec):
- Person-In-Need (PIN)
- CSR Representative (CSR Rep)
- Platform Admin / Manager

Features currently scaffolded:
- User registration & login (JWT)
- Create & list help requests
- Protected routes (only logged-in users can create requests)
- Basic React UI to login, view requests, and create a new request

How to run (local dev)
----------------------

1. Install root deps for concurrent dev:
   npm install

2. Backend setup:
   cd backend
   npm install
   copy `.env.example` to `.env` and fill in values
   npm run dev

   This starts Express at http://localhost:5000

3. Frontend setup:
   cd frontend
   npm install
   npm start

   This starts React at http://localhost:3000

4. Combined (root):
   npm run dev
   (Runs both frontend and backend together)

Testing (TDD evidence)
----------------------

cd backend
npm test

This runs Jest + Supertest on the Express API.

CI/CD
-----

GitHub Actions workflow is in `.github/workflows/node.yml`.
It installs backend deps, runs tests, then installs frontend deps and builds the React app.

Security Notes / Ethics
-----------------------

- Passwords are hashed (bcryptjs)
- JWT is used for session auth instead of storing plaintext credentials
- You must NOT commit your real `.env` with secrets or production DB URI to version control
