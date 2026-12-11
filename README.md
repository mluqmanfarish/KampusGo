# KampusGo — Application Summary

**KampusGo** is a mobile-first, dual-mode campus super-app built for **CFS IIUM Gambang** that connects students, peer couriers, campus parcel pickups, and on-campus cafes in real time.

---

## 1. Core Capabilities & User Modes

### Student Mode (`Student`)
Accessible via the bottom floating Liquid Glass navigation dock across five tabs plus the Order Bag drawer:

1. **Food (`UserEatView`)**
   - Browse **5 campus cafes** (`RBSB`, `CAFE BIRUNI`, `CAFE UMAMAH`, `CAFE MEGA TRADING`, `CAFE AZDAH`) and **118 menu items** with real pricing in RM (`Ringgit Malaysia`).
   - Unified search bar for dishes and cafes, single-row category chips, horizontal mobile cafe carousel, compact **Chef’s Pick** spotlight, and official cafe menu board lightboxes.
   - Expandable **Google Maps** integration with live GPS location detection (`Detect Location` / `Map`) that automatically matches nearby Mahallah drop-off points.
   - Slide-over/bottom-sheet **Order Bag & Checkout Drawer** supporting Student Courier dorm delivery or Self-Pickup, courier tipping, promo code / voucher validation, Campus Wallet top-up, saved cards, and biometric/PIN checkout authorization.

2. **Deliver (`UserCourierView`)**
   - Peer-to-peer courier workspace for student couriers (sample courier profile: **Luqman**) displaying reputation score, completed drops, on-time percentage, and courier earnings.
   - Claim open dorm food gigs, inspect walking distance & interactive campus routes, advance delivery stages (`Picked Up · Start Walk` -> `Complete Dorm Drop-Off`), and read verified student reviews.

3. **Vouchers (`UserVouchersView`)**
   - Dedicated campus deals & promo wallet (`CFSFREE`, `RBSBPANAS`, `BIRUNIFRIED`, `MAHALLAH3`, `UMAMAH15`, `MEGAPASTA`, `AZDAH2`).
   - Redeem promo codes by text input, filter by voucher status (`All`, `Available`, `Wallet`, `Used`) or cafe scope, claim deals, and apply them directly into the active bag.

4. **Parcel Hub (`UserParcelView`)**
   - Two workflows switched via a compact segmented control:
     - **Pick Up Parcels**: Claim packages waiting at **Darul Al-Hikmah Parcel Hub** (`Amazon Hub`, `DHL Express`, `FedEx Campus`, `University Post`), confirm locker scans, depart for Mahallah drop-off, and collect RM bounties.
     - **Request Dorm Drop-Off**: Post a pickup request with tracking code, locker bay, package size/weight, target Mahallah (tappable on the campus map), and courier bounty.

5. **Live Track (`UserTrackView`)**
   - Live activity card showing 5-stage food order checkpoints or 3-stage parcel hub milestones.
   - Interactive route map (`CampusMap` SVG campus graph + optional real Google Maps view), courier call/chat drawer, star & tag rating submission, and a unified order/parcel selector list.

---

### Cafe Console Mode (`Cafe`)
Merchant operations portal managed across four bottom-dock tabs:

1. **Orders**: Queue segmented by `New`, `Processing`, `Ready`, and `Delivered`, with `Accept`, `Reject`, `Mark Ready`, `Hand to Courier`, and order inspection sheet.
2. **Menu & Stock**: Responsive mobile inventory cards and desktop table to adjust stock levels (`-1` / `+5`), pause/resume availability, and add new menu items.
3. **Wallet**: Real-time settled balance vs. escrow balance, transaction ledger, and bank payout requests protected by optional biometric/PIN verification.
4. **Analytics**: 4-metric KPI summary (`Daily Gross Sales`, `Orders Processed`, `Avg. Order Value`, `Peak Rush Hour`), hourly traffic bar chart, top-performing menu items breakdown, and one-click CSV report export (`kampusgo-daily-sales-YYYY-MM-DD.csv`).

