# Fieldnote Events backend walkthrough

## Where the project stands

The source contains the core API for organizer accounts, event publishing, public registration, participant management, image uploads, and confirmation emails.

A local smoke test on Node 22 and a MongoDB replica set exercised signup, login, uploads, event editing and publishing, public registration, capacity limits, email previews, participant search and CSV export, and event deletion. Live SMTP delivery still needs verification with configured credentials.

- The checkout includes `.env.example`. Create a local `.env` with a real session secret and a MongoDB connection. Registration and deletion use transactions, which require a replica set. A single-node replica set is sufficient for local development.
- `package.json` declares `db:local` and `seed`. Their entry points, `scripts/local-mongo.js` and `scripts/seed.js`, still need to be written.
- `index.html` points to `client/main.jsx`. The React entry point is pending. You can exercise the API independently.

## Read the code in this order

| Location | What to look for |
| --- | --- |
| [server/index.js](server/index.js) | Starts the process. It reads configuration, creates the app, connects to MongoDB, waits for model indexes, then starts listening. |
| [server/app.js](server/app.js) | Assembles Express, mounts each router under its URL prefix, and installs the shared error handler. |
| [server/routes/](server/routes/) | Maps HTTP methods and relative paths to controllers. It also shows where session checks and rate limits apply. |
| [server/controllers/](server/controllers/) | Handles requests and responses. Start with the organizer event controller, then follow the public registration controller into its service. |
| [server/services/](server/services/) | Contains the registration transaction, event lookups and slug creation, password hashing, and confirmation email delivery. |
| [server/models/](server/models/) | Contains one Mongoose model per file. Look for `ref`, `unique`, and `schema.index` to see relationships and indexes. |
| [server/validators/](server/validators/) | Contains the Zod request schemas. Read `event.validator.js` for the event payload and `registration.validator.js` for the custom answer rules. |
| [server/middleware/](server/middleware/) | Contains organizer session checks, rate limiting, and HTTP error handling. |
| [shared/event.js](shared/event.js) | Holds the shared field and section types and the rules for when registration is open. |

For a concrete example, follow `POST /api/public/events/:slug/registrations` from [app.js](server/app.js) to [public-event.routes.js](server/routes/public-event.routes.js), [public-event.controller.js](server/controllers/public-event.controller.js), and [registration.service.js](server/services/registration.service.js). The service writes through the Event and Registration models.

## Start with the data model

```text
Organization ── owns ──► Event ── receives ──► Registration
     ▲                                            │
     └──────── Registration stores this ID ────────┘
```

- **Organization** stores the organizer's profile, unique email, and password hash. Mongoose excludes `passwordHash` from normal queries. Login explicitly selects it to check the password.
- **Event** stores a reference to the organization, a unique public `slug`, event details, page design, custom form fields, ticket categories, and registration limits. Page sections, field definitions, and tickets are embedded in the event document. A ticket's `quantity` is its capacity and `booked` is how many registrations used it. The event's `limit` and `registrationCount` track capacity across all tickets.
- **Registration** stores references to both the event and organization, a unique confirmation code, attendee details, and the selected ticket. It also stores the ticket name and copies each answer's field ID, label, and type, so an older registration retains the labels used when it was submitted.

Mongoose schemas define how documents are stored. Zod schemas check incoming requests before the route writes those documents. For example, Zod checks that an event ends after it starts, while Mongoose stores both values as dates.

## Follow three requests

### 1. Sign up as an organizer

`POST /api/auth/signup` validates and normalizes the input, hashes the password with scrypt and a random salt, then writes an `Organization`. It returns the organizer profile and sets the `fieldnote_session` cookie. That cookie contains an organization ID, an expiry time, and a signature computed with `SESSION_SECRET`. On a protected request, `requireOrganization` verifies the cookie, loads the organizer, and makes it available as `req.organization`.

### 2. Create and publish an event

`POST /api/events` checks the session, validates the event payload, and creates a draft with a slug derived from the event name. `PATCH /api/events/:id/status` with `{"action":"publish"}` makes it publicly available at `GET /api/public/events/:slug`. Organizer routes use the MongoDB event ID. Public routes use the slug. `findOwnedEvent` includes both the event ID and the organizer's ID in its database query, so an organizer can only act on their own events.

When updating via `PUT /api/events/:id`, send the complete event payload with the `revision` from the current event. The route checks for a stale edit, preserves existing ticket booking counts, and rejects capacity changes that would put existing registrations over the new limits.

### 3. Register for a published event

`POST /api/public/events/:slug/registrations` takes an attendee's name, email, optional phone, a ticket ID, and an `answers` object keyed by custom field UUID. Use `{}` for an event with no custom answers. The handler checks the registration window, event capacity, ticket capacity, and custom answers. It increments the booking counts and inserts the registration in one MongoDB transaction, so the writes commit together. After the commit, it attempts the confirmation email and returns a registration code and `emailStatus` (`sent`, `preview`, or `failed`). A mail failure leaves the saved registration valid.

## API map

| Method and path | What it does |
| --- | --- |
| `GET /api/health` | Checks that the API is responding. |
| `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` | Manages the organizer session and reads the current profile. |
| `GET /api/dashboard` | Returns organizer totals, upcoming and past events, and recent registrations. |
| `GET /api/events`, `POST /api/events` | Lists the organizer's events or creates a draft. |
| `GET /api/events/:id`, `PUT /api/events/:id`, `DELETE /api/events/:id` | Reads, updates, or deletes an owned event. Deletion removes its registrations in the same transaction. |
| `PATCH /api/events/:id/status` | Accepts `publish`, `unpublish`, `close`, `reopen`, or `cancel` in the `action` field. |
| `GET /api/events/:id/participants` | Lists registrations with pagination and optional search, ticket, and date filters. |
| `GET /api/events/:id/participants.csv` | Downloads the filtered results as CSV, including saved custom answers. |
| `POST /api/uploads` | Stores an image and returns its URL. `?purpose=organization-logo` also updates the organizer profile. |
| `GET /api/public/events/:slug` | Reads the public event and current ticket availability. |
| `POST /api/public/events/:slug/registrations` | Registers an attendee for the event. |

## Run the API on its own

1. Install dependencies with `npm ci` if needed. Use Node 22.12 or later.
2. Copy `.env.example` to `.env`, replace the placeholder `SESSION_SECRET` with a random string of at least 32 characters, and set `MONGODB_URI` to a running MongoDB replica set. The example expects port `27018` and replica set `rs0`.
3. Run `npm run dev:api` from the repo root. Once Express starts, open `http://127.0.0.1:4000/api/health` and look for `{"ok":true}`.
4. In an API client, sign up and keep the cookie from the response for organizer requests. Create an event, publish it, load it by slug, register an attendee, then fetch the participant list and CSV using the organizer cookie. Leave SMTP unset to inspect the confirmation in `.local/mail/`.

## Git status when this guide was written

The project is already a local Git repository on `main`. Its initial commit is `86a5f7a` (`Set up MERN application and development tooling`). The `server/` and `shared/` source files were untracked. There was no configured remote. The local history identifies the initial commit author and committer, but it does not establish who ran `git init` or whether a hosted copy exists elsewhere.
