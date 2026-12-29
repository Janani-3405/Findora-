# Findora — Lost & Found Platform

Findora is a full-stack MERN (MongoDB, Express, React + Vite, Node.js) web application that helps people report lost or found belongings, discover smart matches, verify ownership claims, and reconnect safely.

## Features

- **Authentication & Profile**: Register, login (JWT + bcrypt), edit name/password, and track your activity in a tabbed dashboard.
- **Report & Edit Items**: Create, edit, resolve/reopen, and delete lost or found items with image upload (up to 2MB, stored in MongoDB).
- **Smart Lost ↔ Found Matching**: Automatically scores opposite-status reports by category, title keywords, location overlap, and date proximity, sending match notifications to both users.
- **Claim Verification Workflow**: Submit ownership claims with proof details; owners/admins can approve or reject claims (approving automatically resolves the item and closes competing pending claims).
- **In-App Notifications**: Bell dropdown in the navbar with live unread badge for claims, approvals, rejections, smart matches, and new comments.
- **Comments / Q&A Thread**: Public comments on item detail pages for clarifying questions or sightings.
- **Saved Watchlist**: Bookmark/save items from Browse or Item Details and manage them in Profile.
- **Search, Filter & Sort**: Live backend search across name, description, location, and category with status (`Active`, `Lost`, `Found`, `Resolved`) and sort (`Newest`, `Oldest`, `A–Z`).
- **Share & Print Poster**: One-click link copy and clean print-ready flyer layout on every item page.
- **Community Stats Banner**: Live aggregate counts directly from MongoDB on the Home page.
- **Toast Feedback**: Crisp auto-dismissing notifications across all actions.
- **Admin Dashboard**: Protected panel with live stats and searchable Items, Claims, and Users tabs.

## Tech Stack

- **Frontend**: React 19, Vite, React Router 7
- **Backend**: Node.js, Express 5, Mongoose 9, MongoDB, JWT, bcryptjs

## Setup

### 1. Backend

```bash
cd backend
npm install
```

Create `backend/.env` (see `backend/.env.example`):

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
```

Optional: seed an admin account and sample items:

```bash
npm run seed
```

Start the backend server:

```bash
npm run dev
```

### 2. Frontend

From the project root:

```bash
npm install
npm run dev
```

Optional: set `VITE_API_URL` in a root `.env` file (defaults to `http://localhost:5000/api`).

## Build & Lint

```bash
npm run lint
npm run build
```

## API Endpoints

### Health & Auth
- `GET /api/health` — Server & DB health check
- `POST /api/auth/register` — Register user
- `POST /api/auth/login` — Login user
- `GET /api/auth/me` — Current user profile (protected)
- `PUT /api/auth/me` — Update profile/password (protected)
- `GET /api/auth/saved` — Saved/bookmarked items (protected)
- `POST /api/auth/saved/:itemId` — Toggle bookmark (protected)

### Items, Matches & Comments
- `GET /api/items/stats` — Public community counts
- `GET /api/items` — List items (`?search=&status=&category=&sort=&limit=`)
- `GET /api/items/:id` — Single item details
- `GET /api/items/:id/matches` — Smart opposite-status matches
- `GET /api/items/:id/comments` — List comments
- `POST /api/items/:id/comments` — Post comment (protected)
- `DELETE /api/items/:id/comments/:commentId` — Delete comment (author/owner/admin)
- `GET /api/items/my-items` — Current user's items (protected)
- `POST /api/items` — Create item report (protected)
- `PUT /api/items/:id` — Update/resolve item (owner or admin)
- `DELETE /api/items/:id` — Delete item + related data (owner or admin)
- `GET /api/items/admin/dashboard` — Admin stats, items, users, claims (admin only)

### Claims & Notifications
- `POST /api/claims` — Submit ownership claim (protected)
- `GET /api/claims/my` — Claims submitted by current user (protected)
- `GET /api/claims/incoming` — Claims on current user's items (protected)
- `PUT /api/claims/:id/respond` — Approve/reject claim (owner or admin)
- `DELETE /api/claims/:id` — Withdraw claim (claimant or admin)
- `GET /api/notifications` — List notifications + unread count (protected)
- `PUT /api/notifications/read-all` — Mark all read (protected)
- `PUT /api/notifications/:id/read` — Mark single read (protected)
- `DELETE /api/notifications/:id` — Delete notification (protected)
