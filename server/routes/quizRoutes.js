const express = require('express');
const router = express.Router();
const { createQuiz, getQuizById, getAllQuizzes } = require('../controllers/quizController');
const { verifyToken } = require('../middlewares/verifyToken');

// GET  /api/quizzes        → list all quizzes (public)
// POST /api/quizzes        → create a new quiz (protected)
router.route('/').get(getAllQuizzes).post(verifyToken, createQuiz);

// GET  /api/quizzes/:id    → fetch a single quiz by ID (public)
router.route('/:id').get(getQuizById);

module.exports = router;