---

## 2. Security, Notifications & Localization

- **Device Authentication (`DeviceAuthModal` & `src/lib/deviceAuth.ts`)**
  - Supports WebAuthn platform biometrics (**Fingerprint / Touch ID / Face ID**) alongside a configurable **4-digit fallback PIN** (default `4820`).
  - Independent protection toggles for **Student Checkout**, **Cafe Bank Payouts**, and **Lock KampusGo on Launch**.
- **Notification Center (`NotificationCenter`)**
  - Floating toast stack for live order/courier/parcel updates plus a slide-over/bottom-sheet inbox with mark-all-read support.
- **Multi-Language (`src/lib/i18n.ts`)**
  - Instant UI switching across **English (`EN`)**, **Bahasa Melayu (`MS`)**, **Chinese (`ZH`)**, and **Spanish (`ES`)**.
- **Mobile Preferences & Dual Theme**
  - Clean mobile header with a slide-up **Preferences** bottom sheet housing Campus Wallet balance, Light/Dark mode toggle, language selector, and biometric security settings.

---

## 3. Campus Geography & Seeded Personas

- **Campus Map Nodes (`src/data/campus.ts`)**:
  - **Cafes**: `RBSB`, `CAFE BIRUNI`, `CAFE UMAMAH`, `CAFE MEGA TRADING`, `CAFE AZDAH`
  - **Parcel Hub**: `Darul Al-Hikmah Parcel Hub`
  - **Mahallahs (Dorms)**: `Mahallah Zahrawi`, `Mahallah Biruni`, `Mahallah Aishah`, `Mahallah Umamah`, `Mahallah Fatimah`, `Mahallah Azdah`
- **Sample Students**: `Sufi`, `Haiyul`, `Izz`, and `Luqman`.

---

## 4. Architecture & Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), `lucide-react`, `@vis.gl/react-google-maps`, `Inter` + `JetBrains Mono` typography, and Apple HIG / Liquid Glass surfaces (`.liquid-glass`, `.liquid-glass-dock`, `.liquid-glass-sheet`, `.surface-card`).
- **Performance**: Lazy-loaded secondary tabs/modals (`React.lazy` + `Suspense`), windowed menu rendering (`18` dishes per page), `content-visibility: auto` on cards, and code-split production bundles.
- **Backend & Static Fallback (`server.ts` + `src/lib/localStore.ts`)**:
  - Express server on port `3000` with live **Server-Sent Events** (`/api/stream`) and REST endpoints (`/api/state`, `/api/config`, `/api/orders`, `/api/parcels`, `/api/vouchers/:id/claim`, `/api/menu`, `/api/cafes/:id/withdraw`, `/api/wallet/topup`, `/api/notifications/read`, `/api/reset`).
  - Automatically falls back to browser `localStorage` persistence when deployed statically (e.g., Cloudflare Pages / Workers static hosting).

---

## 5. Project Structure & Commands

```text
├── index.html                   # Entry HTML, Inter & JetBrains Mono fonts, meta tags
├── server.ts                    # Express API + SSE stream + Vite middleware
├── src/
│   ├── App.tsx                  # Main layout, mode switcher, bottom dock, mobile preferences
│   ├── index.css                # Tailwind v4 setup, Liquid Glass styles, mobile helpers
│   ├── types.ts                 # Shared TypeScript domain interfaces
│   ├── components/              # Views, campus maps, notifications, device auth modals
│   ├── data/                    # CFS IIUM nodes/paths, 118 menu items, seed store
│   └── lib/                     # Local store fallback, WebAuthn helper, i18n, image map
```

### Scripts
- `npm run dev` — Run full-stack development server (`tsx server.ts` on port `3000`)
- `npm run lint` — Run TypeScript type check (`tsc --noEmit`)
- `npm run build` — Build frontend bundle (`dist/`) and server bundle (`server.js`)
- `npm start` — Run production Node server (`node server.js`)
