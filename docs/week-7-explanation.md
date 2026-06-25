# Week 7: Polish, Bug Bash & Final Deployment — Explanation

This document explains the architectural decisions behind each polishing task implemented in Week 7.

---

## 1. Global Toast Notification System

**File**: [`client/src/components/Toast.jsx`](file:///d:/AI-Quiz-Builder/client/src/components/Toast.jsx)

Previously, errors were shown with browser `alert()` dialogs or inline error banners. Both are jarring:
- `alert()` completely blocks the UI thread and looks unprofessional.
- Inline banners break layout and disappear when the user navigates.

We built a lightweight, zero-dependency toast system using React Context. Key design decisions:

- **`ToastProvider`** wraps the entire app in `App.jsx` so any component can call `useToast()` without prop-drilling.
- **Auto-dismiss**: Each toast stores a `setTimeout` reference in a `useRef` map. If the user manually closes it, the timeout is cancelled to prevent memory leaks.
- **Queue limit**: A max of 5 toasts are shown at once (`prev.slice(-4)`). Older toasts are automatically dropped to prevent stacking.
- **Four types**: `success`, `error`, `warning`, `info` — each with a distinct color and icon.

```javascript
// Anywhere in the app:
const toast = useToast();
toast.error('AI generation failed. Please try again.', 'Generation Failed');
toast.success('Quiz saved!');
```

---

## 2. Error Boundary

**File**: [`client/src/components/ErrorBoundary.jsx`](file:///d:/AI-Quiz-Builder/client/src/components/ErrorBoundary.jsx)

React's Error Boundary is a **class component** (the only place where class syntax is required in modern React) because it uses `getDerivedStateFromError` and `componentDidCatch` — lifecycle methods that have no functional equivalent.

When any child component throws an unhandled JavaScript error during rendering, instead of crashing the entire app into a blank white screen, the Error Boundary catches it and renders a friendly recovery UI with an optional "technical details" collapsible section.

---

## 3. Host Disconnect & Reconnect Protocol

**Files**: [`server/socket/index.js`](file:///d:/AI-Quiz-Builder/server/socket/index.js), [`client/src/pages/LiveQuiz.jsx`](file:///d:/AI-Quiz-Builder/client/src/pages/LiveQuiz.jsx)

This was the most complex edge case. The protocol works as follows:

### When Host Disconnects
1. Server detects `disconnect` for the host's socket ID.
2. Clears both the question `timerId` and `autoAdvanceTimerId` — the timer is **paused**, not lost.
3. Emits `host_disconnected` to all room members.
4. Starts a 60-second `hostTimeoutId` timeout as a "deadline" for the host to return.
5. Sets `roomState.hostSocketId = null` to mark the seat as vacant.

### When Host Reconnects
1. Host's client navigates back to the lobby URL (or the `LiveQuiz` component re-emits `join_room`).
2. Server sees `isHost: true` and finds the existing `roomState`.
3. Detects `isReconnect` because `hostSocketId === null`.
4. Clears the 60-second `hostTimeoutId`.
5. Emits `host_reconnected` to all players — the frontend dismisses the pause overlay.
6. Calls `sendQuestion()` again to restart the timer from where it left off.

### If Host Never Returns (60s timeout)
- Server emits `error` to all players with a message explaining the game has ended.
- Calls `removeRoomState()` which cleans up all timers and removes the room from memory.

### Frontend
- `hostDisconnected` state shows a blurred overlay with pulsing dots.
- On `host_reconnected`, the overlay disappears and gameplay resumes.

---

## 4. Mobile Navigation (Hamburger Menu)

**File**: [`client/src/components/Navbar.jsx`](file:///d:/AI-Quiz-Builder/client/src/components/Navbar.jsx)

The desktop navbar uses `hidden md:flex` to hide links on small screens. We added a hamburger button that triggers a slide-down drawer using CSS `max-height` animation (preferred over `height: auto` transitions which don't animate).

```jsx
<div className={`overflow-hidden transition-all duration-300 
  ${menuOpen ? 'max-h-screen' : 'max-h-0 opacity-0'}`}>
```

The hamburger icon itself is three `<span>` bars that animate via CSS transform: the top and bottom bars rotate ±45° and the middle one fades out when `menuOpen` is true — creating the familiar ✕ close icon.

The drawer closes automatically on route change via `useEffect(() => setMenuOpen(false), [location.pathname])`.

---

## 5. Premium Landing Page

**File**: [`client/src/pages/Landing.jsx`](file:///d:/AI-Quiz-Builder/client/src/pages/Landing.jsx)

The original placeholder was 12 lines. The new landing page has four sections:
1. **Hero** — Large headline with gradient text, radial glow background, and dual CTAs (existing users see "Create a Quiz", new visitors see "Get Started Free").
2. **Features** — 4 cards with icon, title, description, and hover border colour animation.
3. **How It Works** — 4-step numbered flow.
4. **CTA** — Final call-to-action with glow effect card.

---

## 6. Deployment Configuration

### `client/vercel.json`
```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```
Without this, navigating directly to `/dashboard` or refreshing on `/play/ABCDEF` would return a 404 from Vercel's CDN because those paths don't correspond to actual files. The rewrite tells Vercel to always serve `index.html` and let React Router handle client-side navigation.

### Render (Backend)
No extra config file needed. Set **Start Command** to `npm start` and configure environment variables through Render's dashboard. Ensure MongoDB Atlas Network Access allows `0.0.0.0/0` for Render's dynamic egress IPs.

---

## 7. Environment Variable Security

- `.env` files are in `.gitignore` — never committed.
- `.env.example` files are committed — show exactly what's needed without exposing values.
- In production, all secrets are injected through the hosting platform's environment variable UI (Vercel/Render), never hardcoded.
- The `JWT_SECRET` should be at least 64 random characters (`openssl rand -hex 64`).
