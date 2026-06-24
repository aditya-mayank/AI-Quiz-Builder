# Week 5: WebSocket Real-Time Engine — Detailed Explanation

This document explains the architectural decisions behind integrating Socket.IO to power the live multiplayer aspect of the AI Quiz Builder.

---

## 1. Why WebSockets (Socket.IO)?

In a live multiplayer game like Kahoot, players need to see changes instantly (e.g., a new question popping up, the timer ticking down, or a leaderboard updating). 

*   **HTTP Polling (The Old Way):** If we used standard HTTP requests, every client would have to ask the server "Is there a new question yet?" every single second. With 50 players in a room, that's 50 requests per second to your backend. This quickly overloads the database and network.
*   **WebSockets (The Right Way):** A WebSocket creates a persistent, two-way connection. The server can push data to clients exactly when an event happens without the client needing to ask. We chose **Socket.IO** because it provides robust fallback mechanisms (like HTTP long-polling if WebSockets fail on restricted networks) and features built-in support for "rooms" (broadcasting to a specific subset of connected users).

---

## 2. The Golden Rule: The Server is the Source of Truth

**File**: `server/socket/index.js`

In multiplayer games, never trust the client. If the frontend managed the 15-second timer, a tech-savvy user could open Chrome DevTools, pause the JavaScript execution (or modify the variable), and take 5 minutes to answer a question. 

### Server-Side Timers
Instead, the timer is managed entirely on the backend:
```javascript
roomState.timerId = setInterval(() => {
  roomState.timeRemaining--;
  if (roomState.timeRemaining <= 0) {
    clearInterval(roomState.timerId);
    io.to(roomCode).emit('time_up', { ... });
  }
}, 1000);
```
The server ticks down every second. When it hits 0, the server forces the `time_up` event. The client simply receives this event and locks the UI. Even if the client freezes, the server still registers that time is up.

---

## 3. In-Memory State Management (Avoiding MongoDB bottlenecks)

**File**: `server/socket/roomManager.js`

If 50 users are answering a question simultaneously, and the server updates the `Player` score in MongoDB for each click, the database would quickly choke under the heavy write load.

Instead, when a room starts, the database is read *once* to get the Quiz details. From that point on, the live game state is kept entirely in Node.js RAM (memory) using a JavaScript `Map`:
```javascript
const activeRooms = new Map();
// Stores scores, active timers, and player socket IDs
```
This means when a user clicks an answer, the score calculation happens in memory in less than a millisecond, allowing for extremely fast performance. (In a production environment scaled across multiple servers, you would replace this in-memory Map with **Redis**).

---

## 4. Time-Based Scoring Mechanism

In live quizzes, answering correctly isn't enough; answering *fastest* is key.
```javascript
const timeBonus = Math.floor((roomState.timeRemaining / QUESTION_TIME_LIMIT) * 500);
player.score += (1000 + timeBonus);
```
- **Base Points:** 1000 points just for getting it right.
- **Speed Bonus:** Up to 500 extra points based on how much time is left on the server clock when the `submit_answer` event arrives.

---

## 5. Security & Flow: Hiding the Answer

When the server broadcasts `new_question`, notice what it sends:
```javascript
io.to(roomCode).emit('new_question', {
  questionText: q.questionText,
  options: q.options,
  timeRemaining: roomState.timeRemaining,
  // NOTE: correctAnswer is intentionally missing!
});
```
We never send the correct answer to the frontend during the active question phase. If we did, a user could inspect the network traffic and see the answer before clicking. The `correctAnswer` is only transmitted over the socket *after* the server fires the `time_up` event.

---

## 6. The Frontend Architecture

**File**: `client/src/hooks/useSocket.js`

### Singleton Socket Connection
We created a custom `useSocket` React hook. This ensures that the frontend maintains a single, persistent socket connection (`socketInstance`). If the user navigates from `HostLobby.jsx` into `LiveQuiz.jsx`, we don't want the socket to disconnect and reconnect, or else the server would think they left the room.

### Conditional Rendering in LiveQuiz.jsx
The `LiveQuiz` component operates like a state machine based on the `gameState` variable:
1. `waiting`: The pulsing loading screen before the host clicks start.
2. `playing`: The active question, rendering the options and the ticking clock.
3. `time_up`: The timer hits 0. Option buttons disable. Green/Red highlights appear, and the leaderboard shifts to the right column.
4. `finished`: The quiz concludes, showing the final podium and a button to return to the dashboard.
