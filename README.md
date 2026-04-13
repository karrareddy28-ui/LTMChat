# LTM Connect — Internal Team Communication Platform

A Microsoft Teams-style internal communication app built for Let's Talk Media (30-member team).
Features: real-time chat, video calls, voice calls, channels, DMs, file sharing, and presence.

---

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18 + Vite + TailwindCSS |
| Backend | Node.js + Express + Socket.IO |
| Video/Voice | WebRTC (via PeerJS) |
| Database | PostgreSQL + Prisma ORM |
| Auth | JWT + bcrypt |
| File Storage | Local / Cloudflare R2 (configurable) |
| Cache | Redis (presence, rooms) |

---

## Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- Redis 7+

### 1. Clone and Install

```bash
# Install all dependencies
cd ltm-teams
npm run install:all
```

### 2. Environment Setup

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Edit `backend/.env` with your database credentials.

### 3. Database Setup

```bash
cd backend
npx prisma migrate dev --name init
npx prisma db seed
```

### 4. Run Development

```bash
# From root — runs both frontend + backend
npm run dev
```

Frontend: http://localhost:5173  
Backend: http://localhost:3001

---

## Default Credentials (after seed)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@ltm.in | ltm@admin2024 |
| Member | demo@ltm.in | ltm@demo2024 |

---

## Features

- **Channels** — Public/private team channels
- **Direct Messages** — 1:1 and group DMs
- **Video Calls** — Multi-participant WebRTC video
- **Voice Calls** — Audio-only calls
- **Presence** — Online/Away/DND/Offline status
- **File Sharing** — Upload images, docs, videos
- **Thread Replies** — Threaded message conversations
- **Reactions** — Emoji reactions on messages
- **Search** — Full-text message search
- **Notifications** — In-app + browser notifications
- **Member Directory** — All 30 team members with roles
