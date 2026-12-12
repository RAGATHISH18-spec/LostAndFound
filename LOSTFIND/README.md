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

## Backend integration

Copy `.env.example` to `.env.local` and set `VITE_API_URL` and `VITE_SOCKET_URL` for the Express API and Socket.IO server. With `VITE_API_URL` set, item tables call `GET /items` with `kind`, `page`, `limit`, `search`, `category`, `status`, and `sort` query parameters. The endpoint should return `{ "items": [], "total": 0 }`. The Axios instance and paginated item-fetch helper are in `src/api.js`. Replace the demo state handlers in `src/App.jsx` with API calls as the remaining backend endpoints are defined. Do not put secrets in Vite environment variables; values prefixed with `VITE_` are exposed to the browser.

## Included flows

- Public landing page, login, student/staff registration, forgot-password, and reset-password screens.
- Student reports, possible matches, item details, claims, notifications, and profile.
- Staff inventory, item status updates, claim review, and dashboard analytics.
- Responsive layouts, Zod-validated forms, image preview, toast feedback, and Socket.IO notification wiring.
