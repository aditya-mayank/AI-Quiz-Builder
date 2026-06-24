const Quiz = require('../models/Quiz');
const Room = require('../models/Room');
const Attempt = require('../models/Attempt');
const { createRoomState, getRoomState, removeRoomState, getPlayerList, getTimeLimit, activeRooms } = require('./roomManager');

const AUTO_ADVANCE_DELAY = 5; // seconds to show results before auto-advancing

module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);

    // ── Join Room ─────────────────────────────────────────────────────────
    socket.on('join_room', async ({ roomCode, user, isHost }) => {
      try {
        roomCode = roomCode.toUpperCase();
        const dbRoom = await Room.findOne({ roomCode }).populate('quizId');
        
        if (!dbRoom) {
          socket.emit('error', { message: 'Room not found' });
          return;
        }

        let roomState = getRoomState(roomCode);
        const quiz = dbRoom.quizId;

        if (isHost) {
          if (!roomState) {
            roomState = createRoomState(roomCode, socket.id, quiz.questions, quiz.difficulty, dbRoom._id, quiz._id);
          } else {
            roomState.hostSocketId = socket.id;
          }
          socket.join(roomCode);
          socket.emit('room_joined', { isHost: true, difficulty: roomState.difficulty, timeLimit: roomState.timeLimit });
          socket.emit('room_state_update', { players: getPlayerList(roomCode), status: roomState.status });
        } else {
          if (!roomState) {
            socket.emit('error', { message: 'Host has not opened the room yet. Please wait.' });
            return;
          }
          
          if (roomState.status === 'finished') {
            socket.emit('error', { message: 'This quiz has already finished.' });
            return;
          }

          roomState.players.set(socket.id, {
            socketId: socket.id,
            userId: user._id,
            username: user.username,
            score: 0,
            currentAnswer: null,
            hasAnswered: false,
            answeredAtTime: null,
            // Track answers for each question index → { answer, isCorrect }
            questionAnswers: [],
          });

          socket.join(roomCode);
          socket.emit('room_joined', { isHost: false, difficulty: roomState.difficulty, timeLimit: roomState.timeLimit });

          io.to(roomCode).emit('room_state_update', { players: getPlayerList(roomCode), status: roomState.status });

          // Catch up if game is already in progress
          if (roomState.status === 'active') {
            const currentQuestion = roomState.questions[roomState.currentQuestionIndex];
            socket.emit('new_question', {
              questionText: currentQuestion.questionText,
              options: currentQuestion.options,
              timeRemaining: roomState.timeRemaining,
              timeLimit: roomState.timeLimit,
              questionIndex: roomState.currentQuestionIndex,
              totalQuestions: roomState.questions.length,
            });
          }
        }
      } catch (err) {
        console.error('join_room error:', err);
        socket.emit('error', { message: 'Failed to join room' });
      }
    });

    // ── Start Quiz ────────────────────────────────────────────────────────
    socket.on('start_quiz', ({ roomCode }) => {
      const roomState = getRoomState(roomCode);
      if (!roomState || roomState.hostSocketId !== socket.id) return;

      roomState.status = 'active';
      roomState.currentQuestionIndex = 0;
      
      io.to(roomCode).emit('room_state_update', { players: getPlayerList(roomCode), status: 'active' });

      sendQuestion(roomCode, roomState);
    });

    // ── Next Question (host can skip the auto-advance wait) ───────────────
    socket.on('next_question', ({ roomCode }) => {
      const roomState = getRoomState(roomCode);
      if (!roomState || roomState.hostSocketId !== socket.id) return;

      advanceToNextQuestion(roomCode, roomState);
    });

    // ── Submit / Change Answer ────────────────────────────────────────────
    socket.on('submit_answer', ({ roomCode, answer }) => {
      const roomState = getRoomState(roomCode);
      if (!roomState || roomState.status !== 'active') return;

      const player = roomState.players.get(socket.id);
      if (!player) return;

      player.currentAnswer = answer;
      player.hasAnswered = true;
      player.answeredAtTime = roomState.timeRemaining;
      
      socket.emit('answer_accepted', { answer });
      io.to(roomCode).emit('room_state_update', { players: getPlayerList(roomCode), status: roomState.status });

      // Check if ALL players have answered
      let allAnswered = true;
      for (const [, p] of roomState.players.entries()) {
        if (!p.hasAnswered) {
          allAnswered = false;
          break;
        }
      }

      if (allAnswered && roomState.timerId) {
        roomState.timeRemaining = 0;
      }
    });

    // ── Disconnect ────────────────────────────────────────────────────────
    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.id}`);
      
      for (const [roomCode, roomState] of activeRooms.entries()) {
        if (roomState.hostSocketId === socket.id) {
          console.log(`Host left room ${roomCode}`);
        } else if (roomState.players.has(socket.id)) {
          roomState.players.delete(socket.id);
          io.to(roomCode).emit('room_state_update', { players: getPlayerList(roomCode), status: roomState.status });
        }
      }
    });

    // ── Helpers ────────────────────────────────────────────────────────────

    const sendQuestion = (roomCode, roomState) => {
      const q = roomState.questions[roomState.currentQuestionIndex];
      roomState.timeRemaining = roomState.timeLimit;

      // Reset player answers for the new question
      for (const [, player] of roomState.players.entries()) {
        player.hasAnswered = false;
        player.currentAnswer = null;
        player.answeredAtTime = null;
      }

      io.to(roomCode).emit('new_question', {
        questionText: q.questionText,
        options: q.options,
        timeRemaining: roomState.timeRemaining,
        timeLimit: roomState.timeLimit,
        questionIndex: roomState.currentQuestionIndex,
        totalQuestions: roomState.questions.length,
      });

      if (roomState.timerId) clearInterval(roomState.timerId);
      if (roomState.autoAdvanceTimerId) clearTimeout(roomState.autoAdvanceTimerId);

      // Start server-side countdown
      roomState.timerId = setInterval(() => {
        roomState.timeRemaining--;
        if (roomState.timeRemaining <= 0) {
          clearInterval(roomState.timerId);
          roomState.timerId = null;
          
          // Calculate scores AND record per-question answers
          const currentQuestion = roomState.questions[roomState.currentQuestionIndex];
          for (const [, player] of roomState.players.entries()) {
            const isCorrect = player.hasAnswered && player.currentAnswer === currentQuestion.correctAnswer;
            
            if (isCorrect) {
              const timeBonus = Math.floor(((player.answeredAtTime || 0) / roomState.timeLimit) * 500);
              player.score += (1000 + timeBonus);
            }

            // Record this question's answer for the Attempt document
            player.questionAnswers.push({
              questionId: currentQuestion._id,
              selectedOption: player.currentAnswer,
              isCorrect: isCorrect,
            });
          }

          roomState.status = 'reviewing';

          io.to(roomCode).emit('time_up', {
            correctAnswer: currentQuestion.correctAnswer,
            explanation: currentQuestion.explanation,
            leaderboard: getPlayerList(roomCode),
            autoAdvanceIn: AUTO_ADVANCE_DELAY,
          });

          roomState.autoAdvanceTimerId = setTimeout(() => {
            advanceToNextQuestion(roomCode, roomState);
          }, AUTO_ADVANCE_DELAY * 1000);
        }
      }, 1000);
    };

    const advanceToNextQuestion = async (roomCode, roomState) => {
      if (roomState.autoAdvanceTimerId) {
        clearTimeout(roomState.autoAdvanceTimerId);
        roomState.autoAdvanceTimerId = null;
      }

      roomState.currentQuestionIndex++;
      
      if (roomState.currentQuestionIndex >= roomState.questions.length) {
        // ── GAME OVER: Save attempts to MongoDB ──────────────────────────
        roomState.status = 'finished';
        const finalLeaderboard = getPlayerList(roomCode);

        // Save each player's attempt to the database
        const attemptIds = {};
        try {
          for (const [, player] of roomState.players.entries()) {
            const attempt = await Attempt.create({
              userId: player.userId,
              quizId: roomState.quizId,
              roomId: roomState.roomId,
              score: player.score,
              totalQuestions: roomState.questions.length,
              answers: player.questionAnswers,
            });
            attemptIds[player.userId] = attempt._id;
          }

          // Update the Room document status to 'finished'
          await Room.findByIdAndUpdate(roomState.roomId, { status: 'finished' });
        } catch (err) {
          console.error('Failed to save attempts:', err);
        }

        io.to(roomCode).emit('quiz_finished', { 
          leaderboard: finalLeaderboard,
          attemptIds,
        });
        removeRoomState(roomCode);
      } else {
        roomState.status = 'active';
        sendQuestion(roomCode, roomState);
      }
    };
  });
};
