const mongoose = require('mongoose');

// Tracks one player's answer to one specific question in a quiz attempt
const answerSchema = new mongoose.Schema(
  {
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    selectedOption: {
      type: String,
      default: null, // null means the player did not answer in time
    },
    isCorrect: {
      type: Boolean,
      required: true,
    },
  },
  { _id: false } // No separate _id needed for each answer sub-document
);

const attemptSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    quizId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
      required: true,
    },
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      default: null, // null for solo/practice attempts
    },
    score: {
      type: Number,
      required: true,
      min: 0,
    },
    totalQuestions: {
      type: Number,
      required: true,
      min: 1,
    },
    answers: [answerSchema],
  },
  { timestamps: true }
);

// Compound index to efficiently find all attempts by a user for a specific quiz
attemptSchema.index({ userId: 1, quizId: 1 });

module.exports = mongoose.model('Attempt', attemptSchema);
