# Week 2: Database Schema & Initial Deployment — Detailed Explanation

This document provides a comprehensive deep-dive into every architectural decision made during Week 2: the database modeling strategy, technology choices, Mongoose schema design, and the deployment pipeline.

---

## 1. Database Choice: MongoDB (NoSQL) over SQL

### Why MongoDB?

Our application serves **dynamic, AI-generated quiz data**. The structure of a quiz—particularly the number of questions, the number of options per question, and the explanation field—is inherently variable. A relational database (PostgreSQL, MySQL) would require a rigid table schema with a fixed number of columns, making it awkward to store arrays of different lengths.

MongoDB's **document model** stores data as JSON-like objects (BSON), which maps naturally to the JavaScript objects we are already working with on both the frontend and backend. A quiz document looks almost identical in MongoDB and in our API response—there is no impedance mismatch.

### Why not PostgreSQL/MySQL?

Relational databases are excellent when data relationships are highly structured and transactional integrity is the top priority (e.g., banking). However:
- Storing variable-length arrays of questions in SQL requires a separate `questions` table with a foreign key, and every quiz fetch requires a JOIN.
- Our quiz data does not need ACID transactions (we are not moving money between accounts).
- MongoDB's `$lookup` (JOIN equivalent) exists but is slower than embedded documents for our read-heavy use case.

---

## 2. MongoDB ODM: Mongoose

**Mongoose** is an Object Data Modeling (ODM) library for MongoDB and Node.js. While we could query MongoDB using its raw Node.js driver, Mongoose adds:

1. **Schema validation**: Enforces data types, required fields, enums, and min/max lengths *before* data is written to the database. This prevents garbage data from ever reaching MongoDB.
2. **Pre-save hooks**: Code that runs automatically before a document is saved (used for password hashing in the User model).
3. **Instance methods**: Functions attached to a specific document instance (e.g., `user.comparePassword()`).
4. **Populate**: Joins referenced documents from other collections in a single, readable line of code.

---

## 3. Database Schema Design — Embedding vs. Referencing

This is the most important architectural decision of Week 2. MongoDB gives you two ways to relate data:

- **Embedding**: Store sub-documents directly inside a parent document.
- **Referencing**: Store only the `_id` of related data and use `populate()` to join later (like a SQL foreign key).

### Rule of Thumb
> **Embed** when the child data is always accessed *with* the parent and is owned by the parent.
> **Reference** when the child data is large, independently queried, or shared between multiple parents.

---

### Quiz Model — Embedded Questions

