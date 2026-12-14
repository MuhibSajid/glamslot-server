# GlamSlot Server

REST API for **GlamSlot – Salon Appointment Booking Platform** (*Book Your Glow, Pick Your Slot*).
Customers browse salon services, request appointments, and pay through Stripe once the admin confirms.

- **Live site:** _add link_
- **Client repository:** _add link_
- **Server repository:** _add link_

## Important Features
- Role-based API (Customer / Admin) with **server-side role verification** on every protected route
- Better Auth (email + password, Google login) with JWT verified by Express middleware
- Service CRUD with image upload (ImgBB), name search, category filter and price sorting
- Appointment rules: no double booking of a date + time slot, inactive services blocked, customers cancel only their own pending requests, admin confirms pending and cancels pending/confirmed
- Stripe Checkout; payment status is changed **only by a verified Stripe webhook**
- Admin can block/unblock customers; blocked users are rejected on every protected route
- Read-only transactions for admin and customers

## Technology Stack
Node.js, Express.js, MongoDB (Mongoose), Better Auth, JWT (jose), Stripe, ImgBB, Multer, Helmet

## Installation
```bash
git clone <server-repo-url>
cd glamslot-server
npm install
cp .env.example .env   # then fill in the values
```

## Run Locally
```bash
npm run seed:admin     # creates the admin account from ADMIN_* variables (once)
npm run dev            # http://localhost:5000
```
Test Stripe webhooks locally:
```bash
stripe listen --forward-to localhost:5000/api/webhooks/stripe
```
Copy the printed `whsec_...` value into `STRIPE_WEBHOOK_SECRET`.

## Required Environment Variables (names only)
`PORT`, `NODE_ENV`, `SERVER_URL`, `CLIENT_URL`, `MONGODB_URI`, `MONGODB_DB_NAME`,
`BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `IMGBB_API_KEY`,
`ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (seed script only)

Never commit `.env`.

## API Overview
| Area | Endpoints |
|---|---|
| Auth (Better Auth) | `/api/auth/*`, `GET /api/auth/token` (JWT) |
| Services | `GET /api/services?search=&category=&sort=price_asc\|price_desc`, `GET /api/services/categories`, `GET /api/services/:id` (login), admin: `POST`, `PUT /:id`, `PATCH /:id/status`, `DELETE /:id` |
| Appointments | `GET /slots`, `POST /`, `GET /mine`, `PATCH /:id/cancel` (customer); `GET /`, `PATCH /:id/confirm`, `PATCH /:id/admin-cancel` (admin) |
| Users | `GET/PATCH /api/users/me`; admin: `GET /api/users`, `PATCH /:id/block`, `PATCH /:id/unblock` |
| Payments | `POST /api/payments/checkout/:appointmentId`, `GET /api/payments/status/:appointmentId` |
| Webhook | `POST /api/webhooks/stripe` (signature verified) |
| Transactions | `GET /mine` (customer), `GET /` (admin) |
| Stats | `GET /api/stats/admin`, `GET /api/stats/customer` |
| Upload | `POST /api/upload` (multipart field `image`) |

Protected requests send `Authorization: Bearer <JWT>`.
