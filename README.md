# Once More — Digital Loyalty & Stamp Card SaaS Platform

**Once More** is a full-stack multi-shop digital loyalty and stamp-card SaaS platform built with **React**, **Tailwind CSS**, **Express**, and **MySQL**. It includes a centralized **Super Admin Panel**, isolated **Shopkeeper Admin Panels**, and a **QR-based Customer Wallet Check-In** experience with real-time updates.

---

## Features

### 1. Main Super Admin Panel

- **Dashboard:** Platform-wide statistics (shops, unique customers, loyalty programs, stamps issued, rewards redeemed, active memberships), interactive growth chart, recent shops, recent customers, and chronological activity feed.
- **Shops Management:** Search, filter, register, edit, activate, deactivate, suspend, or delete shops and shop owners, plus drill down into each shop's loyalty programs, enrolled customers, and stamp audit trails.
- **Customers Directory:** Unified global customer directory showing each unique customer once alongside separate per-shop/program membership cards and activity histories.
- **Settings:** Admin profile, password update, and platform branding settings.

### 2. Shopkeeper Admin Panel

- **Isolated Shop View:** Each shop owner logs in with their registered name and email and manages only their own shop's data.
- **Dashboard & Reports:** Live shop KPIs, Stamps & Rewards activity chart, incoming stamp queue, program performance, and date-filtered reports.
- **Loyalty Programs:** Create, edit, activate/deactivate, or delete loyalty programs with configurable stamp targets, reward types, and a **Stamp Cooldown Timer** (`0`–`168` hours, default `12` hours).
- **Wallet Card Designer:** Live customizable digital wallet cards (themes, gradients, colors, borders, corner radius, fonts, stamp icons, and background/logo previews).
- **QR Code Poster Generator:** Unguessable token-based shop QR links (`/join/:qrToken`), copy-to-clipboard URL, full-color PNG poster card download, and print-ready counter poster.
- **Stamp & Reward Requests:** Filter requests by customer name/mobile and date, approve/reject stamp requests, and confirm reward redemptions with real-time SSE sync.

### 3. Customer QR Check-In & Digital Wallet

- **Secure QR Access:** Shops resolve via unique, unguessable `qr_token` links stored in MySQL (`shop_qr_codes`).
- **Cookie-Persisted Session:** First-time customers register with mobile number, name, and optional email; returning customers auto-login via browser cookie across shops.
- **Live Stamp Updates & Cooldown Timer:** Instant SSE updates with animated stamp increments, total redeems counter & confirmation message on the wallet card, and a live countdown timer after stamp approval or reward redemption.

---

## Tech Stack

- **Frontend:** React 19, Vite 8, Tailwind CSS v4, React Router v7, Lucide React, `qrcode`
- **Backend:** Node.js, Express 5, MySQL (`mysql2`), Server-Sent Events (`/api/events`), `dotenv`, `nodemailer`
- **Database:** MySQL (`oncemore_db`)

---

## Project Structure

```text
Once More Admin/
├── database/
│   └── schema.sql          # Relational MySQL schema (14 tables)
├── public/                 # Static public assets
├── server/
│   ├── db.js               # MySQL connection pool
│   ├── index.js            # Express REST API + SSE stream
│   ├── mailer.js           # Optional Nodemailer transporter
│   ├── seedData.js         # Initial demo dataset generator
│   └── setupDb.js          # Schema & seed setup script
├── src/
│   ├── components/         # Layouts, UI primitives, charts, QR & wallet cards
│   ├── context/            # AdminContext (API sync & real-time SSE state)
│   ├── pages/              # Main Admin, Shopkeeper, Login & QR Join pages
│   ├── services/           # Frontend API client
│   └── utils/              # Cookies, formatters, constants
├── .env.example            # Environment variable template
├── index.html
├── package.json
└── vite.config.js
```

---

## Local Setup & Installation

### 1. Prerequisites

- **Node.js** (v18+ recommended)
- **MySQL** server (e.g., MySQL Workbench / local MySQL 8+)

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` and update your MySQL credentials:

```bash
# Windows PowerShell
Copy-Item .env.example .env
```

Edit `.env`:

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=oncemore_db
PORT=5000
```

### 4. Initialize Database

Create the `oncemore_db` schema (and seed initial data if empty):

```bash
npm run db:setup
```

### 5. Run the Application

Start the Express backend server in one terminal:

```bash
npm run server
```

Start the Vite React dev server in a second terminal:

```bash
npm run dev
```

Vite proxies `/api/*` requests to `http://localhost:5000` automatically.

### 6. Build for Production & Deploy

```bash
npm run build
npm run server
```

When `dist/` is built, Express (`server/index.js`) automatically serves the React frontend and handles SPA routes on the same server, enabling single-service free deployment on **Render** + free **Aiven / TiDB Cloud MySQL**. Set `DB_SSL=true`, `AUTH_SECRET`, and real `SMTP_*` credentials in your hosting environment variables.
