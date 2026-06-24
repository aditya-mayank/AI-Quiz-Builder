const express = require('express');
const router = express.Router();
const { createQuiz, getQuizById, getAllQuizzes, generateQuiz } = require('../controllers/quizController');
const { verifyToken } = require('../middlewares/verifyToken');

// GET  /api/quizzes        → list all quizzes (public)
// POST /api/quizzes        → create a new quiz (protected)
router.route('/').get(getAllQuizzes).post(verifyToken, createQuiz);

// POST /api/quizzes/generate → AI generation (protected)
// NOTE: must be declared BEFORE /:id so Express doesn't match "generate" as an ObjectId
router.post('/generate', verifyToken, generateQuiz);

// GET  /api/quizzes/:id    → fetch a single quiz by ID (public)
router.route('/:id').get(getQuizById);

module.exports = router;
