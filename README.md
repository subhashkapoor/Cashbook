# CashBook Clone

A digital cashbook app: a **Business** contains multiple **Books** (ledgers) — one per trip,
renovation project, client, or anything else you want to track money for. Each book has its own
members and running balance; entries are simple **Cash In** / **Cash Out** records with payment
mode, category tags, custom fields, and photo/PDF attachments.

This is a prototype/demo build — it recreates the app's UX and business logic, but there is no
real UPI/banking integration (that requires an RBI-licensed banking partner).

## Structure

- `backend/` — Node.js + Express + TypeScript + Prisma (SQLite)
- `mobile/` — Expo (React Native) + NativeWind + shadcn-style UI primitives, using `expo-router`

## Data model

```
Business
 ├─ User (PRIMARY_ADMIN | ADMIN | EMPLOYEE)
 ├─ Category (custom tags)
 ├─ CustomFieldDefinition (e.g. "Site Name", "Vehicle Number")
 ├─ Invitation (pending team invites)
 └─ Book (a ledger — a trip, a project, anything)
     ├─ BookMember (per-book role: ADMIN | EMPLOYEE)
     └─ Entry (CASH_IN | CASH_OUT)
         └─ Attachment (receipt/bill photo or PDF)
```

## Running the backend

```bash
cd backend
cp .env.example .env
npm install
npx prisma migrate dev
npm run seed      # optional — loads demo data
npm run dev       # starts on http://localhost:4000
```

Demo login (after seeding): `subhash@sevenfold.test` / `password123` (Primary Admin),
`ravi@sevenfold.test` / `password123` (Employee).

## Running the mobile app

```bash
cd mobile
npm install
npx expo start
```

Press `w` for web, or scan the QR code with Expo Go. The app expects the backend at
`http://localhost:4000` (Android emulator uses `10.0.2.2:4000` automatically).

## Key features implemented

- Business signup / login (JWT auth)
- Create books, add/remove members from your team
- Cash In / Cash Out entries with payment mode, category tags, custom fields
- Attach photos/PDFs to entries (stored locally under `backend/uploads/`)
- Book summary (net balance, total in/out) and CSV ledger export
- Business Team screen: pending invitations, resend invite, admin/employee roles
- Entry sharing (native share sheet)

## Known simplifications

- No real email/SMS delivery for invitations — invites are created server-side and shown as
  "pending" until a real acceptance flow is built.
- Voice-to-text on the entry note field is mocked (fills a sample remark) — real speech-to-text
  needs a native module outside Expo Go.
- One business per user account (no multi-business switching yet).
- Sessions aren't restored across app restarts — you're asked to log in again each time you
  reload (the JWT is valid for 7 days once you're logged in within a session).
