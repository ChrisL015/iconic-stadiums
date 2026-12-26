# PL_2: Iconic Stadiums

A full-stack web app for exploring iconic NFL, MLB, and MLS stadiums, at Iowa State University.

---

## Team Members
- **Connor Moroney**: Home, Stadium Explorer, Stadium Quiz, and Admin Dashboard pages; Stadium Catalog (with image upload) and Quiz Question APIs; project setup, database models, seed data, and the authentication backend (signup/login endpoints and role middleware)
- **Chris Lopez**: Login / Signup, Stadium Details, Visited Stadiums, and About & FAQ pages; Visits, Fun Facts, FAQ, Authors, and Project Info APIs; navbar, footer, protected routes, the shared `apiFetch` and login-token helpers, and the custom 404 and 500 error pages

## Project Description
Iconic Stadiums brings information about professional sports stadiums into one place. It started as our midterm project, a static site that read from a JSON file, and was rebuilt from scratch as a full-stack application:

- **Frontend:** React with React Router and Bootstrap (single-page app)
- **Backend:** Node.js and Express REST API
- **Database:** MongoDB with Mongoose

### Roles
| Role | Can do |
|---|---|
| Guest | Browse and search stadiums, view details and fun facts, play the quiz, read the About & FAQ page |
| User | Everything a guest can, plus track visited stadiums (date, 0.5–5 star rating in half-star steps, note) |
| Admin | Everything a user can, plus add, edit, and delete stadiums (with image upload), quiz questions, and FAQs from the Admin Dashboard, and fun facts from the Stadium Details page. Authors and project info can be changed through the API with an admin token |

### Pages
1. **Home:** hero banner, league cards, and a Stadium of the Day loaded from the database
2. **Login / Signup:** account creation and login with validation; redirects by role
3. **Stadium Explorer:** league tabs, search, sorting, and pagination
4. **Stadium Details:** stadium info, a "Mark as visited" form for logged-in users, history and fun facts (admins can add, edit, and delete facts here), and related stadiums
5. **My Visited Stadiums:** a logged-in user's visits with summary numbers; edit or remove visits
6. **Stadium Quiz:** multiple-choice rounds; answers are checked on the server
7. **Admin Dashboard:** manage stadiums, quiz questions, and FAQs (admins only)
8. **About & FAQ:** team, project info, data sources, and an FAQ accordion, all loaded from the database

Plus custom **404** and **500** pages.

### REST API
All responses are JSON. Errors return `{ "message": "..." }` with a matching status code (400, 401, 403, 404, 409, 500). Protected routes need an `Authorization: Bearer <token>` header from login.

| Feature | Endpoints | Access |
|---|---|---|
| Auth | `POST /api/auth/signup`, `POST /api/auth/login` | Public |
| Stadiums | `GET /api/stadiums` (league, search, sort, page, limit), `GET /api/stadiums/featured`, `GET /api/stadiums/counts`, `GET /api/stadiums/:id` | Public |
| | `POST /api/stadiums`, `PUT /api/stadiums/:id`, `DELETE /api/stadiums/:id` | Admin |
| Quiz | `GET /api/quiz/questions`, `POST /api/quiz/answer` | Public |
| | `GET /api/quiz/questions/all`, `POST /api/quiz/questions`, `PUT /api/quiz/questions/:id`, `DELETE /api/quiz/questions/:id` | Admin |
| Fun Facts | `GET /api/facts?stadium=<id>` | Public |
| | `POST /api/facts`, `PUT /api/facts/:id`, `DELETE /api/facts/:id` | Admin |
| Visits | `GET /api/visits`, `POST /api/visits`, `PUT /api/visits/:id`, `DELETE /api/visits/:id` | Logged in (own visits only) |
| FAQs | `GET /api/faqs` | Public |
| | `POST /api/faqs`, `PUT /api/faqs/:id`, `DELETE /api/faqs/:id` | Admin |
| Authors | `GET /api/authors` | Public |
| | `POST /api/authors`, `PUT /api/authors/:id`, `DELETE /api/authors/:id` | Admin |
| Project Info | `GET /api/project` | Public |
| | `PUT /api/project` | Admin |
| Images | `GET /assets/images/:filename` | Public |

## Setup Instructions

### Requirements
- **Node.js** 20.19 or newer (needed by Vite 8)
- **MongoDB** running locally on the default port (`mongodb://127.0.0.1:27017`)

### 1. Backend
```bash
cd backend
cp .env.example .env
# open .env and fill in JWT_SECRET and ADMIN_PASSWORD
npm install
npm run seed
npm run dev
```
- `.env` holds the port, database address, JWT secret, and the admin account the seed creates. Fill in `JWT_SECRET` and `ADMIN_PASSWORD` yourself before running the seed; the other defaults work for local use. To make a random JWT secret, run `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
- `npm run seed` loads the stadiums, FAQs, authors, quiz questions, project info, and images into the `iconic_stadiums` database and creates the admin account. Running it again only adds what is missing.
- `npm run seed -- --reset` clears the stadiums, facts, visits, quiz questions, FAQs, authors, project info, and images first, then reloads them. User accounts are kept. Use this if you seeded an older version of the data, since a plain `npm run seed` does not update records that already exist.
- The API runs at **http://localhost:8080** (check **http://localhost:8080/api/health**).

### 2. Frontend
In a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173**.

### Admin login
After seeding, log in with the admin account from `backend/.env`:
- Email: `admin@example.com`
- Password: the `ADMIN_PASSWORD` you chose

Any account created through the Sign up page is a regular user.

## Notes / Limitations
- The frontend must run on `http://localhost:5173` and the API on port 8080; the backend only accepts requests from that frontend address (CORS).
- Stadium and author photos are stored in MongoDB and served by the backend, so images only appear after `npm run seed`.
- Quiz scores are not saved.
- Each user can mark a stadium as visited once; visit dates cannot be in the future, and ratings go from 0.5 to 5 in half-star steps.
- No passwords are stored in this repo. `backend/.env` holds yours and is ignored by git.
- Data sources and image credits are listed on the About & FAQ page.
