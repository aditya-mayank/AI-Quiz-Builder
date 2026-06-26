const Quiz = require('../models/Quiz');
const { generateQuestions } = require('../services/aiService');

// @desc   Save a new quiz to the database
// @route  POST /api/quizzes
// @access Private (will be protected by auth middleware in Week 3)
const createQuiz = async (req, res, next) => {
  try {
    const { hostId, topic, difficulty, questions } = req.body;

    if (!questions || questions.length === 0) {
      return res.status(400).json({ error: 'A quiz must contain at least one question.' });
    }

    const quiz = await Quiz.create({ hostId, topic, difficulty, questions });

    res.status(201).json({
      success: true,
      data: quiz,
    });
  } catch (error) {
    next(error); // Pass to the global error handler in index.js
  }
};

// @desc   Fetch a single quiz by its ID
// @route  GET /api/quizzes/:id
// @access Public
const getQuizById = async (req, res, next) => {
  try {
    // .populate('hostId', 'username email') - adds host's username/email without re-querying manually
    const quiz = await Quiz.findById(req.params.id).populate('hostId', 'username email');

    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found.' });
    }

    res.status(200).json({
      success: true,
      data: quiz,
    });
  } catch (error) {
    next(error);
  }
};

// @desc   Fetch all quizzes (for dashboard / admin purposes)
// @route  GET /api/quizzes
// @access Public
const getAllQuizzes = async (req, res, next) => {
  try {
    // Select only summary fields for the list view - don't send all question data
    const quizzes = await Quiz.find()
      .populate('hostId', 'username')
      .select('topic difficulty createdAt hostId')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: quizzes.length,
      data: quizzes,
    });
  } catch (error) {
    next(error);
  }
};

// @desc   Generate a quiz using AI and save it to the database
// @route  POST /api/quizzes/generate
// @access Private
const generateQuiz = async (req, res, next) => {
  try {
    const { topic, difficulty, questionCount } = req.body;

    // ── Input validation ────────────────────────────────────────────────────
    if (!topic || typeof topic !== 'string' || topic.trim() === '') {
      return res.status(400).json({ error: 'Please provide a quiz topic.' });
    }
    const validDifficulties = ['easy', 'medium', 'hard', 'mixed'];
    if (!validDifficulties.includes(difficulty)) {
      return res.status(400).json({ error: 'Difficulty must be easy, medium, hard, or mixed.' });
    }
    const count = parseInt(questionCount, 10);
    if (isNaN(count) || count < 1 || count > 20) {
      return res.status(400).json({ error: 'Question count must be between 1 and 20.' });
    }

    // ── AI Generation (with internal retry on failure) ───────────────────────
    const questions = await generateQuestions(topic.trim(), difficulty, count);

    // ── Persist to MongoDB ───────────────────────────────────────────────────
    const quiz = await Quiz.create({
      hostId: req.user.id,
      topic: topic.trim(),
      difficulty,
      questions,
    });

    res.status(201).json({
      success: true,
      quizId: quiz._id,
      questionCount: quiz.questions.length,
      topic: quiz.topic,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { createQuiz, getQuizById, getAllQuizzes, generateQuiz };
