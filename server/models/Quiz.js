const mongoose = require('mongoose');

// ------------------------------------------------------------------
// Embedded sub-document: a single question inside a Quiz.
// We embed questions directly instead of referencing a separate
// collection because they are always fetched together with the quiz
// and never queried independently. This avoids an extra round-trip.
// ------------------------------------------------------------------
const questionSchema = new mongoose.Schema(
  {
    questionText: {
      type: String,
      required: [true, 'Question text is required'],
      trim: true,
    },
    options: {
      type: [String],
      validate: {
        validator: (arr) => arr.length >= 2 && arr.length <= 6,
        message: 'A question must have between 2 and 6 options',
      },
      required: true,
    },
    correctAnswer: {
      type: String,
      required: [true, 'Correct answer is required'],
    },
    explanation: {
      type: String,
      trim: true,
      default: '',
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard', 'mixed'],
      default: 'medium',
    },
    timeLimit: {
      type: Number,
      default: 30, // seconds
    },
  },
  { _id: true } // Each embedded question gets its own _id so we can reference it in Attempt answers
);

// ------------------------------------------------------------------
// Top-level Quiz document.
// ------------------------------------------------------------------
const quizSchema = new mongoose.Schema(
  {
    hostId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    topic: {
      type: String,
      required: [true, 'Quiz topic is required'],
      trim: true,
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard', 'mixed'],
      default: 'medium',
    },
    questions: {
      type: [questionSchema],
      validate: {
        validator: (arr) => arr.length > 0,
        message: 'A quiz must have at least one question',
      },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Quiz', quizSchema);
