# LTM Connect — Setup Guide for Cursor

## Prerequisites

Install these before you begin:

| Tool | Version | Install |
|------|---------|---------|
| Node.js | 18+ | https://nodejs.org |
| PostgreSQL | 14+ | https://postgresql.org/download |
| Redis | 7+ | https://redis.io/download (or `brew install redis` on Mac) |

---

## Step 1 — Open in Cursor

Open the `ltm-teams` folder in Cursor. You should see two sub-folders:
- `backend/` — Node.js + Express + Socket.IO
- `frontend/` — React + Vite + Tailwind

---

## Step 2 — Install all dependencies

Open a terminal in Cursor and run:

```bash
npm run install:all
```

This installs dependencies for root, backend, and frontend in one command.

---

## Step 3 — Set up environment files

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env`:

```env
DATABASE_URL="postgresql://YOUR_USER:YOUR_PASS@localhost:5432/ltm_teams"
REDIS_URL="redis://localhost:6379"
JWT_SECRET="change-this-to-a-long-random-string-in-production"
JWT_EXPIRES_IN="7d"
PORT=3001
CORS_ORIGIN="http://localhost:5173"
UPLOAD_DIR="./uploads"
NODE_ENV="development"
```

Replace `YOUR_USER` and `YOUR_PASS` with your PostgreSQL credentials.

---

## Step 4 — Create the database

In PostgreSQL (via psql or pgAdmin):

```sql
CREATE DATABASE ltm_teams;
```

---

## Step 5 — Run database migrations

```bash
cd backend
npx prisma migrate dev --name init
```

This creates all tables: users, channels, messages, direct_messages, reactions, files, calls, notifications.

---

## Step 6 — Seed the database

```bash
node src/seed.js
cd ..
```

This creates:
- Default channels: `#general`, `#random`, `#pint-ai-labs`, `#mediaverse`, `#ltm-digital`, `#pint-studios`, `#leadership`
- Admin account: `admin@ltm.in` / `ltm@admin2024`
- Team accounts: Vineeth, Bhavya, Siri, and a demo user

---

## Step 7 — Start Redis

**macOS:**
```bash
brew services start redis
# or
redis-server
```

**Ubuntu/WSL:**
```bash
sudo service redis-server start
# or
redis-server
```

**Windows:** Use Redis for Windows or WSL.

---

## Step 8 — Start the app

```bash
npm run dev
```

This starts both servers simultaneously:
- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:3001/api
- **WebSocket:** ws://localhost:3001

---

## Default Login Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin (Anand) | admin@ltm.in | ltm@admin2024 |
| Vineeth | vineeth@ltm.in | ltm@demo2024 |
| Bhavya | bhavya@ltm.in | ltm@demo2024 |
| Siri | siri@ltm.in | ltm@demo2024 |
| Demo | demo@ltm.in | ltm@demo2024 |

---

## Adding Team Members

Option A — Via the app: Click "Register" on the login screen.

Option B — Via the API (admin only):
```bash
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"newmember@ltm.in","password":"password123","name":"New Member","username":"newmember","department":"LTM Digital","title":"Designer"}'
```

Option C — Add more entries to `backend/src/seed.js` and re-run `node src/seed.js`.

---

## Features Overview

| Feature | How to use |
|---------|-----------|
| **Channels** | Click any `#channel` in sidebar |
| **Create Channel** | Click `+` next to Channels |
| **Direct Message** | Click `+` next to Direct Messages, or click member → DM icon |
| **Video Call** | Open DM or Channel → click 🎥 button |
| **Voice Call** | Open DM or Channel → click 📞 button |
| **Reactions** | Hover over a message → click 😊 |
| **Edit Message** | Hover → click ✏️ (your own messages only) |
| **Delete Message** | Hover → click 🗑️ |
| **Thread Reply** | Hover → click ↩ |
| **File Upload** | Click 📎 in message input |
| **Emoji Picker** | Click 😊 in message input |
| **Search** | Click search bar or press `Cmd+K` / `Ctrl+K` |
| **Status** | Click your avatar in sidebar footer |
| **Settings** | Click ⚙️ in sidebar header |
| **Members** | Click "Members" in sidebar |
| **Notifications** | Click 🔔 in sidebar header |

---

## Production Deployment

For deploying to a server (e.g., a VPS or cloud VM):

1. Build frontend: `npm run build` — outputs to `frontend/dist/`
2. Serve `dist/` via Nginx or Express static
3. Run backend with PM2: `pm2 start backend/src/index.js --name ltm-connect`
4. Use a real PostgreSQL instance (e.g., Railway, Supabase, Neon)
5. Use Redis Cloud or Upstash for Redis
6. Set `NODE_ENV=production` and update `CORS_ORIGIN` to your domain
7. Use HTTPS — WebRTC video calls require it in production

### Nginx config (example)
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        root /var/www/ltm-teams/frontend/dist;
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://localhost:3001;
        proxy_set_header Host $host;
    }

    location /socket.io {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }

    location /uploads {
        proxy_pass http://localhost:3001;
    }
}
```

---

## Troubleshooting

**Port already in use:**
```bash
# Kill port 3001
npx kill-port 3001
# Kill port 5173
npx kill-port 5173
```

**Prisma migration errors:**
```bash
cd backend
npx prisma migrate reset  # ⚠️ drops all data
npx prisma migrate dev --name init
node src/seed.js
```

**Redis connection refused:**
```bash
redis-server  # start Redis manually
```

**Camera/mic blocked for video calls:**
- Open browser settings → Site Settings → Camera/Microphone → Allow for localhost

**Database connection failed:**
- Make sure PostgreSQL is running: `pg_isready`
- Double-check `DATABASE_URL` in `backend/.env`
