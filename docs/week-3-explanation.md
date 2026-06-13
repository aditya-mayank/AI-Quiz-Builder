# Week 3: Authentication & Protected Dashboard — Detailed Explanation

This document provides a deep-dive into every decision made when implementing the authentication system, session management, and protected routing for the AI Quiz Builder.

---

## 1. Token Strategy: JWT in an HTTP-only Cookie

This is the most important security decision of Week 3. There are three common ways to store a JWT after login:

| Storage Method | XSS Vulnerable | CSRF Vulnerable | Our Choice |
|---|---|---|---|
| `localStorage` | ✅ Yes | ❌ No | ❌ |
| `sessionStorage` | ✅ Yes | ❌ No | ❌ |
| HTTP-only Cookie | ❌ No | ✅ Yes (mitigated) | ✅ **Yes** |

### Why NOT `localStorage`?
Any JavaScript running on your page can read `localStorage`. This means if your application ever has a Cross-Site Scripting (XSS) vulnerability—even from a third-party library—an attacker's script can steal every user's token. This is an unacceptable risk.

### Why HTTP-only Cookies?
`httpOnly` is a cookie flag that makes the cookie **completely invisible to JavaScript**. No `document.cookie` call can read it. The browser automatically sends it with every request to the matching domain, and only the server can clear it. This eliminates the XSS attack vector entirely.

