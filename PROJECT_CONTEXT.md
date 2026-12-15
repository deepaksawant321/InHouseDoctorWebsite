# PROJECT_CONTEXT.md — InHouseDoctorWebsite (Web)

Related project: [in-house-doctor-backend](../in-house-doctor-backend/PROJECT_CONTEXT.md) (NestJS API)

## A. Project Overview

"Doctor Doorstep" — a home-doctor-visit booking platform (public marketing site + patient dashboard + admin panel) for the Mumbai market.

- **Stack**: Next.js 16.2.7 (App Router), React 19.2.4, TypeScript, MUI 9, Emotion, TanStack Query v5, React Hook Form, Axios, Recharts, Framer Motion.
- **Architecture**: Single Next.js app serving three surfaces from one `src/app`: public site, patient `dashboard`, and `admin` panel (all client-rendered against a separate NestJS API, no server actions/DB access in this repo).
- **Next.js version note**: this is the standard npm release of Next.js 16, not a fork. It has breaking changes vs. older versions, so follow [AGENTS.md](AGENTS.md) and check `node_modules/next/dist/docs/` before using an API. Middleware is authored as **`src/proxy.ts`** (the Next 16 name; default-exported `proxy()` function + `config.matcher`), not `middleware.ts`.

## B. Project Structure

| Path | Purpose |
|---|---|
| `src/app/` | Route segments (App Router). Public pages, `book/*` (multi-step booking flow), `dashboard/*` (patient area), `admin/*` (admin area, has its own `login` and a `(dashboard)` route group) |
| `src/app/blog`, `src/app/locations` | SEO content pages |
| `src/app/sitemap.ts`, `src/app/robots.ts` | Next.js metadata route conventions |
| `src/proxy.ts` | Middleware equivalent — currently only forces `doctordoorstep.com` → `https://www.doctordoorstep.com` |
| `src/providers/` | `AppProvider` (root composition), `ThemeProvider` (MUI theme), `BookingProvider` (booking wizard state) |
| `src/services/api.ts` | **Single source of truth for all backend calls**, grouped by domain (`authApi`, `adminApi`, `bookingsApi`, `paymentsApi`, `doctorsApi`, `cmsApi`, etc.) |
| `src/services/apiClient.ts` | Axios instance: base URL from `NEXT_PUBLIC_API_URL`, attaches JWT from `localStorage` (`adminToken` on `/admin/*` paths, `token` elsewhere), 401 interceptor clears that same token and redirects to `/admin/login` or `/login`, also chosen by the current page path |
| `src/features/home/*` | Landing-page sections (Hero, TrustBar, ServicesSection, FaqSection, Testimonials, CtaBanner, DoctorProfiles, etc.) |
| `src/features/booking/*` | `BookingStepper`, `OTPInput`, `UploadZone` — used across `book/*` steps |
| `src/features/admin/*` | Admin chrome/widgets: `AdminHeader`, `AdminSidebar`, `DataTable`, `StatsCard`, `ChartCard`, `StatusBadge` |
| `src/components/layout/` | `Header`, `Footer` (site chrome, in root layout) |
| `src/components/{common,landing,ui}` | Shared presentational components |

## C. Web Application

