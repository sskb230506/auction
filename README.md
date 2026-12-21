# Live Cricket Auction Management Platform

A full-stack, real-time IPL-inspired cricket player auction platform built with **React + Vite + TypeScript + Tailwind CSS + Framer Motion**, **Node.js + Express + Socket.IO**, and **MongoDB Atlas + Prisma ORM**.

---

## Demo Credentials

| Role | Team | Username | Password |
| :--- | :--- | :--- | :--- |
| **Auctioneer (Admin)** | All Controls | `admin` | `admin123` |
| **Captain 1 (Phani)** | Phani Phantom (`PP`) | `phani` | `phani123` |
| **Captain 2 (Mahesh)** | Mahesh Maverics (`MM`) | `mahesh` | `mahesh123` |

---

## Step-by-Step Cloud Deployment (MongoDB Atlas + Render + Vercel)

### Step 1: Set Up MongoDB Atlas (Free Cloud Database)
1. Go to [https://www.mongodb.com/atlas](https://www.mongodb.com/atlas) and sign in / create a free account.
2. Create a free **M0 Shared Cluster**.
3. Under **Database Access**, create a database user (e.g., username `auction_user`, strong password without special symbols like `@` or encode them).
4. Under **Network Access**, click **Add IP Address** -> **Allow Access from Anywhere (`0.0.0.0/0`)** so your cloud backend can connect.
5. Click **Connect -> Drivers**, copy your connection string, and add the database name `cricket_auction` before `?`:
   ```text
   mongodb+srv://auction_user:<YOUR_PASSWORD>@cluster0.xxxxx.mongodb.net/cricket_auction?retryWrites=true&w=majority
   ```

### Step 2: Push Schema & Seed Initial Data (One-Time Setup)
From your local machine (`d:\auction`), put your Atlas `DATABASE_URL` in `d:\auction\.env` and run:
```bash
npm install
npm --prefix server install
npm --prefix client install

npm run db:generate
npm run db:push
npm run db:seed
```
This creates the collections/indexes in MongoDB Atlas and seeds **Phani Phantom**, **Mahesh Maverics**, the admin/captain accounts, and the 22 players.

### Step 3: Deploy the Backend to Render (Supports Express + WebSockets / Socket.IO)
> Note: Do not deploy the Socket.IO backend to Vercel Serverless, because Vercel functions do not keep persistent WebSocket connections alive. Use **Render**, **Railway**, or **Fly.io** for `server/`.

1. Push this project to a GitHub repository.
2. On [https://render.com](https://render.com), click **New + -> Web Service** and connect your GitHub repo.
3. Configure:
   - **Root Directory:** `server`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npx prisma db push && npm start`
4. Add **Environment Variables** in Render:
   - `DATABASE_URL` = your MongoDB Atlas connection string
   - `JWT_SECRET` = any long random secret string
   - `CLIENT_ORIGIN` = your Vercel frontend URL (update this right after Step 4, e.g. `https://cricket-auction.vercel.app`)
   - `NODE_ENV` = `production`
5. Deploy and copy your Render backend URL (e.g. `https://cricket-auction-api.onrender.com`).

### Step 4: Deploy the Frontend to Vercel
1. On [https://vercel.com](https://vercel.com), click **Add New... -> Project** and select your GitHub repo.
2. Configure:
   - **Root Directory:** `client`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add **Environment Variables** in Vercel:
   - `VITE_API_URL` = `https://cricket-auction-api.onrender.com` (your Render URL, no trailing slash)
   - `VITE_SOCKET_URL` = `https://cricket-auction-api.onrender.com` (same Render URL)
4. Click **Deploy**. Copy your Vercel URL (`https://your-app.vercel.app`), go back to **Render -> Environment -> `CLIENT_ORIGIN`**, set it to `https://your-app.vercel.app`, and redeploy/save!

> SPA routing (`vercel.json`) is already configured in `client/vercel.json`, so `/captain`, `/admin`, `/history`, and `/login` work directly on refresh.

---

## Local Development Setup

### Option A: Using MongoDB Atlas Directly
1. Copy `.env.example` to `.env` and set your MongoDB Atlas `DATABASE_URL`.
2. Run:
   ```bash
   npm run db:generate
   npm run db:push
   npm run db:seed
   npm run dev
   ```

### Option B: Local Docker MongoDB (Replica Set)
```bash
docker compose up -d mongo
docker exec cricket_auction_mongo mongosh --eval "rs.initiate()"
```
Set `DATABASE_URL="mongodb://127.0.0.1:27017/cricket_auction?replicaSet=rs0"` in `.env`, then run `npm run db:push && npm run db:seed && npm run dev`.
