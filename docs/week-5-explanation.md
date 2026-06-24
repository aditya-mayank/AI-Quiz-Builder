# Week 5: WebSocket Real-Time Engine — Detailed Explanation

This document explains the architectural decisions behind integrating Socket.IO to power the live multiplayer aspect of the AI Quiz Builder.

---

## 1. Why WebSockets (Socket.IO)?

In a live multiplayer game like Kahoot, players need to see changes instantly (e.g., a new question popping up, the timer ticking down, or a leaderboard updating). 

*   **HTTP Polling (The Old Way):** If we used standard HTTP requests, every client would have to ask the server "Is there a new question yet?" every single second. With 50 players in a room, that's 50 requests per second to your backend. This quickly overloads the database and network.
*   **WebSockets (The Right Way):** A WebSocket creates a persistent, two-way connection. The server can push data to clients exactly when an event happens without the client needing to ask. We chose **Socket.IO** because it provides robust fallback mechanisms (like HTTP long-polling if WebSockets fail on restricted networks) and features built-in support for "rooms" (broadcasting to a specific subset of connected users).

---

## 2. The Golden Rule: The Server is the Source of Truth

**File**: [`server/socket/index.js`](file:///d:/AI-Quiz-Builder/server/socket/index.js)

In multiplayer games, never trust the client. If the frontend managed the 15-second timer, a tech-savvy user could open Chrome DevTools, pause the JavaScript execution (or modify the variable), and take 5 minutes to answer a question.

### Server-Side Timers
The timer is managed entirely on the backend:
```javascript
roomState.timerId = setInterval(() => {
  roomState.timeRemaining--;
  if (roomState.timeRemaining <= 0) {
    clearInterval(roomState.timerId);
    // Calculate scores, then broadcast
    io.to(roomCode).emit('time_up', { ... });
  }
}, 1000);
```
The server ticks down every second. When it hits 0, the server forces the `time_up` event. The client simply receives this event and locks the UI.

---

## 3. In-Memory State Management (Avoiding MongoDB Bottlenecks)

**File**: [`server/socket/roomManager.js`](file:///d:/AI-Quiz-Builder/server/socket/roomManager.js)

If 50 users are answering a question simultaneously, and the server updates the `Player` score in MongoDB for each click, the database would quickly choke under the heavy write load.

Instead, when a room starts, the database is read *once* to get the Quiz details. From that point on, the live game state is kept entirely in Node.js RAM (memory) using a JavaScript `Map`:
```javascript
const activeRooms = new Map();
```
This means when a user clicks an answer, the score calculation happens in memory in less than a millisecond.

---

## 4. Difficulty-Based Timing

**File**: [`server/socket/roomManager.js`](file:///d:/AI-Quiz-Builder/server/socket/roomManager.js)

Different difficulty levels get different time limits. This makes easy quizzes feel breezy and hard quizzes genuinely challenging:

| Difficulty | Time Per Question |
|---|---|
| Easy | 25 seconds |
| Medium | 15 seconds |
| Hard | 10 seconds |

The time limit is determined once when the room is created, based on the Quiz's `difficulty` field stored in MongoDB. The frontend receives this via the `timeLimit` field in every `new_question` event and uses it to render the circular countdown timer proportionally.

---

## 5. Changeable Answers (Not Locked on First Click)

**File**: [`server/socket/index.js`](file:///d:/AI-Quiz-Builder/server/socket/index.js) — `submit_answer` handler

In the original implementation, once a player clicked an option, it was locked. This caused frustration — especially on easy questions where you might mis-click.

Now, the server stores a `currentAnswer` for each player, not a final answer. Every time the `submit_answer` event arrives, it simply overwrites the previous choice:
```javascript
player.currentAnswer = answer;
player.answeredAtTime = roomState.timeRemaining;
```
**Scoring happens at `time_up`, not at `submit_answer`.** The server evaluates `player.currentAnswer` against `correctAnswer` only when the timer expires. This means:
- Players can change their mind freely before the clock runs out.
- The speed bonus is calculated based on the *last* submission time, not the first.
- No cheating is possible since the server still controls when scoring happens.

---

## 6. Time-Based Scoring Mechanism

```javascript
const timeBonus = Math.floor(((player.answeredAtTime || 0) / roomState.timeLimit) * 500);
player.score += (1000 + timeBonus);
```
- **Base Points:** 1000 points for a correct answer.
- **Speed Bonus:** Up to 500 extra points based on how much time was left when they last submitted their answer.
- If a player changes their answer, the time bonus resets to the new submission time.

---

## 7. Auto-Advance with Host Skip

After the timer expires and results are shown, the game doesn't stall waiting for the host to manually click "Next Question." Instead:

1. The server fires `time_up` with an `autoAdvanceIn: 5` field.
2. A 5-second countdown begins on the server side (`setTimeout`).
3. On the frontend, a progress bar fills up during those 5 seconds so players know the next question is coming.
4. The host sees a **"Skip →"** button to advance immediately if they don't want to wait.

This creates a smooth, television-show-like flow where the game keeps moving at a natural pace.

---

## 8. Security: Hiding the Answer

When the server broadcasts `new_question`, the `correctAnswer` is **never** included:
```javascript
io.to(roomCode).emit('new_question', {
  questionText: q.questionText,
  options: q.options,    // No correctAnswer!
  timeRemaining: ...,
  ...
});
```
The `correctAnswer` is only transmitted after the server fires `time_up`. This prevents network-sniffing cheaters from seeing the answer during the active question phase.

---

## 9. Frontend Architecture

### Singleton Socket Connection
**File**: [`client/src/hooks/useSocket.js`](file:///d:/AI-Quiz-Builder/client/src/hooks/useSocket.js)

A custom `useSocket` hook ensures a single persistent socket across route transitions (Lobby → LiveQuiz).

### State Machine in LiveQuiz.jsx
**File**: [`client/src/pages/LiveQuiz.jsx`](file:///d:/AI-Quiz-Builder/client/src/pages/LiveQuiz.jsx)

The `LiveQuiz` component operates as a state machine with four phases:
1. **`waiting`** — Animated "Get Ready" screen before the host clicks start.
2. **`playing`** — Active question. Circular countdown timer. Color-coded A/B/C/D option buttons. Players can click and re-click freely.
3. **`time_up`** — Timer hits 0. Correct answer highlighted green, wrong answer red. Explanation shown. Auto-advance progress bar counts down 5s.
4. **`finished`** — Podium-style leaderboard with 🥇🥈🥉 medals and final scores.

### Host vs Participant Detection
The HostLobby navigates to `/play/:roomCode?host=true`. The LiveQuiz reads this query param to conditionally render the "Skip →" button. The backend independently verifies host identity by checking `socket.id === roomState.hostSocketId` before allowing any host-only actions.
