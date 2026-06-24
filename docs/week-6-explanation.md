# Week 6: Analytics & Result Screens — Detailed Explanation

This document explains the design and implementation of the analytics pipeline: persisting live game data to MongoDB, computing user metrics, and rendering detailed review and analytics screens.

---

## 1. Saving Game Data: The In-Memory → Database Bridge

**File**: [`server/socket/index.js`](file:///d:/AI-Quiz-Builder/server/socket/index.js)

During live gameplay (Week 5), all game state — scores, player answers, and timers — is kept in server RAM using a JavaScript `Map`. This avoids constant database writes under high concurrency.

But when the final question ends, we need to **persist** this data. The `advanceToNextQuestion` helper detects when `currentQuestionIndex >= questions.length` and triggers a database write:

```javascript
const attempt = await Attempt.create({
  userId: player.userId,
  quizId: roomState.quizId,
  roomId: roomState.roomId,
  score: player.score,
  totalQuestions: roomState.questions.length,
  answers: player.questionAnswers,
});
```

### Per-Question Answer Tracking
Throughout the game, every time `time_up` fires, we push an answer record into each player's `questionAnswers` array:

```javascript
player.questionAnswers.push({
  questionId: currentQuestion._id,
  selectedOption: player.currentAnswer,  // null if they didn't answer
  isCorrect: isCorrect,
});
```

This means the Attempt document in MongoDB contains a complete, question-by-question record of every choice the player made — enabling the Detailed Review screen.

### The `attemptIds` Map
After saving all attempts, the server sends each player their `attemptId` so the frontend can link directly to the review page:

```javascript
io.to(roomCode).emit('quiz_finished', { 
  leaderboard: finalLeaderboard,
  attemptIds,  // { [userId]: attemptId, ... }
});
```

---

## 2. Analytics API: MongoDB Aggregation Pipelines

**File**: [`server/controllers/analyticsController.js`](file:///d:/AI-Quiz-Builder/server/controllers/analyticsController.js)

### Why Aggregation Pipelines?
Computing stats like "average score across all attempts" or "accuracy grouped by difficulty" requires processing multiple documents at once. MongoDB's aggregation framework does this efficiently **inside the database** rather than pulling all documents into Node.js memory.

### The Pipeline Structure (GET `/api/analytics/user`)
We use `$facet` to run three independent sub-pipelines in a single database round-trip:

1. **`overview`**: `$group` all attempts to compute totals (attempts, score, questions, correct count).
2. **`byDifficulty`**: `$group` by `quiz.difficulty` to calculate accuracy per difficulty level.
3. **`recentAttempts`**: `$sort` + `$limit` to get the 10 most recent attempts.

The `$lookup` stage joins the `Attempt` documents with their parent `Quiz` to access the `difficulty` and `topic` fields.

### Attempt Review (GET `/api/analytics/attempts/:id`)
This endpoint merges each `answer` sub-document in the Attempt with its corresponding `question` from the Quiz (matched by `questionId`). The result is a rich object containing:
- The question text and all options
- The correct answer and the AI explanation
- What the user actually selected
- Whether they were right or wrong

---

## 3. Frontend Screens

### Results Page (Detailed Review)
**File**: [`client/src/pages/Results.jsx`](file:///d:/AI-Quiz-Builder/client/src/pages/Results.jsx)

Shows the user exactly what they got wrong and why. Each question card displays:
- ✓/✗ icon indicating correctness
- All four options, with the correct answer highlighted green and any wrong selection highlighted red
- The AI-generated explanation for the correct answer
- A "not answered" indicator for timed-out questions

### History Page
**File**: [`client/src/pages/History.jsx`](file:///d:/AI-Quiz-Builder/client/src/pages/History.jsx)

Lists all past attempts in reverse chronological order. Each row shows:
- Accuracy percentage badge (color-coded: green/yellow/red)
- Topic, difficulty tag, correct count, and date
- Score in points
- Clickable link to the detailed review

### Analytics Page
**File**: [`client/src/pages/Analytics.jsx`](file:///d:/AI-Quiz-Builder/client/src/pages/Analytics.jsx)

Displays lifetime performance metrics:
- **Overview stats**: Quizzes taken, average score, overall accuracy, total correct
- **Accuracy by difficulty**: Three bar charts showing Easy/Medium/Hard accuracy percentages
- **Recent attempts table**: Tabular view of the last 10 quizzes with score, accuracy, and review links

### Dashboard (Updated)
**File**: [`client/src/pages/Dashboard.jsx`](file:///d:/AI-Quiz-Builder/client/src/pages/Dashboard.jsx)

The dashboard now fetches real analytics on mount and displays live stats instead of hardcoded zeros. It also shows the 5 most recent attempts as clickable cards that link to the detailed review.