**File**: [`server/models/Quiz.js`](file:///d:/AI-Quiz-Builder/server/models/Quiz.js)

Questions are **embedded** inside the Quiz document as a `[questionSchema]` array.

**Why embed questions?**
- Every time you fetch a quiz to play it, you need *all* its questions. There is never a case where you fetch a quiz but not its questions.
- Embedding means a single database read retrieves everything. Using a separate `Questions` collection would require two reads: one for the quiz, one for the questions (a 2× latency penalty per game load).
- Questions are "owned" by their quiz—they have no life outside of it and are never shared between quizzes.

**Why does the embedded `questionSchema` have `_id: true`?**
Each sub-document gets its own unique `_id`. This is critical for the `Attempt` model: when a player answers a question, we store the `questionId` to know *which* question they answered.

**The `difficulty` field uses an enum**: `['easy', 'medium', 'hard']`. This is a Mongoose-level validation that rejects any other string value at the model layer, before it ever hits the database.

---

### User Model — Password Hashing Pre-Save Hook

**File**: [`server/models/User.js`](file:///d:/AI-Quiz-Builder/server/models/User.js)

**Why `select: false` on `passwordHash`?**
By default, Mongoose returns all fields of a document in a query. If we forget to exclude `passwordHash`, it could accidentally leak into an API response. Setting `select: false` means the field is *never* returned unless you explicitly ask for it with `.select('+passwordHash')`.

**Why a pre-save hook for hashing?**
We never store a plain-text password. The hook intercepts the `.save()` call, hashes the password with **bcrypt** (salt rounds: 12), and replaces the plain text with the hash. The guard `if (!this.isModified('passwordHash')) return next()` is critical: without it, the hash would be re-hashed every time you update *any* field on the user (like their email), corrupting the password and making login impossible.

**Why bcrypt over SHA-256?**
bcrypt is a *slow* hashing algorithm by design. It is intentionally computationally expensive to make brute-force attacks impractical. SHA-256 is a fast hashing function designed for checksums, not passwords—it would be vulnerable to GPU-accelerated brute-force attacks.

---

### Room Model — References to Quiz and User

**File**: [`server/models/Room.js`](file:///d:/AI-Quiz-Builder/server/models/Room.js)

A Room references `quizId` and `hostId` using `mongoose.Schema.Types.ObjectId` with a `ref`.

**Why reference instead of embed?**
- A Quiz can be played in *many* different Rooms over time. If we embedded the quiz data inside each Room, we would have dozens of identical copies of the quiz questions scattered throughout our database. Any update to the quiz would require finding every Room that references it and updating all copies—a maintenance nightmare.
- Referencing stores only the `_id`, and `populate()` fetches the full quiz on demand.

**The `players` array is embedded** inside Room because:
- Player scores are specific to *this* room's game session and are not shared anywhere else.
- It's small, bounded data (a room has a finite number of players).
- We need to update scores frequently during the game—embedding allows atomic array operations (`$push`, `$set`) in a single document update.

**The `roomCode` is a unique 6-character uppercase string.** This is human-readable and easy to share verbally ("Join room QUIZ42"), unlike a MongoDB ObjectId. It will be randomly generated by the application logic (Week 3/4).

---

### Attempt Model — Result Tracking

**File**: [`server/models/Attempt.js`](file:///d:/AI-Quiz-Builder/server/models/Attempt.js)

The `answers` array embeds individual `answerSchema` objects with `_id: false` (no extra IDs needed on answer sub-documents since they are never individually queried).

**Why embed answers instead of a separate `Answers` collection?**
An attempt and its answers are always read together when displaying the results page. Embedding avoids a JOIN. The answers are owned by their attempt.

**Compound Index `{ userId: 1, quizId: 1 }`**:
This index is created on the `Attempt` collection so queries like "fetch all attempts by user X for quiz Y" (needed for the History/Analytics pages) run in O(log n) time instead of a full collection scan.

---

## 4. REST Controller Design

**File**: [`server/controllers/quizController.js`](file:///d:/AI-Quiz-Builder/server/controllers/quizController.js)

Each controller function follows the same pattern:
1. **Try block**: Run the async Mongoose operation.
2. **Catch block**: Call `next(error)` to pass the error to the global error handler in `index.js` instead of letting the server crash or returning an unformatted error.

**Why `next(error)` instead of `res.status(500).json(...)` directly?**
Centralizing error handling in a single middleware means we can change the error format in one place and it applies everywhere. It also prevents duplicated error-handling code in every controller.

**`GET /api/quizzes` uses `.select()`:**
The list view (Dashboard) only needs a quiz summary (title, difficulty, date), not all 20 questions. By using `.select('topic difficulty createdAt hostId')`, we tell MongoDB to return only those fields, dramatically reducing the data transferred over the network for list requests.

---

## 5. MongoDB Connection Module

**File**: [`server/config/db.js`](file:///d:/AI-Quiz-Builder/server/config/db.js)

The `connectDB` function is `async` and wraps the `mongoose.connect()` call in a try/catch. If the connection fails at startup (wrong URI, network issue), the process calls `process.exit(1)`. This forces the hosting platform (Render, Railway) to restart the server rather than leaving it in a broken state where it is "running" but cannot talk to the database.

---

## 6. Deployment Strategy

### MongoDB Atlas
**MongoDB Atlas** is MongoDB's cloud-hosted Database-as-a-Service. We use it because:
- It provides free-tier clusters suitable for development.
- Automatic backups, monitoring, and geo-replication come built-in.
- It exposes a standard `mongodb+srv://` connection string usable by Mongoose.

The `MONGO_URI` is stored in the `.env` file and **never committed to Git** (it is in `.gitignore`). The `.env.example` file is committed as a safe template.

### Backend: Render / Railway
These platforms support Node.js deployments with zero configuration. They read the `start` script from `package.json` (`node index.js`) and automatically inject environment variables set in their dashboard. The `CLIENT_URL` environment variable is set here to point to the live Vercel frontend URL, which is then used by the CORS configuration on the server.

### Frontend: Vercel / Netlify
Vite SPAs deploy perfectly on Vercel and Netlify. The single environment variable `VITE_API_URL` is set in the Vercel/Netlify dashboard to point to the live backend URL. After a `vite build`, the `dist/` folder is deployed as a static site.

**Why `VITE_` prefix?**
Vite only exposes environment variables prefixed with `VITE_` to the client-side bundle (for security). Variables without this prefix are not embedded in the build.
