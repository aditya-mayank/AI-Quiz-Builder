# Week 4: AI Generation Engine — Detailed Explanation

This document explains every architectural decision made when integrating the Google Gemini API into the AI Quiz Builder.

---

## 1. Why Google Gemini?

| Factor | Gemini 2.5 Flash | OpenAI GPT-4o-mini |
|---|---|---|
| Speed | ~5–10s for 5 questions | ~8–15s |
| JSON reliability | Excellent with system prompt | Good |
| Free tier | Yes (Google AI Studio) | Limited |
| SDK | `@google/genai` | `openai` |

`gemini-2.5-flash` is the ideal choice: fast enough for a live demo, cheap in production, and the `systemInstruction` config lets us set a persistent system prompt separate from the user turn — ideal for strict formatting instructions. Note: We use the modern `@google/genai` SDK rather than the deprecated legacy `@google/generative-ai` SDK.

---

## 2. Prompt Engineering

**File**: [`server/services/aiService.js`](file:///d:/AI-Quiz-Builder/server/services/aiService.js)

### The System Prompt (fixed instructions)
```
You are an expert quiz creator. Your only job is to output a valid JSON array.
Rules:
- Return ONLY a raw JSON array. No markdown, no code fences, no explanation text.
- Each element must be an object with EXACTLY these four keys: ...
- The JSON must be parseable by JSON.parse() with no modifications.
```

The system prompt is the **invariant contract**: it never changes. It is written once and applied to every request.

### The User Prompt (variable per request)
```
Create 5 medium-difficulty quiz questions about: "Data Structures and Algorithms".
Return ONLY the JSON array. Start with [ and end with ].
```

Repeating the instruction to "start with [" in the user prompt reinforces the system prompt and significantly reduces the chance of the model adding a preamble like "Here are your questions:".

### Why `systemInstruction` instead of injecting into the user prompt?
The Gemini SDK's `systemInstruction` field sets a persistent instruction layer the model cannot override itself. It is conceptually different from the user message and less likely to be "forgotten" mid-generation.

---

## 3. JSON Extraction & Validation Pipeline

Even with a perfect prompt, a small percentage of LLM calls will return a slightly non-compliant response (e.g., wrapped in ` ```json ... ``` ` fences). The validation pipeline handles this gracefully.

### Step 1: Strip markdown fences
```js
const stripped = rawText.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
```

### Step 2: Extract the array bounds
```js
const start = stripped.indexOf('[');
const end   = stripped.lastIndexOf(']');
```

This is deliberately **not** using a regex on the full content. We just find the first `[` and last `]` to extract the outermost array, regardless of any surrounding text.

### Step 3: `JSON.parse()`
Throws natively if the JSON is malformed. We catch this and let the retry logic handle it.

### Step 4: Per-question validation
Every question is checked for:
- All 4 required keys present
- `options` is exactly a 4-element array of non-empty strings
- `correctAnswer` is a literal member of `options` (not just a substring match)

This last check is critical: the model sometimes paraphrases the correct answer slightly instead of copying it exactly. Without this check, quiz scoring would silently break.

---

## 4. Retry Strategy

```js
const generateQuestions = async (topic, difficulty, questionCount) => {
  try {
    return await attemptGeneration(...);
  } catch (firstError) {
    console.warn(`First attempt failed. Retrying...`);
    return await attemptGeneration(...);  // second attempt
    // throws if second also fails
  }
};
```

**Why one retry, not more?**
- One retry catches the vast majority of transient failures (model non-compliance, network hiccup).
- Two retries would double the worst-case latency for a user (already ~10–20s).
- Persistent failures at attempt 2 are almost always a prompt or API key issue — retrying more won't help.

**Alternative considered**: exponential backoff. Rejected because quiz generation is a foreground user action; a user waiting 30+ seconds for a second retry would assume the page is broken.

---

## 5. Backend Route Architecture

**File**: [`server/routes/quizRoutes.js`](file:///d:/AI-Quiz-Builder/server/routes/quizRoutes.js)

### The ordering problem
```js
// CORRECT ORDER:
router.post('/generate', verifyToken, generateQuiz);  // specific string
router.route('/:id').get(getQuizById);                // wildcard param
```

If `/:id` were declared first, a `POST /api/quizzes/generate` request would have `req.params.id = "generate"`. Mongoose would then attempt `Quiz.findById("generate")`, throw a `CastError` (not a valid ObjectId), and return a 500 — a very confusing error to debug.

**Rule**: Always declare specific string routes before parameterized routes in Express.

---

## 6. Controller Responsibilities

**File**: [`server/controllers/quizController.js`](file:///d:/AI-Quiz-Builder/server/controllers/quizController.js)

`generateQuiz` is intentionally thin. Its responsibilities are:

1. **Validate** — inputs (topic, difficulty enum, count range)
2. **Delegate** — call `aiService.generateQuestions()` (AI concern stays in the service)
3. **Persist** — `Quiz.create(...)` with `hostId` from the JWT payload
4. **Respond** — return `{ quizId }` so the frontend can redirect

The controller never touches Gemini directly. This separation means:
- The AI service can be swapped (e.g., switch to OpenAI) without touching the controller.
- The controller can be unit-tested by mocking `aiService`.

---

## 7. Frontend: Loading State Design

**File**: [`client/src/pages/CreateQuiz.jsx`](file:///d:/AI-Quiz-Builder/client/src/pages/CreateQuiz.jsx)

### Why a 3-step progress indicator?
Research shows that perceived wait time is shorter when users see activity and progression. A bare spinner with no text makes users anxious after ~5 seconds. The 3-step system:

1. **"Analyzing topic..."** (0–4s) — user understands the AI read their input
2. **"AI is crafting your questions..."** (4–9s) — core work phase
3. **"Validating & saving quiz..."** (9s+) — user knows it's almost done

The timers use `setTimeout` with cleanup in `useEffect` so they don't fire if the generation finishes faster than expected.

### Skeleton cards
The skeleton "question cards" behind the spinner give users a spatial preview of what's being built. The decreasing opacity (1.0, 0.8, 0.6) creates a depth effect suggesting more cards exist below the fold.

---

## 8. After Generation: Redirect Strategy

```js
navigate(`/room/create?quizId=${res.data.quizId}&topic=${encodeURIComponent(res.data.topic)}`);
```

The `quizId` is passed via URL query params (not localStorage, not Zustand) so:
- The URL is shareable / bookmarkable (useful in Week 5 when a host might want to share the room setup link)
- No state management overhead for a transient redirect value
- `CreateRoom` can access it with `useSearchParams()` independently

---

## 9. Environment Variable: GEMINI_API_KEY

Get a free key at [aistudio.google.com](https://aistudio.google.com).

Add it to `server/.env`:
```
GEMINI_API_KEY=AIza...
```

The `getClient()` function in `aiService.js` initializes the Gemini client **lazily** (only on first call), so the server won't crash at startup if the key is missing — it throws an informative error only when the endpoint is actually hit.