### CSRF Mitigation
HTTP-only cookies are susceptible to Cross-Site Request Forgery (CSRF). We mitigate this by:
- Setting `sameSite: 'lax'` in development (browser won't send the cookie on cross-site navigation initiating POST requests).
- Setting `sameSite: 'none'` + `secure: true` in production (required for cross-origin requests between Vercel frontend and Render backend), combined with CORS `credentials: true` and strict `allowedOrigins`.

---

## 2. JWT (JSON Web Token)

### What is a JWT?
A JWT is a self-contained, signed token with three base64-encoded parts:
`header.payload.signature`

The **payload** stores claims like the user's `_id` and expiry time. The **signature** is created using our `JWT_SECRET` key, meaning it cannot be forged without knowing the secret. The server never needs to look up a database to verify a JWT—it just re-signs and compares.

### Why NOT Sessions (server-side)?
Traditional sessions store the session data in a database (or Redis) and give the client a session ID cookie. This works but adds statefulness to the server—every request requires a DB lookup to validate the session. JWTs are **stateless**: the server just verifies the signature, which is a pure CPU operation. This makes JWTs far more scalable, especially with a cloud deployment where multiple server instances could run simultaneously.

### `JWT_SECRET`
This is a secret string used to sign tokens. It is stored in `.env` and **never committed to Git**. If someone learns your secret, they can forge tokens and impersonate any user. Use a long random string (32+ characters) in production.

### `JWT_EXPIRE`
We set token expiry to `7d` (7 days). After that, the browser's cookie expires too. If a token is stolen, it self-destructs after 7 days without any database action required.

---

## 3. Password Hashing: bcryptjs

**File**: [`server/models/User.js`](file:///d:/AI-Quiz-Builder/server/models/User.js)

Covered in Week 2, but extended here with the `comparePassword` instance method used in the login controller.

```js
const isMatch = await user.comparePassword(password);
```

bcrypt's `compare` function hashes the submitted password with the same salt that was used when the original hash was created, and compares the results. This is the only safe way to verify bcrypt passwords.

---

## 4. Backend: Auth Controller

**File**: [`server/controllers/authController.js`](file:///d:/AI-Quiz-Builder/server/controllers/authController.js)

### `sendTokenResponse` helper
Instead of duplicating the token-generation and cookie-setting logic in both `register` and `login`, we extracted it into a private helper function. This follows the DRY (Don't Repeat Yourself) principle and ensures both endpoints produce identical, consistent responses.

### `register`
1. Validates inputs at the controller level (empty fields, password length).
2. Checks for existing users with `$or: [{ email }, { username }]`—a single DB query that checks both fields simultaneously, more efficient than two separate queries.
3. Creates the user (the pre-save hook hashes the password automatically).
4. Calls `sendTokenResponse` to issue the JWT cookie.

### `login`
The response for both "user not found" and "wrong password" cases is **identical**: `'Invalid credentials.'`

This is intentional. If we returned "User not found" for a wrong email, an attacker could enumerate which emails are registered. By returning the same error for both cases, we give no information about whether an email exists in our system.

### `getMe`
This is the route called by `checkAuth()` on the frontend to restore a session. The `verifyToken` middleware has already decoded the JWT before this function runs, so we just use `req.user.id` to look up the user.

### `logout`
We cannot "invalidate" a JWT (that would require a denylist database). Instead, we overwrite the cookie with an empty value that expired in the past (`new Date(0)`). The browser immediately discards it, and subsequent requests arrive without a token.

---

## 5. Middleware: `verifyToken`

**File**: [`server/middlewares/verifyToken.js`](file:///d:/AI-Quiz-Builder/server/middlewares/verifyToken.js)

This is an Express middleware function (`req, res, next`). Its only job:
1. Read `req.cookies.token` (made available by `cookie-parser`).
2. Call `jwt.verify(token, JWT_SECRET)` — throws if invalid/expired.
3. Attach the decoded payload to `req.user`.
4. Call `next()` to pass control to the controller.

**Why `cookie-parser` is required**: Express does not parse cookies by default. `cookie-parser` reads the `Cookie` header, parses it into a key-value object, and attaches it to `req.cookies`. Without it, `req.cookies` would be `undefined`.

---

## 6. Frontend: `useAuthStore` Upgrades

**File**: [`client/src/store/useAuthStore.js`](file:///d:/AI-Quiz-Builder/client/src/store/useAuthStore.js)

### `isLoading: true` Initial State
When the React app first loads, we don't know yet if the user is logged in. The `checkAuth` action fires an async API call to `GET /api/auth/me`. During this time, `isLoading` is `true`. The `ProtectedRoute` component shows a spinner instead of redirecting, which prevents an authenticated user from being briefly flashed to the login page before the session is confirmed. Without this, a logged-in user refreshing the dashboard would see a redirect to `/login` for a split second.

### `checkAuth()`
Called once in `App.jsx`'s `useEffect`. The browser automatically sends the HTTP-only cookie with this request. If valid, `setUser` is called silently. If the cookie is missing or expired, the store stays at the `isAuthenticated: false` default.

### `logout()`
Made async to call the server-side `POST /api/auth/logout` endpoint first (which clears the HTTP-only cookie on the server's response), then resets the local Zustand state. The try/catch ensures the local state is cleared even if the network request fails.

---

## 7. `ProtectedRoute` Component

**File**: [`client/src/components/ProtectedRoute.jsx`](file:///d:/AI-Quiz-Builder/client/src/components/ProtectedRoute.jsx)

A wrapper component using the **Render Props / Children pattern**. It wraps any private `<Route>` element in `App.jsx`:

```jsx
<Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
```

Three states:
1. `isLoading: true` → Show spinner (session check in progress).
2. `!isAuthenticated` → `<Navigate to="/login" replace />` (redirect, replacing history so the user can't press Back to get to the protected page).
3. `isAuthenticated` → Render `children` (the actual page).

---

## 8. Auth-Aware Navbar

**File**: [`client/src/components/Navbar.jsx`](file:///d:/AI-Quiz-Builder/client/src/components/Navbar.jsx)

The Navbar subscribes to `useAuthStore`. When `isAuthenticated` changes (after login or logout), the Navbar re-renders automatically because Zustand uses React's subscription model. No prop drilling is needed. The nav links themselves also change—unauthenticated users only see "Home", while authenticated users see the full app navigation.

---

## 9. Form Validation Strategy (Frontend)

### Why client-side validation if we already have server-side validation?
Both layers serve different purposes:
- **Client-side** (in the form component): Instant feedback with no network latency. Catches obvious errors (empty fields, password mismatch) before wasting a server round trip.
- **Server-side** (in the controller + Mongoose schema): The true source of truth. Protects the database from any requests that bypass the UI (Postman, curl, malicious actors).

**Rule**: Never trust the client. Always validate on the server. Client validation is purely a UX convenience.

### Error Display
API errors from the backend (e.g., "That email is already taken") are caught in the `catch` block and displayed in a red banner above the form. We read `err.response?.data?.error` to get the structured error message we defined in the controller, with a fallback generic message if the error structure is unexpected.
