# AI Quiz Builder 🎮

> Real-time multiplayer quiz platform where AI generates questions on any topic and players compete live with server-side timers, leaderboards, and performance analytics.

[![Node.js](https://img.shields.io/badge/Node.js-v18+-green?logo=node.js)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-v18-blue?logo=react)](https://react.dev)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-4.x-black?logo=socket.io)](https://socket.io)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-green?logo=mongodb)](https://mongodb.com)

---

## 🌐 Live Demo

> _Deploy links here once live (Vercel frontend + Render backend)_

---

## ✨ Features

| Feature | Description |
|---|---|
| 🤖 AI Quiz Generation | Enter any topic — Gemini AI generates N questions with 4 options, a correct answer, and an explanation |
| 🎮 Live Multiplayer | Up to 50 players join via a 6-digit room code; Socket.IO keeps all screens synchronized |
| ⏱️ Server-Side Timers | Countdown runs on the server — clients cannot cheat by pausing JavaScript |
| 🔄 Changeable Answers | Players can update their selection until time expires |
| ⚡ Difficulty Timing | Easy=25s, Medium=15s, Hard=10s per question |
| 🏆 Speed-Based Scoring | 1000 pts per correct answer + up to 500 pts speed bonus |
| 📡 Host Reconnect | If host disconnects, game pauses for 60s; resumes automatically on reconnect |
| 📝 Detailed Review | After each game, review every question with the AI explanation for what you got wrong |
| 📊 Analytics Dashboard | Lifetime stats, accuracy by difficulty, and recent attempt history |
| 🔐 JWT Auth | HTTP-only cookie based auth — resistant to XSS token theft |

---

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────┐
│                  CLIENT                      │
│  React + Vite + Tailwind CSS                │
│                                             │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  │
│  │ Landing  │  │Dashboard │  │LiveQuiz  │  │
│  │ /login   │  │/analytics│  │/play/:id │  │
│  └──────────┘  └──────────┘  └──────────┘  │
│         │               │           │       │
│      HTTP REST        HTTP REST  Socket.IO  │
└──────────────────────────────────────────────┘
              │               │           │
┌─────────────────────────────────────────────┐
│                  SERVER (Express)            │
│                                             │
│  /api/auth   → JWT cookie auth              │
│  /api/quizzes → AI generation via Gemini    │
│  /api/rooms  → Room lifecycle management    │
│  /api/analytics → Aggregation pipelines     │
│                                             │
│  Socket.IO Server                           │
│  ┌─────────────────────────────────────┐   │
│  │ join_room  → validate + add player  │   │
│  │ start_quiz → begin server timer     │   │
│  │ submit_answer → update in-memory    │   │
│  │ time_up    → score + broadcast      │   │
│  │ quiz_finished → save Attempts to DB │   │
│  └─────────────────────────────────────┘   │
│                                             │
│  In-Memory Room State (Map)                 │
│  (Avoids DB writes during gameplay)         │
└─────────────────────────────────────────────┘
              │
┌─────────────────────────────────────────────┐
│              MongoDB Atlas                   │
│                                             │
│  Users    Quizzes   Rooms   Attempts        │
└─────────────────────────────────────────────┘
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, React Router v6 |
| Styling | Tailwind CSS, Vanilla CSS custom properties |
| State | Zustand |
| HTTP Client | Axios |
| Real-Time | Socket.IO Client |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Auth | JWT (HTTP-only cookie) |
| WebSockets | Socket.IO Server |
| AI | Google Gemini API |
| Deployment | Vercel (client), Render (server) |

---

## 🚀 Running Locally

### Prerequisites
- Node.js v18+
- MongoDB Atlas account (free tier)
- Google Gemini API key ([get one here](https://aistudio.google.com/app/apikey))

### 1. Clone & Install

```bash
git clone https://github.com/YOUR_USERNAME/AI-Quiz-Builder.git
cd AI-Quiz-Builder

# Install server dependencies
cd server && npm install

# Install client dependencies
cd ../client && npm install
```

### 2. Configure Environment Variables

**Server (`server/.env`)**
```bash
cd server
cp .env.example .env
# Edit .env with your values
```

| Variable | Description |
|---|---|
| `MONGO_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Long random string (min 64 chars) |
| `JWT_EXPIRE` | Token expiry e.g. `7d` |
| `GEMINI_API_KEY` | Your Google Gemini API key |
| `CLIENT_URL` | Frontend URL for CORS (`http://localhost:5173`) |
| `PORT` | Server port (default `5000`) |

**Client (`client/.env`)**
```bash
cd client
cp .env.example .env
# Edit .env
```

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API URL (`http://localhost:5000/api`) |

### 3. Start Development Servers

Open two terminals:

```bash
# Terminal 1 — Backend
cd server
npm run dev

# Terminal 2 — Frontend
cd client
npm run dev
```

The app will be available at `http://localhost:5173`.

---

## ☁️ Deployment

### Frontend → Vercel

1. Push the repository to GitHub.
2. Import the `client/` folder on [Vercel](https://vercel.com).
3. Set **Root Directory** to `client`.
4. Add environment variable: `VITE_API_URL=https://your-render-backend.onrender.com/api`
5. Deploy. The `client/vercel.json` handles SPA routing automatically.

### Backend → Render

1. Create a new **Web Service** on [Render](https://render.com).
2. **Root Directory**: `server`
3. **Build Command**: `npm install`
4. **Start Command**: `npm start`
5. Add all variables from `server/.env.example` in the Render dashboard.
6. Add `CLIENT_URL` = your Vercel frontend URL.

> **Important:** MongoDB Atlas → Network Access → Allow `0.0.0.0/0` for Render's dynamic IPs.

---

## 🔒 Security Notes

- JWT tokens are stored in **HTTP-only cookies** (not localStorage) to prevent XSS attacks.
- Correct answers are **never sent to the client** during active questions — only after `time_up` fires on the server.
- All protected routes require a valid JWT verified server-side via `verifyToken` middleware.
- Environment variables are **never committed to git** (`.env` is in `.gitignore`).

---

## 📌 Resume Bullet Points

> Use these when describing the project to recruiters:

- **Built a real-time multiplayer quiz engine** using Socket.IO with server-side timers and an in-memory `Map` for concurrent room state — ensuring sub-millisecond score updates for up to 50 simultaneous players without a single database write during active gameplay.

- **Implemented server-authoritative game logic** where correct answers are withheld from clients until the server fires the `time_up` event, preventing client-side inspection of network traffic to cheat.

- **Designed an AI content pipeline** using Google Gemini API with automated validation: the server rejects responses with fewer than the requested question count, missing fields, or invalid JSON before persisting to MongoDB.

- **Engineered fault-tolerant host disconnection handling**: on disconnect, the server pauses the question timer and starts a 60-second reconnection window; on reconnect, state is restored and the game resumes without data loss.

- **Implemented MongoDB aggregation pipelines** to compute per-user analytics (lifetime accuracy, average score, correctness grouped by difficulty) in a single database round-trip using `$facet`, `$lookup`, and `$group` stages.

- **Secured authentication** using JWT tokens stored in HTTP-only cookies (resistant to XSS) with `httpOnly`, `sameSite`, and `secure` flags set appropriately for production.

---

## 📁 Project Structure

```
AI-Quiz-Builder/
├── client/                  # React + Vite frontend
│   ├── src/
│   │   ├── components/      # Navbar, Toast, ErrorBoundary, ProtectedRoute
│   │   ├── hooks/           # useSocket, useAuthStore
│   │   ├── pages/           # All route pages
│   │   ├── services/        # Axios API wrappers
│   │   └── store/           # Zustand global state
│   └── vercel.json          # SPA routing for Vercel
│
├── server/                  # Express + Socket.IO backend
│   ├── config/              # MongoDB connection
│   ├── controllers/         # Business logic per route
│   ├── middlewares/         # JWT verification
│   ├── models/              # Mongoose schemas (User, Quiz, Room, Attempt)
│   ├── routes/              # Express route definitions
│   ├── services/            # AI service (Gemini)
│   └── socket/              # Socket.IO event handlers + roomManager
│
└── docs/                    # Week-by-week explanation documents
```

---

## 📄 License

MIT © 2025
