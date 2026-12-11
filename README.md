# Fieldnote Events

Fieldnote Events is a full-stack event management and registration app. Organizers can create an event, publish a public registration page, and manage attendees from a dashboard. Attendees can register from the event link without creating an account.

## Workflow

1. **Create an organizer account.** Sign up or sign in to open the organizer dashboard.
2. **Set up an event.** Create a draft with event details, a registration window, overall capacity, ticket categories, and any custom questions.
3. **Publish and share.** Publish the draft and use **View public event** to get the attendee link at `/e/<slug>`.
4. **Register as an attendee.** Open the public page, select an available ticket, and submit the form. A successful submission displays a confirmation code.
5. **Manage registrations.** Return to the dashboard to see totals and recent signups, or open the event's participant list to search and download a CSV. Use the event editor to close or reopen registration, unpublish the event, or cancel it.

## Features

| Area | What you can do |
| --- | --- |
| Organizer accounts | Sign up, sign in, and sign out. Organizer sessions use signed HTTP-only cookies. |
| Dashboard | View total registrations, active published events, upcoming events, and recent signups. Open an event editor or participant list directly. |
| Event management | Create and edit drafts, publish or unpublish events, close or reopen registration, and cancel events. Existing registrations remain available after unpublishing or cancellation. |
| Tickets and capacity | Create multiple ticket categories with individual quantities and set an overall event limit. MongoDB transactions keep bookings and registration counts consistent when attendees register concurrently. |
| Custom questions | Add required or optional fields using short text, long text, email, phone, number, date, dropdown, radio buttons, or checkboxes. |
| Public registration | Share a public event page, show ticket availability, accept registrations during the configured window, and issue a unique confirmation code. |
| Participants | Search and paginate attendee records and export CSV files that include custom answers. |
| Confirmation emails | Send confirmation emails through SMTP when configured. Local development saves email previews to `.local/mail/` when SMTP is unset. |

The API also supports image uploads for logos and banners, public-page configuration, ticket and date filters for participants, and event deletion. See the [backend guide](BACKEND_GUIDE.md#api-map) for those endpoints.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React, React Router, Vite, and CSS |
| Backend | Node.js and Express |
| Database | MongoDB replica set and Mongoose |
| Validation | Zod |
| Email | Nodemailer |
| Tests | Node.js test runner |

The client and server live in the same repository. Vite proxies API requests to Express during development. After a production build, Express serves the React app and the API from one origin.

```text
client/                 React pages, components, and API client
server/
  routes/               Express routes
  controllers/          Request handlers and responses
  services/             Registration transactions, email, and other operations
  models/               Mongoose data models
  middleware/          Sessions, rate limiting, and error handling
  validators/           Zod request schemas
  domain/               Event rules and registration options
  scripts/              Development and database commands
  test/                 Backend unit and integration tests
```

## Setup and run locally

You need **Node.js 22.12 or later**, npm, and either a **MongoDB Atlas cluster** or **MongoDB Community Server** for a local replica set. Registration and event deletion use MongoDB transactions.

### 1. Install dependencies and create the environment file

```sh
git clone https://github.com/RudranshPanchal/Event-Management-App.git
cd Event-Management-App
npm ci
```

Copy `.env.example` to `.env` with `Copy-Item .env.example .env` in PowerShell or `cp .env.example .env` in Bash. Set `SESSION_SECRET` to a random value of at least 32 characters. You can generate one with:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Keep real credentials in `.env`, which Git ignores. The example settings use API port `4000` and frontend origin `http://localhost:5173`.

### 2. Connect MongoDB

- **Atlas:** Set `MONGODB_URI` to the connection string from Atlas using your database user credentials. Use `fieldnote` as the database name for a fresh setup, and ensure your IP is allowed in the Atlas project's Network Access settings.
- **Local MongoDB:** Keep the example `MONGODB_URI` and run `npm run db:local`. The command starts or reuses a single-node replica set at `127.0.0.1:27018`. Keep its terminal open if it launched MongoDB. If `mongod` is outside your PATH, set `MONGOD_PATH` to the executable.

### 3. Start the app

```sh
npm run dev
```

This starts React and Express together. Open [http://localhost:5173](http://localhost:5173) and create an organizer account. The API health endpoint is [http://127.0.0.1:4000/api/health](http://127.0.0.1:4000/api/health).

For a demo with local MongoDB, run `npm run seed` after the replica set is ready. The command prints the organizer's password on the first run and creates a published event at `/e/fieldnote-demo-workshop`.

### Other commands

| Command | What it does |
| --- | --- |
| `npm run dev:api` | Starts the Express API in watch mode. |
| `npm run dev:web` | Starts the Vite frontend. Run this with the API already running. |
| `npm test` | Runs unit tests. Set `FIELDNOTE_TEST_MONGODB_URI` to a local replica set to include the integration test. |
| `npm run build` | Builds the React app into `dist/`. |
| `npm start` | Starts Express. After a build, open `http://127.0.0.1:4000` to use the app served by Express. |

See the [backend guide](BACKEND_GUIDE.md) for a code walkthrough, the API map, and integration test setup.
