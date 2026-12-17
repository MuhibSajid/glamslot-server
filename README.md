# GlamSlot Server

REST API for **GlamSlot**, a salon appointment booking platform. Customers request appointments, an admin confirms them, and customers pay securely with Stripe.

> **Book Your Glow, Pick Your Slot**

## Links

| | |
|---|---|
| Live site | https://glamslot-client.vercel.app |
| Live API | https://glamslot-server.vercel.app |
| Server repository | https://github.com/MuhibSajid/glamslot-server |
| Client repository | https://github.com/MuhibSajid/glamslot-client |

Admin login details are provided in the assignment submission.

## Features

- **Authentication** with Better Auth: email and password sign-up and sign-in, plus Google login
- **JWT verification middleware**: every protected route checks a Bearer token, then loads the user from the database so `role` and `isBlocked` are always current
- **Role-based access** (`customer`, `admin`) enforced on the server, not just in the UI
- **Blocked users** cannot use any protected feature
- **Services**: public listing with search by name, category filter and price sorting; admin add, update, delete and active/inactive toggle
- **Appointments**: customers request a date and time slot; admins confirm or cancel; customers can cancel their own pending requests
- **Booking rules**: inactive services cannot be booked, and a time slot cannot be double-booked by two active appointments
- **Payments** with Stripe Checkout; the payment status changes **only after a verified Stripe webhook**, never from the success redirect and never manually by an admin
- **Transactions** are stored for every successful payment (read-only for the admin)
- **Image upload** through ImgBB (profile photos and service images)
- **Admin tools**: manage users (block and unblock), view all appointments and transactions, dashboard statistics
- **Security basics**: Helmet, restricted CORS, secrets kept in environment variables, users cannot edit their own `role` or `isBlocked`

## Tech Stack

Node.js, Express 5, MongoDB with Mongoose, Better Auth, jose (JWT and JWKS), Stripe, Multer, ImgBB, Helmet, CORS, Morgan. Deployed on Vercel.

## Business Rules

- Only signed-in customers can request appointments (admins cannot)
- Only a customer's own **pending** appointment can be cancelled by that customer
- Only **pending** appointments can be confirmed; an admin can cancel pending or confirmed ones
- Only **confirmed, unpaid** appointments can be paid; pending and cancelled ones cannot
- Price and duration must be positive numbers
- Admin accounts cannot be created through public registration; they are created with the seed script

## API Overview

| Base path | Purpose |
|---|---|
| `GET /health` | Health check |
| `/api/auth/*` | Better Auth (sign-up, sign-in, Google, session, `/token` for the JWT) |
| `/api/services` | Service listing, details and admin management |
| `/api/appointments` | Create, list, confirm and cancel appointments |
| `/api/payments` | Create a Stripe Checkout session |
| `POST /api/webhooks/stripe` | Stripe webhook (raw body, signature verified) |
| `/api/transactions` | Transaction history |
| `/api/users` | Profile and admin user management |
| `/api/stats` | Dashboard statistics |
| `/api/upload` | Image upload (signed-in users) |

## Database Collections

- **users** (managed by Better Auth): `name`, `email`, `image`, `role`, `isBlocked`
- **services**: `serviceName`, `category`, `description`, `price`, `duration`, `image`, `status`, `createdAt`
- **appointments**: `serviceId`, `customerId`, `appointmentDate`, `timeSlot`, `message`, `servicePrice`, `paymentStatus`, `status`, `createdAt`
- **transactions**: `appointmentId`, `customerId`, `amount`, `currency`, `stripeSessionId`, `status`, `createdAt`

## Installation

Requires **Node.js 20 or newer** and a MongoDB database (for example MongoDB Atlas).

```bash
git clone https://github.com/MuhibSajid/glamslot-server.git
cd glamslot-server
npm install
```

## Environment Variables

Create a `.env` file in the project root (it is git-ignored). Use `.env.example` as a template and fill in your own values.

```
PORT
NODE_ENV
SERVER_URL
CLIENT_URL
MONGODB_URI
MONGODB_DB_NAME
BETTER_AUTH_SECRET
BETTER_AUTH_URL
GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET
STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET
IMGBB_API_KEY
ADMIN_NAME
ADMIN_EMAIL
ADMIN_PASSWORD
```

`ADMIN_*` values are only used by the seed script.

## Run Locally

```bash
npm run dev        # start with auto-reload
npm start          # start normally
npm run seed:admin # create the admin account (run once)
```

The API runs at `http://localhost:5000`. Check it at `http://localhost:5000/health`.

### Testing Stripe webhooks locally

```bash
stripe listen --forward-to localhost:5000/api/webhooks/stripe
```

Copy the `whsec_...` value it prints into `STRIPE_WEBHOOK_SECRET`. Use the test card `4242 4242 4242 4242` with any future expiry date and any CVC.

## Deployment (Vercel)

`api/index.js` exports the Express app and `vercel.json` rewrites every request to it. Add all environment variables above in the Vercel project settings. After deploying, create a Stripe webhook endpoint pointing to `https://<your-api>/api/webhooks/stripe` and add Google redirect URI `https://<your-api>/api/auth/callback/google`.

## Related

- Client: https://github.com/MuhibSajid/glamslot-client

## License

MIT