- **Routing**: App Router, file-based. Route groups: `admin/(dashboard)` separates the authenticated admin shell from `admin/login`. Dynamic segments: `admin/(dashboard)/bookings/[id]`, `admin/(dashboard)/doctors/[id]`, `dashboard/patients/edit/[id]`, `blog/[slug]`.
- **Booking flow** (`app/book/*`): linear wizard — `service` → `patient` → `address` → `schedule` → `prescription` (optional) → `payment` → `booking-success`. Wizard state lives in `BookingProvider` (React context, persisted per tab in `sessionStorage` — patientId/name, serviceId/name/amount, addressId, symptoms, scheduledDate, preferredTime; the chosen prescription file is in-memory only and is lost on refresh). Has its own `layout.tsx` to wrap the steps.
- **State management**: server data is loaded with `useEffect` + local state (the TanStack Query client is set up in `AppProvider`, but no page uses it yet), React Context for the booking wizard, `localStorage` for auth tokens (no global client-state library like Redux/Zustand).
- **API integration**: Client calls go through `src/services/api.ts` → `apiClient` (Axios); add new backend calls there following the per-domain export pattern. Existing exceptions: server-side `fetch` for public content (`serverApi.ts`, `services/[slug]/page.tsx`, `sitemap.ts`), the OTP calls in `login/page.tsx`, and authenticated file downloads in `utils/files.ts`.
- **Auth model**: Two independent JWTs stored in `localStorage` — `token` (patient) and `adminToken` (admin) — selected by whether the current path starts with `/admin`. Login is OTP-based for patients (`/auth/send-otp` and `/auth/login-with-otp`, called directly from `login/page.tsx`), email+password for admins (`adminAuthApi.login`).
- **UI conventions**: MUI as the component library + theme (`ThemeProvider`), Emotion for styling, Inter font via `next/font/google`, Framer Motion for animation, Recharts for admin dashboard charts.
- **SEO**: Centralized metadata in root `layout.tsx` (canonical domain `https://www.doctordoorstep.com`, OG/Twitter cards); `sitemap.ts`/`robots.ts` present.

## D. API Application

See [in-house-doctor-backend/PROJECT_CONTEXT.md](../in-house-doctor-backend/PROJECT_CONTEXT.md) for full detail. Summary: NestJS + TypeORM + MSSQL, JWT auth, base URL default `https://api.doctordoorstep.com/api` (overridable via `NEXT_PUBLIC_API_URL`), API port falls back to 3001 when `PORT` is unset (`.env.example` here expects 5000).

## E. Database

Not accessed directly from this repo — all persistence is via the NestJS API.

## F. Business Logic

- Booking is a multi-step client-side wizard that only calls the API at the final `bookingsApi.create` step (plus a separate payment step). Intermediate steps just populate `BookingProvider` state.
- Admin and patient dashboards are both under this single app but gated only by which token is present — there is no server-side route protection in this repo (Next.js side); authorization is enforced by the API returning 401 and the Axios interceptor redirecting.

## G. Development Guidelines

- Add new backend calls to `src/services/api.ts` in the matching domain block; don't call `apiClient`/`axios` directly from components.
- Treat `src/proxy.ts` as the middleware entry point, not `middleware.ts`.
- Before using any Next.js API you're unsure about, check `node_modules/next/dist/docs/01-app/` (see [AGENTS.md](AGENTS.md)).
- Follow the existing per-file default export + named sub-component pattern in `features/*`.

## H. Known Issues and Pending Work

- Lint: ~160 errors remain in `src` (mostly `no-explicit-any` in `services/api.ts` and pages, plus `react-hooks/set-state-in-effect`). Typecheck is clean.
- Admin route protection is client-side only (localStorage `adminToken` check in `admin/(dashboard)/layout.tsx`); real enforcement is the API's 401.
- `NEXT_PUBLIC_API_URL` silently falls back to the production API; set it explicitly for dev/QA. `.env.example` uses port 5000.
- `NEXT_PUBLIC_ALLOW_SIMULATED_PAYMENT` is dev-only and must never be set in production.
- Admin CMS "Blocks" and "Pages" are editable but nothing on the public site reads them (FAQs and testimonials are connected).
- No automated tests (no test script in `package.json`).

## I. Important File References

- Root layout / SEO: [src/app/layout.tsx](src/app/layout.tsx)
- Middleware: [src/proxy.ts](src/proxy.ts)
- API layer: [src/services/api.ts](src/services/api.ts), [src/services/apiClient.ts](src/services/apiClient.ts)
- Providers: [src/providers/AppProvider.tsx](src/providers/AppProvider.tsx), [src/providers/BookingProvider.tsx](src/providers/BookingProvider.tsx)
- Booking wizard: `src/app/book/*`
- Admin shell: `src/app/admin/(dashboard)/layout.tsx`, `src/features/admin/*`
- Next.js 16 notes: [AGENTS.md](AGENTS.md), `node_modules/next/dist/docs/`
