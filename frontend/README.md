# Angel X — Frontend

React + Vite + Tailwind CSS frontend for Angel X.

## Stack

- **React 19** (JSX, no TypeScript)
- **Vite** for dev server & build
- **Tailwind CSS 4** (via `@tailwindcss/vite`)
- **React Router 7** for routing
- **Zustand** for auth state
- **Axios** for API calls
- **Oxlint** for linting

## Getting started

```bash
npm install
npm run dev       # start dev server (http://localhost:5173)
npm run build     # production build to dist/
npm run preview   # preview the production build
npm run lint      # run oxlint
```

## Project structure

Flat, single-purpose folders under `src/` (mirrors the backend's structure):

```
src/
  api/          API calls to the backend, one file per resource
  components/   Reusable UI + layout + domain components
  config/       Static config (nav items, etc.)
  hooks/        Shared React hooks
  lib/          Small utilities (axios instance, formatting, cn, calendar, download)
  pages/        Route-level pages (prefixed by role: Admin*, Investor*, Startup*, or public pages)
  routes/       Route guards (ProtectedRoute, GuestRoute, StatusRoute)
  store/        Zustand stores
  App.jsx       Route definitions
  main.jsx      App entry point
```

The `@` import alias points to `src/` (configured in `vite.config.js`), so imports look like:

```js
import { Button } from "@/components/Button";
import { getMyProfile } from "@/api/profile";
```

## Notes

- This project does not use TypeScript — everything is plain JS/JSX. There is no `tsconfig.json`; none is needed since Vite handles JSX transpilation directly via `@vitejs/plugin-react`.
