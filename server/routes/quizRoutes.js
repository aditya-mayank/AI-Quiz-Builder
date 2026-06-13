const express = require('express');
const router = express.Router();
const { createQuiz, getQuizById, getAllQuizzes } = require('../controllers/quizController');

// GET  /api/quizzes        → list all quizzes
// POST /api/quizzes        → create a new quiz
router.route('/').get(getAllQuizzes).post(createQuiz);

// GET  /api/quizzes/:id    → fetch a single quiz by ID
router.route('/:id').get(getQuizById);

module.exports = router;
