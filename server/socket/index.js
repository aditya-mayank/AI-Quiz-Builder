const Quiz = require('../models/Quiz');
const Room = require('../models/Room');
const { createRoomState, getRoomState, removeRoomState, getPlayerList } = require('./roomManager');

const QUESTION_TIME_LIMIT = 15; // seconds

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

        if (isHost) {
          // If the room state doesn't exist in memory yet, create it.
          if (!roomState) {
            roomState = createRoomState(roomCode, socket.id, dbRoom.quizId.questions);
          } else {
            // Reconnect host
            roomState.hostSocketId = socket.id;
          }
          socket.join(roomCode);
          socket.emit('room_state_update', { players: getPlayerList(roomCode), status: roomState.status });
        } else {
          // It's a player joining
          if (!roomState) {
            // For MVP: assume host must join first.
            socket.emit('error', { message: 'Host has not opened the room yet. Please wait.' });
            return;
          }
          
          if (roomState.status === 'finished') {
            socket.emit('error', { message: 'This quiz has already finished.' });
            return;
          }

          // Add player to memory
          roomState.players.set(socket.id, {
            socketId: socket.id,
            userId: user._id,
            username: user.username,
            score: 0,
            hasAnswered: false,
          });

          socket.join(roomCode);

          // Broadcast to everyone in the room (including host) the updated player list
          io.to(roomCode).emit('room_state_update', { players: getPlayerList(roomCode), status: roomState.status });

          // If they are joining an already active game, catch them up
          if (roomState.status === 'active') {
            const currentQuestion = roomState.questions[roomState.currentQuestionIndex];
            socket.emit('new_question', {
              questionText: currentQuestion.questionText,
              options: currentQuestion.options, // NO correct answer sent!
              timeRemaining: roomState.timeRemaining,
              questionIndex: roomState.currentQuestionIndex,
              totalQuestions: roomState.questions.length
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
      
      // Notify everyone quiz is starting
      io.to(roomCode).emit('room_state_update', { players: getPlayerList(roomCode), status: 'active' });

      sendQuestion(roomCode, roomState);
    });

    // ── Next Question ─────────────────────────────────────────────────────
    socket.on('next_question', ({ roomCode }) => {
      const roomState = getRoomState(roomCode);
      if (!roomState || roomState.hostSocketId !== socket.id) return;

      roomState.currentQuestionIndex++;
      
      // Reset answered flags for all players
      for (const [id, player] of roomState.players.entries()) {
        player.hasAnswered = false;
      }

      if (roomState.currentQuestionIndex >= roomState.questions.length) {
        // Quiz is over
        roomState.status = 'finished';
        io.to(roomCode).emit('room_state_update', { players: getPlayerList(roomCode), status: 'finished' });
        // Clean up memory
        removeRoomState(roomCode);
      } else {
        sendQuestion(roomCode, roomState);
      }
    });

    // Helper to send a question and start timer
    const sendQuestion = (roomCode, roomState) => {
      const q = roomState.questions[roomState.currentQuestionIndex];
      roomState.timeRemaining = QUESTION_TIME_LIMIT;

      io.to(roomCode).emit('new_question', {
        questionText: q.questionText,
        options: q.options,
        timeRemaining: roomState.timeRemaining,
        questionIndex: roomState.currentQuestionIndex,
        totalQuestions: roomState.questions.length
      });

      // Clear any existing timer
      if (roomState.timerId) clearInterval(roomState.timerId);

      // Start server-side countdown
      roomState.timerId = setInterval(() => {
        roomState.timeRemaining--;
        if (roomState.timeRemaining <= 0) {
          clearInterval(roomState.timerId);
          roomState.timerId = null;
          
          // Time is up! Broadcast the correct answer and leaderboard.
          io.to(roomCode).emit('time_up', {
            correctAnswer: q.correctAnswer,
            explanation: q.explanation,
            leaderboard: getPlayerList(roomCode)
          });
        }
      }, 1000);
    };

    // ── Submit Answer ─────────────────────────────────────────────────────
    socket.on('submit_answer', ({ roomCode, answer }) => {
      const roomState = getRoomState(roomCode);
      if (!roomState || roomState.status !== 'active') return;

      const player = roomState.players.get(socket.id);
      if (!player || player.hasAnswered) return;

      player.hasAnswered = true;

      const currentQuestion = roomState.questions[roomState.currentQuestionIndex];
      
      // Check answer
      if (answer === currentQuestion.correctAnswer) {
        // Calculate score based on time remaining (faster = more points)
        // Base points: 1000. Time bonus: up to 500.
        const timeBonus = Math.floor((roomState.timeRemaining / QUESTION_TIME_LIMIT) * 500);
        player.score += (1000 + timeBonus);
      }
      
      // Update everyone on the "live" state (e.g. Host sees how many answered)
      io.to(roomCode).emit('room_state_update', { players: getPlayerList(roomCode), status: roomState.status });

      // Check if ALL players have answered. If so, end the timer early!
      let allAnswered = true;
      for (const [id, p] of roomState.players.entries()) {
        if (!p.hasAnswered) {
          allAnswered = false;
          break;
        }
      }

      if (allAnswered && roomState.timerId) {
        roomState.timeRemaining = 0; // The setInterval will catch this on its next tick
      }
    });

    // ── Disconnect ────────────────────────────────────────────────────────
    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.id}`);
      
      // Find which room they were in and remove them or mark inactive
      for (const [roomCode, roomState] of activeRooms.entries()) {
        if (roomState.hostSocketId === socket.id) {
          // Host disconnected! We should probably pause or notify players, but for MVP:
          console.log(`Host left room ${roomCode}`);
        } else if (roomState.players.has(socket.id)) {
          // Player disconnected
          roomState.players.delete(socket.id);
          io.to(roomCode).emit('room_state_update', { players: getPlayerList(roomCode), status: roomState.status });
        }
      }
    });

  });
};
