const { GoogleGenAI } = require('@google/genai');

// ── Initialise client (lazy — avoids crashing at startup if key is missing) ──
let genAI;
const getClient = () => {
  if (!genAI) {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY is not set in environment variables.');
    }
    genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
  return genAI;
};

// ── Prompt engineering ───────────────────────────────────────────────────────
const buildSystemPrompt = () =>
  `You are an expert quiz creator. Your only job is to output a valid JSON array.
Rules:
- Return ONLY a raw JSON array. No markdown, no code fences, no explanation text.
- Each element must be an object with EXACTLY these five keys:
    "questionText"  (string)  — the full question sentence
    "options"       (array)   — exactly 4 distinct answer strings
    "correctAnswer" (string)  — must be an exact copy of one of the options
    "explanation"   (string)  — a one-sentence explanation of why the answer is correct
    "difficulty"    (string)  — either "easy", "medium", or "hard" (ensure a rich variety across the quiz)
- Do not include any other keys.
- The JSON must be parseable by JSON.parse() with no modifications.`;

const buildUserPrompt = (topic, difficulty, questionCount) => {
  const tierInstruction = (difficulty === 'mixed' || !difficulty)
    ? 'Include a rich variety of easy, medium, and hard difficulty questions.'
    : `All questions must be strictly of "${difficulty}" difficulty tier.`;
  return `Create ${questionCount} multiple-choice quiz questions about: "${topic}". ${tierInstruction}\nReturn ONLY the JSON array. Start with [ and end with ].`;
};

// ── JSON extraction: strips accidental markdown code fences ─────────────────
const extractJSON = (rawText) => {
  // Remove ```json ... ``` or ``` ... ``` wrappers if the model added them
  const stripped = rawText.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  // Grab the first [...] block
  const start = stripped.indexOf('[');
  const end = stripped.lastIndexOf(']');
  if (start === -1 || end === -1 || end < start) {
    throw new Error('AI response did not contain a JSON array.');
  }
  return stripped.slice(start, end + 1);
};

// ── Per-question validation ──────────────────────────────────────────────────
const validateQuestion = (q, index) => {
  const requiredKeys = ['questionText', 'options', 'correctAnswer', 'explanation'];
  for (const key of requiredKeys) {
    if (!(key in q)) {
      throw new Error(`Question ${index + 1} is missing required key: "${key}".`);
    }
  }
  if (typeof q.questionText !== 'string' || q.questionText.trim() === '') {
    throw new Error(`Question ${index + 1}: "questionText" must be a non-empty string.`);
  }
  if (!Array.isArray(q.options) || q.options.length !== 4) {
    throw new Error(`Question ${index + 1}: "options" must be an array of exactly 4 strings.`);
  }
  if (q.options.some((o) => typeof o !== 'string' || o.trim() === '')) {
    throw new Error(`Question ${index + 1}: all options must be non-empty strings.`);
  }
  if (typeof q.correctAnswer !== 'string') {
    throw new Error(`Question ${index + 1}: "correctAnswer" must be a string.`);
  }
  if (!q.options.includes(q.correctAnswer)) {
    throw new Error(
      `Question ${index + 1}: "correctAnswer" ("${q.correctAnswer}") is not one of the options.`
    );
  }
  if (typeof q.explanation !== 'string') {
    throw new Error(`Question ${index + 1}: "explanation" must be a string.`);
  }

  const validDiffs = ['easy', 'medium', 'hard'];
  const rawDiff = typeof q.difficulty === 'string' ? q.difficulty.toLowerCase().trim() : 'medium';
  const finalDiff = validDiffs.includes(rawDiff) ? rawDiff : 'medium';
  const timeLimit = finalDiff === 'hard' ? 45 : finalDiff === 'easy' ? 15 : 30;

  return {
    questionText: q.questionText.trim(),
    options: q.options.map((o) => o.trim()),
    correctAnswer: q.correctAnswer.trim(),
    explanation: q.explanation.trim(),
    difficulty: finalDiff,
    timeLimit: timeLimit,
  };
};

// ── Core generation attempt ──────────────────────────────────────────────────
const attemptGeneration = async (topic, difficulty, questionCount) => {
  const client = getClient();

  const response = await client.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: buildUserPrompt(topic, difficulty, questionCount),
    config: {
      systemInstruction: buildSystemPrompt(),
    },
  });

  const rawText = response.text;

  const jsonString = extractJSON(rawText);
  const parsed = JSON.parse(jsonString);

  if (!Array.isArray(parsed)) {
    throw new Error('AI response is not a JSON array.');
  }
  if (parsed.length === 0) {
    throw new Error('AI returned an empty array.');
  }

  const validated = parsed.map(validateQuestion);
  const diffOrder = { easy: 1, medium: 2, hard: 3 };
  validated.sort((a, b) => diffOrder[a.difficulty] - diffOrder[b.difficulty]);
  return validated;
};

// ── Public API: one retry on failure ─────────────────────────────────────────
/**
 * Generate and validate quiz questions using the Gemini API.
 * Performs one automated retry if the first attempt yields malformed output.
 *
 * @param {string} topic
 * @param {string} difficulty  'easy' | 'medium' | 'hard'
 * @param {number} questionCount  1–20
 * @returns {Promise<Array>} validated question objects
 */
const generateQuestions = async (topic, difficulty, questionCount) => {
  try {
    return await attemptGeneration(topic, difficulty, questionCount);
  } catch (firstError) {
    console.warn(`[aiService] First attempt failed: ${firstError.message}. Retrying...`);
    try {
      return await attemptGeneration(topic, difficulty, questionCount);
    } catch (secondError) {
      throw new Error(
        `AI generation failed after 2 attempts. Last error: ${secondError.message}`
      );
    }
  }
};

module.exports = { generateQuestions };
