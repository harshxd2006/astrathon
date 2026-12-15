# ASTRATHON — Physics × Artificial Intelligence

Interactive, asset-driven expedition website and submission backend for **ASTRATHON**, built with vanilla HTML5, CSS3, modular ES JavaScript, Vite, GSAP ScrollTrigger, Lenis smooth scroll, Express, and PostgreSQL / Supabase PostgreSQL.

---

## Project Architecture

```text
astrathon/
├── index.html                  # Semantic single-page application shell
├── vite.config.js              # Vite config + /api proxy to Express (127.0.0.1:3001)
├── css/
│   ├── tracks.css              # 5-stage Saturn flyby, 4 challenge tracks & 3 special awards
│   ├── timeline.css            # 7-phase IST mission timeline styles
│   ├── contact.css             # Accessible contact section & validation styles
│   ├── motion.css              # Cinematic flight stages, astronaut, Earth horizon
│   ├── cinema.css              # Visual scene grading & base chapter styles
│   ├── sections.css            # Core editorial grids, modal, footer, FAQ
│   └── ...
├── js/
│   ├── main.js                 # Coordinated bootstrap (Lenis, GSAP, tracks, timeline, forms)
│   ├── config/
│   │   ├── event-timeline.js   # Centralized IST (Asia/Kolkata) schedule & status logic
│   │   ├── tracks.js           # 4 official challenge tracks & preview imagery
│   │   └── awards.js           # 3 special award categories & prize structure
│   ├── animations/
│   │   ├── saturn-animation.js # Hybrid Cassini 5-stage orbital flyby choreography
│   │   ├── track-animation.js  # Track accordion & preview crossfade motion
│   │   └── timeline-animation.js # Scroll-synced progression rail & milestone reveals
│   ├── components/
│   │   ├── contact-form.js     # Client validation & live POST /api/contact wiring
│   │   ├── timeline.js         # Schedule hydration & dynamic status evaluation
│   │   ├── tracks.js           # Keyboard-accessible track list + awards hydration
│   │   └── interactions.js     # FAQ accordion & registration modal behavior
│   └── core/
│       └── animation-manager.js # Lifecycle registry & matchMedia coordination
├── server/
│   ├── index.js                # Standalone Node.js / Express HTTP entrypoint
│   ├── app.js                  # Express router (/api/health, /api/contact, /api/admin/*)
│   ├── validation.js           # Server normalization, RFC-style email check, honeypot, SHA-256 hash
│   ├── rate-limit.js           # Per-IP sliding-window rate limiter
│   ├── db.js                   # Parameterized pg.Pool + Supabase REST database adapter
│   └── notifier.js             # Optional non-blocking Resend organizer email hook
├── api/
│   ├── contact.js              # Serverless export wrapping Express app for Vercel / Node runtimes
│   └── submissions.js          # Serverless export for organizer endpoints
└── database/
    └── migrations/
        └── 001_create_contact_submissions.sql
```

---

