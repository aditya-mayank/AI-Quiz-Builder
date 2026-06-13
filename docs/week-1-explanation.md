# Week 1: Foundation, Routing, and Global State - Detailed Explanation

This document provides a comprehensive, deep-dive explanation into the architectural decisions, technology choices, and folder structures established in Week 1.

---

## 1. Technology Stack Choices

### Frontend: React + Vite
* **Why this approach?** We chose **React initialized via Vite**. React is the industry standard for building interactive user interfaces based on components. We paired it with **Vite** rather than the traditional Create React App (CRA). Vite uses `esbuild` under the hood, making server start-up and Hot Module Replacement (HMR) virtually instantaneous.
* **Why not Next.js?** Next.js is fantastic for Server-Side Rendering (SSR) and SEO. However, a real-time multiplayer quiz application is highly interactive and relies heavily on client-side state and WebSocket connections (which we will introduce later). A Single Page Application (SPA) is simpler, lighter, and perfectly suited for this specific use-case where SEO is a secondary concern behind real-time performance.

### Styling: Tailwind CSS
* **Why this approach?** Tailwind is a utility-first CSS framework. It allows us to style components directly in the JSX using classes like `flex`, `items-center`, and `text-white`. This eliminates the need to switch back and forth between CSS files and JS files, rapidly accelerating development. Furthermore, Tailwind automatically purges unused CSS in the production build, resulting in a tiny CSS bundle.
* **Why not regular CSS or Styled-Components?** Writing vanilla CSS or SCSS often leads to global scope pollution and naming collisions. Styled-components (CSS-in-JS) solve this but add runtime performance overhead to JavaScript. Tailwind gives us the scoping benefits of CSS-in-JS with the performance of static CSS.

### State Management: Zustand
* **Why this approach?** We chose **Zustand** for global state management. Zustand is a minimalist, un-opinionated state management library that uses React hooks. It requires virtually zero boilerplate, making it incredibly fast to set up.
* **Why not Redux or React Context?** Redux is notoriously verbose, requiring actions, reducers, and dispatchers—heavy overkill for simply tracking if a user is logged in. The built-in React Context API is simpler, but it triggers a re-render for **all** consuming components whenever the context value changes, which can lead to performance bottlenecks. Zustand avoids this by allowing components to select only the specific state they need.

### Backend: Node.js + Express.js
* **Why this approach?** Using **Node.js** allows us to write JavaScript on both the frontend and the backend (a Full-Stack JS approach). This reduces cognitive load and allows us to share code (like validation schemas or type definitions) across the stack. Node's event-driven, non-blocking I/O model is uniquely excellent at handling many concurrent connections, which is exactly what we need for real-time WebSocket gameplay later.
* **Why not Python/Django or Go?** While Django provides a lot out-of-the-box, it is synchronous by default and heavier to set up for real-time WebSockets. Go is highly performant but requires switching to a different language paradigm. Express.js gives us a lightweight, un-opinionated server with a massive ecosystem of middleware.

---

## 2. Structural Patterns & Setup Details

### Frontend: Feature-Based Pattern (`/client/src`)
Instead of grouping files by file-type (putting all CSS in one folder, all JS in another), we grouped them by their role in the React ecosystem.
* **/components**: Houses reusable UI building blocks (like `Navbar.jsx`). This keeps our page files clean and DRY (Don't Repeat Yourself).
* **/pages**: Top-level components that correspond to specific routes. We created placeholders for `/` (Landing), `/login`, `/dashboard`, etc. This maps directly to what the user sees in the URL bar.
* **/store**: Contains our global state files. `useAuthStore.js` is stored here. It holds the `user` object and an `isAuthenticated` boolean. Any component in the app can now instantly know if a user is logged in without us having to pass props down through 10 layers of components (Prop Drilling).
* **/services**: Houses logic for communicating with the outside world. `api.js` configures an `axios` instance with our backend URL (`http://localhost:5000/api`) and sets `withCredentials: true` so that cookies (which we will use for authentication) are automatically sent with every request.
* **/hooks**: A dedicated place for custom React hooks to encapsulate reusable logic.

### Backend: MVC Pattern (`/server`)
We structured the backend using the classic Model-View-Controller (MVC) architectural pattern, tailored for an API (so there are no "Views", just JSON responses).
* **/controllers**: Functions that handle incoming HTTP requests, run the business logic, and send responses.
* **/models**: Will hold our database schemas (e.g., Mongoose schemas for MongoDB) defining what a Quiz, User, or Room looks like in the database.
* **/routes**: The switchboard of the application. It maps specific HTTP methods and endpoints (like `GET /api/health`) to the correct controller function.
* **/middlewares**: Functions that run *before* the controller. For example, checking if a user has a valid token before letting them create a quiz.
* **/config**: Stores configuration logic, like connecting to the database.

### Integration Details
* **CORS (Cross-Origin Resource Sharing)**: Browsers have a strict security feature called the Same-Origin Policy. Since our Vite frontend runs on port `5173` and our Express backend runs on port `5000`, the browser considers them different origins and blocks communication. We configured the `cors` package in Express to explicitly allow requests from our Vite dev server ports, ensuring seamless local development.
* **Health Check Route**: We created `GET /api/health`. When the React `App.jsx` mounts, it sends a request to this endpoint. If it receives `{ status: "ok" }`, we know the frontend and backend are successfully wired together.
