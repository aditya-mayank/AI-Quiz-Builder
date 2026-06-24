const Attempt = require('../models/Attempt');
const Quiz = require('../models/Quiz');
const mongoose = require('mongoose');

// @desc   Get user analytics (lifetime stats, accuracy by difficulty)
// @route  GET /api/analytics/user
// @access Private
const getUserAnalytics = async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);

    // ── Aggregate pipeline ──────────────────────────────────────────────
    const stats = await Attempt.aggregate([
      { $match: { userId } },
      {
        $lookup: {
          from: 'quizzes',
          localField: 'quizId',
          foreignField: '_id',
          as: 'quiz',
        },
      },
      { $unwind: '$quiz' },
      {
        $facet: {
          // Overall stats
          overview: [
            {
              $group: {
                _id: null,
                totalAttempts: { $sum: 1 },
                totalScore: { $sum: '$score' },
                totalQuestions: { $sum: '$totalQuestions' },
                totalCorrect: {
                  $sum: {
                    $size: {
                      $filter: {
                        input: '$answers',
                        as: 'a',
                        cond: { $eq: ['$$a.isCorrect', true] },
                      },
                    },
                  },
                },
              },
            },
          ],
          // Accuracy grouped by difficulty
          byDifficulty: [
            {
              $group: {
                _id: '$quiz.difficulty',
                attempts: { $sum: 1 },
                totalQuestions: { $sum: '$totalQuestions' },
                correctAnswers: {
                  $sum: {
                    $size: {
                      $filter: {
                        input: '$answers',
                        as: 'a',
                        cond: { $eq: ['$$a.isCorrect', true] },
                      },
                    },
                  },
                },
                avgScore: { $avg: '$score' },
              },
            },
            { $sort: { _id: 1 } },
          ],
          // Recent attempts (last 10)
          recentAttempts: [
            { $sort: { createdAt: -1 } },
            { $limit: 10 },
            {
              $project: {
                _id: 1,
                score: 1,
                totalQuestions: 1,
                createdAt: 1,
                quizTopic: '$quiz.topic',
                quizDifficulty: '$quiz.difficulty',
                correctCount: {
                  $size: {
                    $filter: {
                      input: '$answers',
                      as: 'a',
                      cond: { $eq: ['$$a.isCorrect', true] },
                    },
                  },
                },
              },
            },
          ],
        },
      },
    ]);

    const overview = stats[0].overview[0] || {
      totalAttempts: 0,
      totalScore: 0,
      totalQuestions: 0,
      totalCorrect: 0,
    };

    const accuracy = overview.totalQuestions > 0
      ? Math.round((overview.totalCorrect / overview.totalQuestions) * 100)
      : 0;

    res.status(200).json({
      success: true,
      data: {
        overview: {
          ...overview,
          accuracy,
          avgScore: overview.totalAttempts > 0
            ? Math.round(overview.totalScore / overview.totalAttempts)
            : 0,
        },
        byDifficulty: stats[0].byDifficulty.map((d) => ({
          difficulty: d._id,
          attempts: d.attempts,
          totalQuestions: d.totalQuestions,
          correctAnswers: d.correctAnswers,
          accuracy: d.totalQuestions > 0
            ? Math.round((d.correctAnswers / d.totalQuestions) * 100)
            : 0,
          avgScore: Math.round(d.avgScore),
        })),
        recentAttempts: stats[0].recentAttempts,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc   Get a single attempt with full question details for review
// @route  GET /api/analytics/attempts/:id
// @access Private
const getAttemptReview = async (req, res, next) => {
  try {
    const attempt = await Attempt.findById(req.params.id).populate({
      path: 'quizId',
      select: 'topic difficulty questions',
    });

    if (!attempt) {
      return res.status(404).json({ error: 'Attempt not found.' });
    }

    // Ensure the user can only view their own attempts
    if (attempt.userId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to view this attempt.' });
    }

    // Build a rich review object: merge each answer with its question details
    const quiz = attempt.quizId;
    const review = attempt.answers.map((ans) => {
      const question = quiz.questions.find(
        (q) => q._id.toString() === ans.questionId.toString()
      );
      return {
        questionText: question?.questionText || 'Question not found',
        options: question?.options || [],
        correctAnswer: question?.correctAnswer || '',
        explanation: question?.explanation || '',
        selectedOption: ans.selectedOption,
        isCorrect: ans.isCorrect,
      };
    });

    res.status(200).json({
      success: true,
      data: {
        attemptId: attempt._id,
        topic: quiz.topic,
        difficulty: quiz.difficulty,
        score: attempt.score,
        totalQuestions: attempt.totalQuestions,
        correctCount: attempt.answers.filter((a) => a.isCorrect).length,
        createdAt: attempt.createdAt,
        questions: review,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc   Get all attempts for a user (for History page)
// @route  GET /api/analytics/history
// @access Private
const getUserHistory = async (req, res, next) => {
  try {
    const attempts = await Attempt.find({ userId: req.user.id })
      .populate({ path: 'quizId', select: 'topic difficulty' })
      .sort({ createdAt: -1 })
      .limit(50);

    const history = attempts.map((a) => ({
      _id: a._id,
      topic: a.quizId?.topic || 'Unknown',
      difficulty: a.quizId?.difficulty || 'medium',
      score: a.score,
      totalQuestions: a.totalQuestions,
      correctCount: a.answers.filter((ans) => ans.isCorrect).length,
      createdAt: a.createdAt,
    }));

    res.status(200).json({ success: true, data: history });
  } catch (error) {
    next(error);
  }
};

module.exports = { getUserAnalytics, getAttemptReview, getUserHistory };