## Local Development Instructions

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```
   Fill in your PostgreSQL or Supabase credentials (see **Database Setup** below).
3. **Run frontend and backend locally** (in two terminals):
   - Terminal 1 — Backend API (runs on `PORT=3001` by default):
     ```bash
     npm run dev:api
     ```
   - Terminal 2 — Vite frontend dev server (proxies `/api/*` to `http://127.0.0.1:3001`):
     ```bash
     npm run dev
     ```
4. **Build and serve production bundle from Express**:
   ```bash
   npm run build
   npm start
   ```

---

## Backend Setup & Database Setup

The backend supports either direct **PostgreSQL** (`DATABASE_URL` via `pg.Pool`) or **Supabase PostgreSQL** (either Postgres pooler `DATABASE_URL` or `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`).

### 1. Apply the database migration

Run `database/migrations/001_create_contact_submissions.sql` against your database (`psql`, Supabase SQL Editor, or your migration runner):

- Creates `public.contact_submissions` with constraints (`full_name`, `email`, `subject`, `message`, optional `phone`, `inquiry_type` `'contact' | 'registration'`, `submission_hash`, `status` `'new' | 'read' | 'replied' | 'archived'`, `created_at`, `updated_at`).
- Enables **Row Level Security (RLS)** and revokes all permissions from `anon` and `authenticated` roles so stored submissions are never publicly readable from Supabase client keys.
- Creates automatic `updated_at` trigger (`set_contact_updated_at`) and duplicate-detection index `(submission_hash, created_at DESC)`.

When connected via `DATABASE_URL`, `server/db.js` also executes `CREATE TABLE IF NOT EXISTS public.contact_submissions` defensively on first query, while running the full SQL migration establishes RLS policies and triggers.

---

## Environment Variables (`.env.example`)

| Variable | Required | Description |
| :--- | :---: | :--- |
| `PORT` | No | Express server port (default `3001`) |
| `DATABASE_URL` | Yes* | PostgreSQL / Supabase pooler URI (*or provide Supabase REST pair below) |
| `DATABASE_SSL` | No | Set `true` for Supabase or TLS-enforced PostgreSQL |
| `SUPABASE_URL` | Optional* | Supabase project URL for server-side REST mode |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional* | Supabase service-role secret key (never expose to browser) |
| `ORGANIZER_API_TOKEN` | Recommended | Secret Bearer token protecting `/api/admin/submissions` (`openssl rand -hex 32`) |
| `CORS_ORIGIN` | No | Comma-separated origin allowlist when hosting frontend separately from API |
| `RATE_LIMIT_MAX` | No | Max contact/registration requests per window per IP (default `5`) |
| `RATE_LIMIT_WINDOW_MS` | No | Rate-limit window in milliseconds (default `900000` = 15 min) |
| `RESEND_API_KEY` | Optional | Resend API key for optional organizer email alerts |
| `NOTIFY_FROM_EMAIL` | Optional | Verified sender address for organizer notifications |
| `NOTIFY_TO_EMAIL` | Optional | Comma-separated organizer recipient email(s) |

---

## Contact Form & Organizer Notifications Configuration

Both the dedicated **Contact the team** section (`#contact-form`) and the **Builder Registration** modal (`#register-form`) submit JSON via `POST /api/contact`:

- **Validation & Anti-Spam**:
  - Normalized length caps on `fullName` (`2–120`), `email` (`<=254`, RFC-style check), `subject` (`3–160`), `message` (`10–3000`), and optional `phone` (`7–30`).
  - Hidden honeypot field (`website`) silently blocks automated bot submissions (`400`).
  - Duplicate SHA-256 content guard (`email | subject | message`) returns `409 Conflict` if the exact message was received within the last 10 minutes.
  - Per-IP sliding-window rate limiter returns `429 Too Many Requests` with `Retry-After`.
  - Success message (`"Message received. Our Astrathon team will get back to you."`) renders only after a verified `201 Created` database write.
- **Email Alerts (Optional, Non-Blocking)**:
  - Set `RESEND_API_KEY`, `NOTIFY_FROM_EMAIL`, and `NOTIFY_TO_EMAIL` in `.env` to send organizer alerts after DB persistence.
  - If unconfigured, form persistence continues operating cleanly and email failures never fail or block user submissions.

---

## How Organizers View & Manage Submissions

Stored messages are never exposed publicly. Organizers have two secure options:

1. **PostgreSQL / Supabase Studio Dashboard**: Inspect rows in `public.contact_submissions`.
2. **Authenticated Admin Endpoints** (requires `Authorization: Bearer <ORGANIZER_API_TOKEN>`):
   - **List submissions** (filterable by `status`, `limit`, `offset`):
     ```bash
     curl -H "Authorization: Bearer $ORGANIZER_API_TOKEN" \
       "https://your-domain.example/api/admin/submissions?status=new&limit=50"
     ```
   - **Update workflow status** (`new`, `read`, `replied`, `archived`):
     ```bash
     curl -X PATCH -H "Authorization: Bearer $ORGANIZER_API_TOKEN" \
       -H "Content-Type: application/json" \
       -d '{"status":"replied"}' \
       "https://your-domain.example/api/admin/submissions/<SUBMISSION_UUID>"
     ```

---

## Updating Event Timeline Dates (`IST / Asia/Kolkata`)

All hackathon schedule data lives in `js/config/event-timeline.js`:

- `EVENT_TIMEZONE = 'Asia/Kolkata'` enforces IST formatting across the website.
- Unconfirmed stages set `startIso: null`, `endIso: null`, and `displayTime: 'To be announced'` so no invented dates appear.
- Once official dates are confirmed, fill in explicit ISO-8601 IST timestamps (for example, `'2027-02-14T09:00:00+05:30'`) and `displayTime`:
  - `computeMilestoneStatus(milestone, now)` automatically derives `upcoming`, `ongoing` (only when `now` falls strictly inside `[startIso, endIso]`), or `completed`.

---

## Updating Challenge Tracks & Special Awards

- **Challenge Tracks** (`js/config/tracks.js`): Exports `CHALLENGE_TRACKS` containing the 4 official themes:
  1. `01` — `Quantum and Emerging Technologies`
  2. `02` — `Cosmos: Space and Astrophysics`
  3. `03` — `Energy and Earth Systems`
  4. `04` — `Open Innovation in Physics`
  Also remember to update matching `<option>` entries in `index.html` `#reg-track` if official categories change later.
- **Special Award Categories** (`js/config/awards.js`): Exports `SPECIAL_AWARDS` (`Best Beginner Hack`, `Best All-Girls Team`, `Best Postgraduate Hack (M.Sc./M.Tech.)`) and `PRIZE_TIERS`. Both `TracksController` (`#challenges` & `#prizes`) hydrate directly from these two files.

---

## Saturn Orbital Flyby Architecture

Implemented in `js/animations/saturn-animation.js` and `css/tracks.css`:

- Because Saturn and its cast shadow intersect in `04-planetary-scene.jpg`, splitting the rings cleanly behind and in front of a rotating flat cutout would introduce dark-shadow ghosting. Instead, Astrathon preserves `planet-subject-large.webp` / `small.webp` inside a **hybrid 2.5D Cassini orbital flyby**:
  1. **`.planet-stars`**: Deep starfield drifting in counter-parallax.
  2. **`.planet-rim`**: Soft atmospheric gold/amber rim light whose ambient pulse pauses automatically when `#saturn-stage` leaves the viewport (`ScrollTrigger.onToggle`) or when the browser tab becomes hidden (`visibilitychange`).
  3. **`.planet-subject`**: 3D perspective camera approach (`perspective: 1200px`) scrubbed seamlessly across 5 orbital stages (`Distant observation` → `Orbital approach` → `Ring exploration` → `Orbital passage` → `Track reveal`), reversing cleanly on upward scroll.
  4. **`.saturn-orbital-dust`**: Tilted foreground ring-plane micro-grain layer traversing at higher parallax speed across Saturn's ring plane.

---

## Mobile Performance & Reduced Motion Considerations

- Scroll distance for Saturn's flyby compresses cleanly on `<900px` viewports, and mobile (`<=700px`) serves smaller responsive `.webp` variants (`planet-subject-small.webp`, `01..05` mobile track previews).
- Animations animate only GPU-composited properties (`transform` and `opacity`), avoid full-screen continuous canvas/WebGL loops or blurred filters over scroll, and inspect `prefers-reduced-motion: reduce` in `js/animations/saturn-animation.js`, `track-animation.js`, and `timeline-animation.js` to reveal static compositions cleanly without scroll scrubbing.

---

## Deployment Notes

- **Combined Node Host (Render, Railway, Fly.io, VPS)**:
  1. Build frontend assets: `npm run build`.
  2. Configure `.env` variables in the host dashboard.
  3. Run `npm start` (`node server/index.js`), which serves both `/api/*` and the compiled `dist/` frontend.
- **Vercel / Serverless**:
  - `api/contact.js` and `api/submissions.js` export Express-backed handlers alongside the static Vite `dist/` build; configure all environment variables (`DATABASE_URL`, `ORGANIZER_API_TOKEN`, optional `RESEND_API_KEY`) in the Vercel project settings.
