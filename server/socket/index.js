const Quiz = require('../models/Quiz');
const Room = require('../models/Room');
const Attempt = require('../models/Attempt');
const { createRoomState, getRoomState, removeRoomState, getPlayerList, getTimeLimit, activeRooms } = require('./roomManager');

const AUTO_ADVANCE_DELAY = 5; // seconds to show results before auto-advancing

module.exports = (io) => {
  // ── Automated Contest Scheduler (runs every second) ─────────────────────
  setInterval(() => {
    const now = Date.now();
    for (const [roomCode, roomState] of activeRooms.entries()) {
      if (roomState.status === 'waiting' && roomState.scheduledStartTime <= now) {
        console.log(`Contest ${roomCode} scheduled start time arrived! Launching contest.`);
        roomState.status = 'active';
        roomState.currentQuestionIndex = 0;
        
        io.to(roomCode).emit('contest_started', { roomCode });
        io.to(roomCode).emit('room_state_update', { players: getPlayerList(roomCode), status: 'active' });
        
        sendQuestion(roomCode, roomState);
      }
    }
  }, 1000);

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
            roomState = createRoomState(roomCode, socket.id, quiz.questions, quiz.difficulty, dbRoom._id, quiz._id, dbRoom.scheduledStartTime);
          } else {
            const isReconnect = roomState.hostSocketId === null;
            roomState.hostSocketId = socket.id;

            if (isReconnect) {
              if (roomState.hostTimeoutId) {
                clearTimeout(roomState.hostTimeoutId);
                roomState.hostTimeoutId = null;
              }
              io.to(roomCode).emit('host_reconnected');
              console.log(`Host reconnected to room ${roomCode} — resuming game`);

              if (roomState.status === 'active' || roomState.status === 'reviewing') {
                setTimeout(() => sendQuestion(roomCode, roomState), 0);
              }
            }
          }

          // Register host as a regular participant to compete when contest starts
          roomState.players.set(socket.id, {
            socketId: socket.id,
            userId: user._id,
            username: `${user.username || 'Creator'} (Host)`,
            score: 0,
            currentAnswer: null,
            hasAnswered: false,
            answeredAtTime: null,
            questionAnswers: [],
            isHost: true,
          });

          socket.join(roomCode);
          socket.emit('room_joined', { isHost: true, scheduledStartTime: roomState.scheduledStartTime, difficulty: roomState.difficulty, timeLimit: roomState.timeLimit });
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
            questionAnswers: [],
          });

          socket.join(roomCode);
          socket.emit('room_joined', { isHost: false, scheduledStartTime: roomState.scheduledStartTime, difficulty: roomState.difficulty, timeLimit: roomState.timeLimit });

          io.to(roomCode).emit('room_state_update', { players: getPlayerList(roomCode), status: roomState.status });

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

    // ── Cancel Quiz (Host only) ───────────────────────────────────────────
    socket.on('cancel_quiz', async ({ roomCode }) => {
      const roomState = getRoomState(roomCode);
      if (!roomState || roomState.hostSocketId !== socket.id) return;
      
      console.log(`Host cancelled contest ${roomCode}`);
      roomState.status = 'cancelled';
      try {
        await Room.findByIdAndUpdate(roomState.roomId, { status: 'cancelled' });
      } catch (e) {}
      
      io.to(roomCode).emit('error', { message: 'The creator has cancelled this scheduled contest.' });
      removeRoomState(roomCode);
    });

    // ── Start Quiz (Fallback if manual start is invoked) ──────────────────
    socket.on('start_quiz', ({ roomCode }) => {
      const roomState = getRoomState(roomCode);
      if (!roomState || roomState.hostSocketId !== socket.id) return;

      roomState.status = 'active';
      roomState.currentQuestionIndex = 0;
      
      io.to(roomCode).emit('contest_started', { roomCode });
      io.to(roomCode).emit('room_state_update', { players: getPlayerList(roomCode), status: 'active' });

      sendQuestion(roomCode, roomState);
    });

    // ── Next Question ─────────────────────────────────────────────────────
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
          console.log(`Host left room ${roomCode} — pausing game`);

          if (roomState.timerId) {
            clearInterval(roomState.timerId);
            roomState.timerId = null;
          }
          if (roomState.autoAdvanceTimerId) {
            clearTimeout(roomState.autoAdvanceTimerId);
            roomState.autoAdvanceTimerId = null;
          }

          io.to(roomCode).emit('host_disconnected');

          roomState.hostTimeoutId = setTimeout(async () => {
            console.log(`Host never returned to ${roomCode} — ending game.`);
            io.to(roomCode).emit('error', { message: 'The host did not return. The contest has ended.' });
            removeRoomState(roomCode);
          }, 60 * 1000);

          roomState.hostSocketId = null;

        } else if (roomState.players.has(socket.id)) {
          roomState.players.delete(socket.id);
          io.to(roomCode).emit('room_state_update', { players: getPlayerList(roomCode), status: roomState.status });
        }
      }
    });

    // ── Helpers ────────────────────────────────────────────────────────────
    const sendQuestion = (roomCode, roomState) => {
      const q = roomState.questions[roomState.currentQuestionIndex];
      const qLimit = q.timeLimit || roomState.timeLimit || 30;
      
      roomState.timeRemaining = qLimit;
      roomState.timeLimit = qLimit;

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

      roomState.timerId = setInterval(() => {
        roomState.timeRemaining--;
        if (roomState.timeRemaining <= 0) {
          clearInterval(roomState.timerId);
          roomState.timerId = null;
          
          const currentQuestion = roomState.questions[roomState.currentQuestionIndex];
          for (const [, player] of roomState.players.entries()) {
            const isCorrect = player.hasAnswered && player.currentAnswer === currentQuestion.correctAnswer;
            
            if (isCorrect) {
              const timeBonus = Math.floor(((player.answeredAtTime || 0) / roomState.timeLimit) * 500);
              player.score += (1000 + timeBonus);
            }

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
        roomState.status = 'finished';
        const finalLeaderboard = getPlayerList(roomCode);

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
