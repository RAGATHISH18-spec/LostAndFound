# CampusFind

CampusFind is a responsive React + Vite frontend for a campus lost-and-found application. The current build includes a demo experience with local browser storage, so the public and authenticated screens can be explored before a backend is connected.

## Run locally

```sh
npm install
npm run dev
```

Use one of these demo accounts on the login screen:

| Role | Email | Password |
| --- | --- | --- |
| Student | `student@campusfind.demo` | `Campus123!` |
| Staff | `staff@campusfind.demo` | `Campus123!` |

The login screen can fill either demo account for you. Registration and staff registration are also available. Demo user, item, claim, and notification data is stored in `localStorage`.

Use the floating sun/moon control to switch between light and dark themes. Your theme preference is saved in the browser.

## Backend integration (MongoDB + Express + Socket.IO)

The MongoDB backend lives in `server/` (`Express`, `Mongoose`, `Socket.IO`, `bcryptjs`, `jsonwebtoken`, `multer`).

1. Ensure MongoDB is running locally (default `mongodb://127.0.0.1:27017/campusfind`) or set `MONGODB_URI` in `server/.env` (copy from `server/.env.example`).
2. Install and start the backend:

```sh
cd server
npm install
npm run seed   # optional: server also auto-seeds empty databases on startup when AUTO_SEED=true
npm run dev
```

3. Ensure `LOSTFIND/.env.local` has:

```sh
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

4. Start the frontend from `LOSTFIND/`:

```sh
npm run dev
```

The backend exposes `/api/health`, `/api/auth/*`, `/api/items` (including `/api/items/matches`), `/api/claims`, `/api/notifications`, `/api/dashboard`, and `/api/upload`, plus real-time Socket.IO `"notification"` events. Do not put secrets in Vite environment variables; values prefixed with `VITE_` are exposed to the browser.

## Included flows

- Public landing page, login, student/staff registration, forgot-password, and reset-password screens.
- Student reports, possible matches, item details, claims, notifications, and profile.
- Staff inventory, item status updates, claim review, and dashboard analytics.
- Responsive layouts, Zod-validated forms, image preview, toast feedback, and Socket.IO notification wiring.
